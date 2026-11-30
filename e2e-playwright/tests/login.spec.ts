import { test, expect, expectPageScreenshot } from './fixtures';
import { SUPERADMIN } from './data';

test.use({ storageState: { cookies: [], origins: [] } });

test.describe('login', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/auth/login');
  });

  test('renders the login form', async ({ page, apiServerErrors }) => {
    await expect(page.getByRole('heading', { name: 'Iniciar sesión' })).toBeVisible();
    await expectPageScreenshot(page, 'login.png');
    expect(apiServerErrors).toEqual([]);
  });

  test('rejects wrong credentials', async ({ page }) => {
    await page.locator('#input-email').fill(SUPERADMIN.email);
    await page.locator('#input-password').fill('Wrong123');
    await page.getByRole('button', { name: /iniciar sesión/i }).click();
    await expect(page.getByText(/combinación de inicio de sesión/i)).toBeVisible();
    await expect(page).toHaveURL(/\/auth\/login/);
    await expectPageScreenshot(page, 'login-error.png');
  });

  test('password input is capped at 8 characters', async ({ page }) => {
    // Legacy rule (src/app/auth/auth.module.ts: min/maxLength 8). The upgrade must keep it
    // or change it on purpose together with the backend.
    await page.locator('#input-password').fill('123456789012');
    await expect(page.locator('#input-password')).toHaveValue('12345678');
  });

  test('logs in and lands on the dashboard', async ({ page }) => {
    await page.locator('#input-email').fill(SUPERADMIN.email);
    await page.locator('#input-password').fill(SUPERADMIN.password);
    await page.getByRole('button', { name: /iniciar sesión/i }).click();
    await expect(page).toHaveURL(/\/pages\/dashboard/);
    await expect(page.getByText('¡Bienvenido al administrador de AmbLeMa!')).toBeVisible();
  });

  test('protected routes redirect to login', async ({ page }) => {
    await page.goto('/pages/projects');
    await expect(page).toHaveURL(/\/auth\/login\?returnUrl=%2Fpages%2Fprojects/);
  });
});
