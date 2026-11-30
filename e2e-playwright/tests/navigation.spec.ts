import { test, expect } from './fixtures';
import { MENU_ROUTES } from './data';

/**
 * Visual and functional baseline of every static menu route, taken on Angular 11.
 * Each upgrade step must keep these screens equivalent.
 */
test.describe('menu routes', () => {
  for (const route of MENU_ROUTES) {
    test(route.name, async ({ page, apiServerErrors }) => {
      await page.goto(route.path);
      await page.waitForLoadState('networkidle');
      await expect(page).toHaveURL(new RegExp(route.path.replace(/\//g, '\\/')));
      // Wait for Nebular spinners to finish before capturing.
      await expect(page.locator('nb-spinner')).toHaveCount(0);
      await expect(page).toHaveScreenshot(`${route.name}.png`, { fullPage: true });
      expect(apiServerErrors).toEqual([]);
    });
  }
});
