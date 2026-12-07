import { mkdirSync, readFileSync, renameSync, symlinkSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, type Page } from '@playwright/test';

/**
 * Production build behind the production nginx image + vhost-template.conf, with the Angular
 * service worker. Started by tools/smoke-prod.sh (`npm run smoke:prod`), which exports
 * SMOKE_DIR (work dir with `new/`, `old/` and the `dist/browser` symlink nginx serves).
 * Every test aborts amblema.org: the Angular 11 bundle points to the real API.
 */
const SMOKE_DIR = process.env.SMOKE_DIR ?? '';
test.skip(!SMOKE_DIR, 'Run through tools/smoke-prod.sh (npm run smoke:prod)');
test.describe.configure({ mode: 'serial' });

/** Deep route covered by the E2E suite, requested directly (nginx must fall back to index.html). */
const DEEP_ROUTE = '/pages/projects';
const SERVICE_WORKER_TIMEOUT = 45_000;

/**
 * Switch the folder nginx serves at `dist/browser` (same origin) by atomically replacing the symlink.
 *
 * :param which: Bundle to serve, "old" (Angular 11, from git) or "new" (production build of this branch).
 */
function serve(which: 'old' | 'new'): void {
  const dist = join(SMOKE_DIR, 'dist');
  mkdirSync(dist, { recursive: true });
  const tmp = join(dist, '.browser.tmp');
  symlinkSync(`../${which}`, tmp);
  renameSync(tmp, join(dist, 'browser'));
}

/**
 * Read the entry script of a bundle from its index.html.
 *
 * :param which: Bundle folder, "old" or "new".
 * :param pattern: Regular expression of the file name, with the whole name as group 1.
 * :return: Name of the first script matching the pattern.
 */
function entryScript(which: 'old' | 'new', pattern: RegExp): string {
  const html = readFileSync(join(SMOKE_DIR, which, 'index.html'), 'utf8');
  const match = html.match(pattern);
  if (!match) {
    throw new Error(`${which}/index.html has no script matching ${pattern}`);
  }
  return match[1];
}

/** What the amblema.org guard saw: responses that came back (must stay empty) and blocked attempts. */
type Leaks = string[];

/**
 * Record amblema.org traffic at context level, abort it, and return the responses that
 * still came back. Blocked attempts (`requestfailed`) are the expected outcome: they are
 * only logged by `reportBlocked`, never asserted.
 *
 * Limit: Playwright 1.52 does not report requests made by the service worker itself
 * (ngsw / the Angular 11 worker) unless PW_EXPERIMENTAL_SERVICE_WORKER_NETWORK_EVENTS is set,
 * and that flag changes how the worker is driven, so it is not used. For that traffic the
 * only guard is Chromium's `--host-resolver-rules` (playwright.config.ts, `smoke` project),
 * which makes amblema.org unresolvable for every request of the browser, worker included.
 *
 * :param page: Page under test.
 * :return: Live list of responses received from amblema.org.
 */
async function blockAmblema(page: Page): Promise<Leaks> {
  const leaks: Leaks = [];
  const context = page.context();
  const isAmblema = (url: string): boolean => new URL(url).hostname.endsWith('amblema.org');
  await page.route('**/*amblema.org/**', (route) => route.abort());
  context.on('response', (response) => {
    if (isAmblema(response.url())) {
      leaks.push(response.url());
    }
  });
  context.on('requestfailed', (request) => {
    if (isAmblema(request.url())) {
      blocked.push(request.url());
    }
  });
  return leaks;
}

/** amblema.org requests that were blocked (logged, not asserted). */
const blocked: string[] = [];

/** Log the amblema.org requests blocked during the test. */
function reportBlocked(): void {
  console.log(`blocked amblema.org requests: ${blocked.length}`);
  blocked.length = 0;
}

/**
 * Collect console errors and page errors of local origins (third-party hosts that are not
 * reachable offline, such as Google Fonts, are not the subject of this test).
 *
 * :param page: Page under test.
 * :return: Live list of messages.
 */
function collectErrors(page: Page): string[] {
  const errors: string[] = [];
  const isLocal = (url: string): boolean => !url || ['localhost', '127.0.0.1'].includes(new URL(url).hostname);
  page.on('console', (message) => {
    if (message.type() === 'error' && isLocal(message.location().url)) {
      errors.push(`${message.text()} @ ${message.location().url}`);
    }
  });
  page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
  return errors;
}

/**
 * Wait until a service worker controls the page (the Angular worker claims the page, but
 * registers only when the app is stable).
 *
 * :param page: Page under test.
 */
async function waitForController(page: Page): Promise<void> {
  await expect
    .poll(() => page.evaluate(() => navigator.serviceWorker.controller !== null), { timeout: SERVICE_WORKER_TIMEOUT })
    .toBe(true);
}

test.describe('production build behind nginx', () => {
  test('serves the new build', async ({ page, request }) => {
    const leaks = await blockAmblema(page);
    serve('new');

    for (const path of ['/', DEEP_ROUTE]) {
      const response = await request.get(path);
      expect(response.status(), path).toBe(200);
      expect(response.headers()['content-type'], path).toContain('text/html');
      expect(await response.text(), path).toContain('<app-root');
    }

    const chunk = (await (await request.get('/ngsw.json')).json()).assetGroups
      .flatMap((group: { urls: string[] }) => group.urls)
      .find((url: string) => /^\/chunk-[^/]+\.js$/.test(url));
    expect(chunk, 'ngsw.json lists a chunk-*.js').toBeTruthy();
    const types: Array<[string, RegExp]> = [
      ['/ngsw.json', /^application\/json/],
      ['/ngsw-worker.js', /^(application|text)\/javascript/],
      ['/safety-worker.js', /^(application|text)\/javascript/],
      [chunk, /^(application|text)\/javascript/],
    ];
    for (const [path, type] of types) {
      const response = await request.get(path);
      expect(response.status(), path).toBe(200);
      const contentType = response.headers()['content-type'];
      console.log(`${path} -> ${contentType}`);
      expect(contentType, path).toMatch(type);
      expect(contentType, path).not.toContain('text/html');
    }

    // nginx 1.17.8 (production image) has no mime type for .webmanifest and serves it as
    // application/octet-stream; the vhost proposal is pending (see README). Here we only
    // require that it does not fall through to index.html.
    const manifest = await request.get('/manifest.webmanifest');
    expect(manifest.status(), '/manifest.webmanifest').toBe(200);
    console.log(`/manifest.webmanifest -> ${manifest.headers()['content-type']}`);
    expect(manifest.headers()['content-type'], '/manifest.webmanifest').not.toContain('text/html');

    // The deep route loads in the browser too (no redirect loop, no blank page).
    const errors = collectErrors(page);
    await page.goto(DEEP_ROUTE);
    await expect(page.getByRole('heading', { name: 'Iniciar sesión' })).toBeVisible();
    expect(errors).toEqual([]);
    expect(leaks).toEqual([]);
    reportBlocked();
  });

  test('registers the service worker', async ({ page }) => {
    const leaks = await blockAmblema(page);
    serve('new');
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'Iniciar sesión' })).toBeVisible();
    await waitForController(page);
    const state = await page.evaluate(async () => (await fetch('/ngsw/state')).text());
    expect(state).toMatch(/Driver state: NORMAL/);
    expect(leaks).toEqual([]);
    reportBlocked();
  });

  test('updates from the Angular 11 bundle', async ({ page }) => {
    test.setTimeout(180_000);
    const leaks = await blockAmblema(page);
    const oldMain = entryScript('old', /src="(main-es2015\.[^"]+\.js)"/);
    const newMain = entryScript('new', /src="(main-[^"]+\.js)"/);
    expect(newMain).not.toBe(oldMain);

    // The user has the Angular 11 bundle cached and its service worker in control.
    serve('old');
    await page.goto('/');
    expect(await page.content()).toContain(oldMain);
    await waitForController(page);
    // Let the old worker finish caching its assets before the deploy.
    await expect
      .poll(() => page.evaluate(async () => (await fetch('/ngsw/state')).text()), { timeout: SERVICE_WORKER_TIMEOUT })
      .toMatch(/Driver state: NORMAL/);

    // Deploy: same origin, new folder.
    const manifestHash = (): Promise<string> =>
      page.evaluate(async () => ((await (await fetch('/ngsw/state')).text()).match(/Latest manifest hash: (\S+)/) ?? [])[1]);
    const oldHash = await manifestHash();
    serve('new');
    const errors = collectErrors(page);
    let reloads = 0;
    let loaded = false;
    while (reloads < 2 && !loaded) {
      reloads += 1;
      await page.reload({ waitUntil: 'load' });
      loaded = (await page.content()).includes(newMain);
      if (!loaded) {
        // The reload makes the worker check for the new version; wait for it to be cached.
        await expect.poll(manifestHash, { timeout: SERVICE_WORKER_TIMEOUT }).not.toBe(oldHash);
      }
    }
    console.log(`document loaded the new ${newMain} after ${reloads} reload(s): ${loaded}`);
    expect(loaded, `new ${newMain} after at most 2 reloads`).toBe(true);
    await expect(page.getByRole('heading', { name: 'Iniciar sesión' })).toBeVisible();
    expect(await page.evaluate(() => performance.getEntriesByType('resource').map((e) => e.name))).not.toEqual(
      expect.arrayContaining([expect.stringContaining(oldMain)]),
    );
    expect(errors).toEqual([]);
    expect(leaks).toEqual([]);
    reportBlocked();
  });

  test('rolls back to the Angular 11 bundle', async ({ page }) => {
    test.setTimeout(180_000);
    const leaks = await blockAmblema(page);
    const oldMain = entryScript('old', /src="(main-es2015\.[^"]+\.js)"/);
    const newMain = entryScript('new', /src="(main-[^"]+\.js)"/);
    expect(newMain).not.toBe(oldMain);

    // The user runs the new bundle with its service worker in control and in NORMAL state.
    serve('new');
    await page.goto('/');
    expect(await page.content()).toContain(newMain);
    await waitForController(page);
    await expect
      .poll(() => page.evaluate(async () => (await fetch('/ngsw/state')).text()), { timeout: SERVICE_WORKER_TIMEOUT })
      .toMatch(/Driver state: NORMAL/);

    // Rollback: same origin, the Angular 11 folder is served again.
    const manifestHash = (): Promise<string> =>
      page.evaluate(async () => ((await (await fetch('/ngsw/state')).text()).match(/Latest manifest hash: (\S+)/) ?? [])[1]);
    const newHash = await manifestHash();
    serve('old');
    const errors = collectErrors(page);
    let reloads = 0;
    let loaded = false;
    while (reloads < 2 && !loaded) {
      reloads += 1;
      await page.reload({ waitUntil: 'load' });
      loaded = (await page.content()).includes(oldMain);
      if (!loaded) {
        // The reload makes the worker check for the older version; wait for it to be cached.
        await expect.poll(manifestHash, { timeout: SERVICE_WORKER_TIMEOUT }).not.toBe(newHash);
      }
    }
    console.log(`document loaded the old ${oldMain} after ${reloads} reload(s): ${loaded}`);
    expect(loaded, `old ${oldMain} after at most 2 reloads`).toBe(true);
    await expect(page.getByRole('heading', { name: 'Iniciar sesión' })).toBeVisible();
    expect(await page.evaluate(() => performance.getEntriesByType('resource').map((e) => e.name))).not.toEqual(
      expect.arrayContaining([expect.stringContaining(newMain)]),
    );
    expect(errors).toEqual([]);
    expect(leaks).toEqual([]);
    reportBlocked();
  });
});
