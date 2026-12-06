import { expect, test } from '../fixtures';
import { rowAction, tableRows, waitForRows } from '../table';
import { reseedAndLogin } from './session';
import { exactText } from './ui';
import { expectStatuses, expectWrites, recordWrites } from './writes';

/**
 * Learning modules ("Temas del Pensum"): edit the duration of the seeded priority 1
 * module, on the reseeded amblema_qa.
 *
 * The duration input uses the ngx-mask `00:00` mask: the seeded module is listed and
 * shown as 00:30, and the mask drops the colon again when the form is saved. The edit goes
 * through the whole stepper; step 2 needs at least one media item and the seed has none,
 * so a video is registered on the way.
 */
/** Title of the seeded priority 1 module, as listed in the table. */
const MODULE = 'Conoce el método AmbLeMa';
const DURATION = '02:15';
const VIDEO_URL = 'https://example.invalid/learning-qa.mp4';

test.describe.configure({ mode: 'serial' });

test.describe('learning', () => {
  test.beforeAll(async ({ browser }) => {
    await reseedAndLogin(browser);
  });

  test('learning: save module duration', async ({ page }) => {
    await page.goto('/pages/content/learning');
    await waitForRows(page);
    const row = tableRows(page).filter({ has: page.locator('td', { hasText: exactText(MODULE) }) });
    await expect(row).toHaveCount(1);
    await rowAction(row, 'edit').click();

    // Step 1: the masked duration shows the seeded value, then the new one.
    const duration = page.getByPlaceholder('HH:MM', { exact: true });
    await expect(duration).toHaveValue('00:30');
    await duration.fill('');
    await duration.pressSequentially(DURATION.replace(':', ''));
    await expect(duration).toHaveValue(DURATION);
    await page.locator('app-general-form').getByRole('button', { name: 'Siguiente' }).click();

    // Step 2: register one video.
    const media = page.locator('app-general-media-form');
    await media.locator('nb-radio', { hasText: 'Video' }).click();
    await media.locator('#url-video').fill(VIDEO_URL);
    await media.locator('textarea').fill('Video QA');
    await media.getByRole('button', { name: 'Registrar', exact: true }).click();
    await expect(media.locator('angular2-smart-table tbody tr').filter({ hasText: 'Video QA' })).toHaveCount(1);
    await media.getByRole('button', { name: 'Siguiente' }).click();

    // Steps 3 and 4 keep the seeded values; step 5 saves.
    await page.locator('app-secondary-form').getByRole('button', { name: 'Siguiente' }).click();
    // Step 4's buttons are siblings of app-secondary-media-form; only the current step is shown.
    await expect(page.locator('app-secondary-media-form')).toBeVisible();
    await page.getByRole('button', { name: 'Siguiente' }).filter({ visible: true }).click();
    const log = recordWrites(page);
    await page.locator('app-quizz-form').getByRole('button', { name: 'Guardar' }).click();

    await expect(page.getByText('Registro guardado exitosamente')).toBeVisible();
    // Known front bug (out of scope): QuizzFormComponent.onSaveAll subscribes to the store,
    // so the UpdateLearning dispatched with the response emits again and sends a second PUT.
    await expectStatuses(log, [200, 200]);
    expectWrites(log, 'learning-module-duration');

    // The table shows the new duration.
    await page.goto('/pages/content/learning');
    await waitForRows(page);
    await expect(row).toContainText(DURATION);
  });
});
