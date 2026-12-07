import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Locator, Page, Route, test as base, expect } from '@playwright/test';
import { API_URL, BASE_URL } from '../playwright.config';
import { serveMapsStub } from './maps-stub';

/** Hosts the backoffice may request during the E2E run. */
const ALLOWED_HOSTS = new Set([
  new URL(BASE_URL).host,
  new URL(API_URL).host,
  // Served from the local cache below after the first download.
  'fonts.googleapis.com',
  'fonts.gstatic.com',
  // Google Maps (school forms, request details) never reaches Google: the API script is
  // replaced by a local stub (tests/maps-stub.ts) and tiles are aborted, so no quota of
  // the real project key is spent and networkidle is not delayed.
  'maps.googleapis.com',
  'maps.gstatic.com',
]);

const FONT_CACHE_DIR = join(__dirname, '..', '.cache', 'fonts');

/** Selector of the Google Maps container, masked in screenshots. */
export const MAP_SELECTOR = 'agm-map, google-map';

type Fixtures = {
  /** Backend responses with status >= 500, collected during the test. */
  apiServerErrors: string[];
};

/**
 * Serve Google Fonts (CSS and font files) from a local disk cache. Fonts arrive almost
 * instantly and identically on every run, which removes a source of layout variance
 * and the dependency on the network.
 *
 * :param route: Intercepted Google Fonts request.
 */
async function serveFontsFromCache(route: Route): Promise<void> {
  const url = route.request().url();
  const key = createHash('sha1').update(url).digest('hex');
  const bodyPath = join(FONT_CACHE_DIR, key);
  const metaPath = `${bodyPath}.json`;
  if (existsSync(bodyPath) && existsSync(metaPath)) {
    const { contentType } = JSON.parse(readFileSync(metaPath, 'utf8'));
    await route.fulfill({
      status: 200,
      body: readFileSync(bodyPath),
      headers: { 'content-type': contentType, 'access-control-allow-origin': '*' },
    });
    return;
  }
  const response = await route.fetch();
  if (response.ok()) {
    mkdirSync(FONT_CACHE_DIR, { recursive: true });
    writeFileSync(bodyPath, await response.body());
    writeFileSync(metaPath, JSON.stringify({ contentType: response.headers()['content-type'] ?? '' }));
  }
  await route.fulfill({ response });
}

/** Backend 5xx responses of each page, filled by the `page` fixture. */
const SERVER_ERRORS = new WeakMap<Page, string[]>();

/**
 * Base test. Every test that opens a page (readonly and mutating alike):
 * - fails if the page requests any host outside the local stack (e.g. the production API);
 * - reports backend 5xx responses as `api-5xx` annotations (4xx answers are legitimate in
 *   some mutating flows and are not reported); `apiServerErrors` exposes them so a test
 *   can require none;
 * - serves Google Fonts from the local cache and a recording stub of Google Maps.
 *
 * The guard lives in the `page` fixture rather than in an `{ auto: true }` fixture: an
 * automatic fixture would need a browser context, and tests without a page (the
 * normalizer self-tests) would then open one with a storage state that may not exist yet.
 */
export const test = base.extend<Fixtures>({
  page: async ({ page }, use, testInfo) => {
    const foreign: string[] = [];
    const serverErrors: string[] = [];
    SERVER_ERRORS.set(page, serverErrors);
    page.on('request', (request) => {
      const url = new URL(request.url());
      if (url.protocol.startsWith('http') && !ALLOWED_HOSTS.has(url.host)) {
        foreign.push(request.url());
      }
    });
    page.on('response', (response) => {
      if (response.url().startsWith(API_URL) && response.status() >= 500) {
        serverErrors.push(`${response.status()} ${response.request().method()} ${response.url()}`);
      }
    });
    await page.route(/^https:\/\/fonts\.(googleapis|gstatic)\.com\//, serveFontsFromCache);
    await page.route(/^https:\/\/maps\.(googleapis|gstatic)\.com\//, serveMapsStub);
    await use(page);
    for (const error of serverErrors) {
      testInfo.annotations.push({ type: 'api-5xx', description: error });
    }
    expect(foreign, 'requests outside the local stack').toEqual([]);
  },
  apiServerErrors: async ({ page }, use) => {
    await use(SERVER_ERRORS.get(page) ?? []);
  },
});

export { expect };

/**
 * Wait until the page is visually settled before a screenshot:
 * 1. no pending requests and no Nebular spinner;
 * 2. web fonts loaded (`document.fonts.ready`);
 * 3. layout rebuilt from scratch: Chromium can keep table column widths computed with
 *    the fallback font when Montserrat arrives late (font-display: swap), which made
 *    auto-width tables differ by a pixel between runs;
 * 4. two animation frames.
 * Before that, the document height and the number of loaded resources must stay the same
 * for three polls in a row (~1.2 s). With the application builder the lazy route chunks
 * load fast and the API calls can start more than 500 ms later, after networkidle; the
 * page (e.g. the steps forms, with Quill loaded by a dynamic import) then grows late, and
 * the full-page decision depends on that height.
 *
 * :param page: Page to settle.
 */
export async function settle(page: Page): Promise<void> {
  await page.waitForLoadState('networkidle');
  await expect(page.locator('nb-spinner')).toHaveCount(0);
  let last = '';
  let quietPolls = 0;
  await expect
    .poll(
      async () => {
        const current = await page.evaluate(
          () => `${document.scrollingElement!.scrollHeight}/${performance.getEntriesByType('resource').length}`,
        );
        quietPolls = current === last ? quietPolls + 1 : 0;
        last = current;
        return quietPolls;
      },
      { intervals: [400], timeout: 20_000 },
    )
    .toBeGreaterThanOrEqual(3);
  await expect(page.locator('nb-spinner')).toHaveCount(0);
  await page.evaluate(async () => {
    await document.fonts.ready;
    const body = document.body;
    const display = body.style.display;
    body.style.display = 'none';
    void body.offsetHeight; // drop the layout tree
    body.style.display = display;
    void body.offsetHeight; // rebuild it with the loaded fonts
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  });
}

/**
 * Settle and compare the whole page. Full-page capture only when the page is taller
 * than the viewport. The map container is always masked.
 *
 * :param page: Page to capture.
 * :param name: Snapshot file name.
 * :param soft: Use a soft assertion (keeps the test running after a mismatch).
 */
export async function expectPageScreenshot(page: Page, name: string, soft = false): Promise<void> {
  await settle(page);
  const fullPage = await page.evaluate(
    () => document.scrollingElement!.scrollHeight > window.innerHeight,
  );
  const assertion = soft ? expect.soft(page) : expect(page);
  await assertion.toHaveScreenshot(name, { fullPage, mask: [page.locator(MAP_SELECTOR)] });
}

/**
 * Settle and compare only one element (e.g. an open modal).
 *
 * :param page: Page that owns the element.
 * :param element: Element to capture.
 * :param name: Snapshot file name.
 */
export async function expectElementScreenshot(page: Page, element: Locator, name: string): Promise<void> {
  await settle(page);
  await expect(element).toHaveScreenshot(name, { mask: [page.locator(MAP_SELECTOR)] });
}
