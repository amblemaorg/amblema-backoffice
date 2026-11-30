import { test as setup, expect } from '@playwright/test';
import { SUPERADMIN } from './data';

setup('log in as QA superadmin', async ({ page }) => {
  await page.goto('/auth/login');
  await page.locator('#input-email').fill(SUPERADMIN.email);
  await page.locator('#input-password').fill(SUPERADMIN.password);
  await page.getByRole('button', { name: /iniciar sesión/i }).click();
  await expect(page).toHaveURL(/\/pages\/dashboard/);
  await page.context().storageState({ path: '.auth/superadmin.json' });
});
