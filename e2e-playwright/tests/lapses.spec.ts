import { test, expect, expectPageScreenshot } from './fixtures';

/**
 * Baseline of the PECA lapse activities ("Contenido > Ajustes del PECA > Lapso N").
 * The menu entries are built at runtime from the active school year's PECA setting,
 * so the links are discovered from the rendered menu instead of hardcoded.
 */
for (const lapse of [1, 2, 3]) {
  test(`lapse ${lapse} activities`, async ({ page, apiServerErrors }) => {
    await page.goto('/pages/dashboard');

    const links = page.locator(`a[href*="/peca-setting/lapse/"][href$="/${lapse}"]`);
    await expect(links.first()).toBeAttached();
    const entries = await links.evaluateAll((anchors) =>
      anchors.map((a) => ({
        href: a.getAttribute('href') as string,
        title: (a.textContent ?? '').trim(),
      })),
    );
    expect(entries.length, `activities in lapse ${lapse}`).toBeGreaterThan(0);

    // Navigate like a user: the activity screens take their title from the menu click.
    const menu = page.locator('nb-menu');
    for (const label of ['Contenido', 'Ajustes del PECA', `Lapso ${lapse}`]) {
      await menu.getByText(label, { exact: true }).click();
    }
    for (const [index, entry] of entries.entries()) {
      await test.step(entry.title, async () => {
        await menu.locator(`a[href="${entry.href}"]`).click();
        await expect(page).toHaveURL(new RegExp(`${entry.href}$`));
        await expectPageScreenshot(page, `lapse${lapse}-${index + 1}.png`, true);
      });
    }
    expect(apiServerErrors).toEqual([]);
  });
}
