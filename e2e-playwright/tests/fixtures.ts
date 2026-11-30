import { test as base, expect } from '@playwright/test';

/** Hosts the backoffice may contact during the E2E run. */
const ALLOWED_HOSTS = new Set([
  'localhost:2004',
  'localhost:10505',
  'fonts.googleapis.com',
  'fonts.gstatic.com',
  // Google Maps (agm) used by the school forms; real project key.
  'maps.googleapis.com',
  'maps.gstatic.com',
]);

type Fixtures = {
  /** Backend responses with status >= 500, collected during the test. */
  apiServerErrors: string[];
};

/**
 * Base test that fails if the page talks to any host outside the local stack
 * (e.g. the production API) and records backend 5xx responses.
 */
export const test = base.extend<Fixtures>({
  apiServerErrors: async ({ page }, use) => {
    const foreign: string[] = [];
    const serverErrors: string[] = [];
    page.on('request', (request) => {
      const url = new URL(request.url());
      if (url.protocol.startsWith('http') && !ALLOWED_HOSTS.has(url.host)) {
        foreign.push(request.url());
      }
    });
    page.on('response', (response) => {
      if (response.url().includes(':10505') && response.status() >= 500) {
        serverErrors.push(`${response.status()} ${response.request().method()} ${response.url()}`);
      }
    });
    await use(serverErrors);
    expect(foreign, 'requests outside the local stack').toEqual([]);
  },
});

export { expect };
