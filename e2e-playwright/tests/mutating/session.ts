import { execFileSync } from 'node:child_process';
import { Browser, expect, test } from '@playwright/test';
import { SUPERADMIN } from '../data';

/** Storage state of the "mutating" project, rewritten by `reseedAndLogin`. */
export const MUTATING_STATE = '.auth/mutating.json';

/**
 * Reset amblema_qa with the QA seed and log in again as the QA superadmin.
 *
 * The JWT carries the superadmin id. `seed_qa.py --reset` recreates the user with a new
 * id, so a token issued before the reseed is rejected on writes (403) even though reads
 * still work. Every mutating spec calls this in `beforeAll` so it starts from the seed
 * with a valid session; the project reads the session from `MUTATING_STATE`.
 *
 * Must be called inside a test or hook: the base URL comes from the project config
 * (importing it from playwright.config.ts would be circular).
 *
 * :param browser: Browser used to open a clean context for the login.
 */
export async function reseedAndLogin(browser: Browser): Promise<void> {
  // The reseed alone takes ~23 s, too close to the default 30 s hook timeout once the
  // login is added: extend the calling hook by the reseed timeout below.
  test.info().setTimeout(test.info().timeout + 120_000);
  execFileSync(
    'docker',
    ['exec', '-w', '/home', 'amblema_development_back', 'python', 'scripts/seed_qa.py', '--reset'],
    // Throws on a non-zero exit code or on timeout.
    { timeout: 120_000, stdio: 'pipe' },
  );
  // The fixture browser applies the project options to new contexts: an explicit empty
  // state avoids reading MUTATING_STATE (missing on the first run, stale after a reseed).
  const context = await browser.newContext({
    baseURL: test.info().project.use.baseURL,
    storageState: { cookies: [], origins: [] },
  });
  try {
    const page = await context.newPage();
    await page.goto('/auth/login');
    await page.locator('#input-email').fill(SUPERADMIN.email);
    await page.locator('#input-password').fill(SUPERADMIN.password);
    await page.getByRole('button', { name: /iniciar sesión/i }).click();
    await expect(page).toHaveURL(/\/pages\/dashboard/);
    await context.storageState({ path: MUTATING_STATE });
  } finally {
    await context.close();
  }
}
