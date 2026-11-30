import { test, expect } from './fixtures';
import {
  cancelDeleteDialog, clickRowAction, closeModal, hasRowAction, openModal, tableRows, waitForRows,
} from './table';

/**
 * Baseline of the detail, form and confirmation modals of every seeded list.
 * Read-only: forms are opened and closed without saving and the delete dialog is
 * always dismissed with "Cancelar".
 */
const LISTS: { name: string; path: string; register: boolean }[] = [
  { name: 'admin-users', path: '/pages/admin-users', register: true },
  { name: 'coordinators-users', path: '/pages/coordinators-users', register: true },
  { name: 'sponsors-users', path: '/pages/sponsors-users', register: true },
  { name: 'schools-users', path: '/pages/schools-users', register: true },
  { name: 'projects', path: '/pages/projects', register: true },
  { name: 'requests-project', path: '/pages/requests/project-requests', register: false },
  { name: 'requests-creation', path: '/pages/requests/creation-requests', register: false },
  { name: 'requests-validate-information', path: '/pages/requests/requests-validate-information', register: false },
  { name: 'requests-amblema-confirmation', path: '/pages/requests/amblema-confirmation-request', register: false },
];

for (const list of LISTS) {
  test.describe(list.name, () => {
    test.beforeEach(async ({ page }) => {
      await page.goto(list.path);
      await waitForRows(page);
    });

    if (list.register) {
      test('register form', async ({ page, apiServerErrors }) => {
        await page.getByRole('button', { name: 'REGISTRAR' }).click();
        await expect(openModal(page)).toBeVisible();
        await expect(page).toHaveScreenshot(`${list.name}-register.png`);
        await closeModal(page);
        expect(apiServerErrors).toEqual([]);
      });
    }

    test('view first row', async ({ page, apiServerErrors }) => {
      await clickRowAction(page, 'view');
      await expect(openModal(page)).toBeVisible();
      await page.waitForLoadState('networkidle');
      await expect(page).toHaveScreenshot(`${list.name}-view.png`);
      await closeModal(page);
      expect(apiServerErrors).toEqual([]);
    });

    test('edit first row', async ({ page, apiServerErrors }) => {
      test.skip(!(await hasRowAction(page, 'edit')), 'no edit action on this list');
      await clickRowAction(page, 'edit');
      await expect(openModal(page)).toBeVisible();
      await page.waitForLoadState('networkidle');
      await expect(page).toHaveScreenshot(`${list.name}-edit.png`);
      await closeModal(page);
      expect(apiServerErrors).toEqual([]);
    });

    test('delete dialog is cancelled', async ({ page }) => {
      test.skip(!(await hasRowAction(page, 'delete')), 'no delete action on this list');
      const rows = await tableRows(page).count();
      await clickRowAction(page, 'delete');
      await expect(openModal(page).getByRole('button', { name: 'Confirmar' })).toBeVisible();
      await expect(page).toHaveScreenshot(`${list.name}-delete-dialog.png`);
      await cancelDeleteDialog(page);
      await expect(tableRows(page)).toHaveCount(rows);
    });
  });
}

test.describe('project modules', () => {
  test('modules of the first PECA project', async ({ page, apiServerErrors }) => {
    await page.goto('/pages/projects');
    await waitForRows(page);
    await clickRowAction(page, 'modules');
    await expect(page).toHaveURL(/\/pages\/projects\/modules\//);
    await page.waitForLoadState('networkidle');
    await expect(page.locator('nb-spinner')).toHaveCount(0);
    await expect(page).toHaveScreenshot('project-modules.png', { fullPage: true });
    expect(apiServerErrors).toEqual([]);
  });
});
