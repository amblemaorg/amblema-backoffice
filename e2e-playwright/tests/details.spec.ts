import { test, expect, expectElementScreenshot, expectPageScreenshot } from './fixtures';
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
        await expectElementScreenshot(page, openModal(page), `${list.name}-register.png`);
        await closeModal(page);
        expect(apiServerErrors).toEqual([]);
      });
    }

    test('view first row', async ({ page, apiServerErrors }) => {
      await clickRowAction(page, 'view');
      await expect(openModal(page)).toBeVisible();
      await expectElementScreenshot(page, openModal(page), `${list.name}-view.png`);
      await closeModal(page);
      expect(apiServerErrors).toEqual([]);
    });

    test('edit first row', async ({ page, apiServerErrors }) => {
      test.skip(!(await hasRowAction(page, 'edit')), 'no edit action on this list');
      await clickRowAction(page, 'edit');
      await expect(openModal(page)).toBeVisible();
      await expectElementScreenshot(page, openModal(page), `${list.name}-edit.png`);
      await closeModal(page);
      expect(apiServerErrors).toEqual([]);
    });

    test('delete dialog is cancelled', async ({ page }) => {
      test.skip(!(await hasRowAction(page, 'delete')), 'no delete action on this list');
      const rows = await tableRows(page).count();
      await clickRowAction(page, 'delete');
      await expect(openModal(page).getByRole('button', { name: 'Confirmar' })).toBeVisible();
      await expectElementScreenshot(page, openModal(page), `${list.name}-delete-dialog.png`);
      await cancelDeleteDialog(page);
      await expect(tableRows(page)).toHaveCount(rows);
    });
  });
}

test.describe('project training modules', () => {
  // Row 0: PECA project with an instructed coordinator. Row 2: project in steps whose
  // coordinator has approved, failed and pending modules (see seed_qa.py).
  for (const [row, name] of [[0, 'instructed'], [2, 'in-progress']] as const) {
    test(`modules of the ${name} coordinator`, async ({ page, apiServerErrors }) => {
      await page.goto('/pages/projects');
      await waitForRows(page);
      await clickRowAction(page, 'modules', row);
      await expect(page).toHaveURL(/\/pages\/projects\/modules\//);
      await expectPageScreenshot(page, `project-modules-${name}.png`);
      expect(apiServerErrors).toEqual([]);
    });
  }

  test('quiz answers of an approved module', async ({ page, apiServerErrors }) => {
    await page.goto('/pages/projects');
    await waitForRows(page);
    await clickRowAction(page, 'modules', 2);
    await page.getByRole('button', { name: /ver respuestas/i }).first().click();
    await expect(openModal(page)).toBeVisible();
    await expectElementScreenshot(page, openModal(page), 'project-modules-answers.png');
    await closeModal(page);
    expect(apiServerErrors).toEqual([]);
  });
});
