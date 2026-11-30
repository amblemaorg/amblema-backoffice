import { test, expect, expectPageScreenshot } from './fixtures';
import { MENU_ROUTES } from './data';

/**
 * Visual and functional baseline of every static menu route, taken on Angular 11.
 * Each upgrade step must keep these screens equivalent.
 */
test.describe('menu routes', () => {
  for (const route of MENU_ROUTES) {
    test(route.name, async ({ page, apiServerErrors }) => {
      await page.goto(route.path);
      await expect(page).toHaveURL(new RegExp(route.path.replace(/\//g, '\\/')));
      await expectPageScreenshot(page, `${route.name}.png`);
      expect(apiServerErrors).toEqual([]);
    });
  }
});
