import { expect, test } from '../fixtures';
import { reseedAndLogin } from './session';
import { exactText, expectToast } from './ui';
import { expectStatuses, expectWrites, recordWrites } from './writes';

/**
 * PECA lapse administration: switch off a standard activity of lapse 2, on the reseeded
 * amblema_qa.
 *
 * The status column is a custom angular2-smart-table cell (SpecialToggleComponent), so
 * this pins both the custom renderer and the write it sends. AmbLeMonedas is active in
 * lapse 2 (seed_qa.py, ACTIVE_LAPSE_ACTIVITIES) and, unlike the annual convention and
 * preparation, toggles without a confirmation dialog.
 */
const ACTIVITY = 'AmbLeMonedas';

test.describe.configure({ mode: 'serial' });

test.describe('admin lapses', () => {
  test.beforeAll(async ({ browser }) => {
    await reseedAndLogin(browser);
  });

  test('admin lapses: toggle an activity', async ({ page }) => {
    await page.goto('/pages/content/peca-setting/admin-lapses');
    // Only lapse 1 is expanded on load.
    const lapse = page.locator('nb-accordion-item').filter({
      has: page.locator('nb-accordion-item-header', { hasText: exactText('Lapso 2') }),
    });
    await lapse.locator('nb-accordion-item-header').click();
    const row = lapse
      .locator('angular2-smart-table tbody tr')
      .filter({ has: page.locator('td', { hasText: exactText(ACTIVITY) }) });
    await expect(row).toHaveCount(1);
    const toggle = row.locator('app-special-toggle');
    await expect(toggle.locator('label')).toHaveText(exactText('Activo'));

    const log = recordWrites(page);
    await toggle.locator('label').click();

    await expectToast(page, 'Actualización', 'Se ha cambiado el estatus de una actividad');
    await expectStatuses(log, [200]);
    expectWrites(log, 'admin-lapses-toggle');
    await expect(toggle.locator('label')).toHaveText(exactText('Inactivo'));
  });
});
