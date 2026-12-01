import { Locator, Page } from '@playwright/test';
import { expect, test } from '../fixtures';
import { closeModal, openModal, tableRows, waitForRows } from '../table';
import { reseedAndLogin } from './session';
import { confirmDeleteDialog, expectToast, pickNgSelect } from './ui';
import { expectStatuses, expectWrites, recordWrites } from './writes';

/**
 * Projects: create a project with only a school, try the two rejected creations (school
 * already in a project, PECA phase without the three entities), then edit (add a sponsor)
 * and delete the created project, chained on the reseeded amblema_qa.
 */
const FREE_SCHOOL = 'U.E. Andrés Bello';
const TAKEN_SCHOOL = 'U.E. Los Samanes';
const COORDINATOR = 'María Torres';
const SPONSOR = 'Fundación Horizonte';

test.describe.configure({ mode: 'serial' });

test.describe('projects', () => {
  test.beforeAll(async ({ browser }) => {
    await reseedAndLogin(browser);
  });

  test.beforeEach(async ({ page }) => {
    await page.goto('/pages/projects');
    await waitForRows(page);
  });

  /**
   * Row of a project, located by its school name.
   *
   * :param page: Page that shows the projects table.
   * :param school: School name.
   */
  function projectRow(page: Page, school: string = FREE_SCHOOL): Locator {
    return tableRows(page).filter({ hasText: school });
  }

  /**
   * Action icon of a located row (`clickRowAction` works by index; this acts on the row).
   *
   * :param row: Located table row.
   * :param action: Row action.
   */
  function rowAction(row: Locator, action: 'edit' | 'delete'): Locator {
    const selector = action === 'edit' ? 'a.ng2-smart-action:has(i.nb-edit)' : 'a.ng2-smart-action:has(i.nb-trash)';
    return row.locator(selector).first();
  }

  /**
   * Open the create form.
   *
   * :param page: Page that shows the projects table.
   * :return: The open form.
   */
  async function openCreateForm(page: Page): Promise<Locator> {
    await page.getByRole('button', { name: 'Registrar', exact: true }).click();
    return openModal(page);
  }

  test('create', async ({ page }) => {
    const log = recordWrites(page);
    const modal = await openCreateForm(page);
    await pickNgSelect(modal, 'Escuela', FREE_SCHOOL);
    await modal.getByRole('button', { name: 'Guardar', exact: true }).click();

    await expectToast(page, 'Registro proyecto', 'Proyecto registrado correctamente');
    await expectStatuses(log, [201]);
    expectWrites(log, 'project-create');
    await closeModal(page);
    await expect(projectRow(page)).toHaveCount(1);
  });

  test('create duplicate school', async ({ page }) => {
    const log = recordWrites(page);
    const modal = await openCreateForm(page);
    await pickNgSelect(modal, 'Escuela', TAKEN_SCHOOL);
    await modal.getByRole('button', { name: 'Guardar', exact: true }).click();

    await expectToast(page, 'Escuela dublicada', 'Existe un proyecto con la escuela seleccionada');
    await expectStatuses(log, [400]);
    expectWrites(log, 'project-create-duplicate');
    await closeModal(page);
  });

  test('create phase 2 incomplete', async ({ page }) => {
    const log = recordWrites(page);
    const modal = await openCreateForm(page);
    await pickNgSelect(modal, 'Coordinador', COORDINATOR);
    await modal.locator('select[formcontrolname="phase"]').selectOption({ label: 'En PECA' });
    await modal.getByRole('button', { name: 'Guardar', exact: true }).click();

    await expectToast(
      page,
      'Error',
      'Al crear un proyecto en fase PECA, se debe seleccionar las tres entidades.',
    );
    await expectStatuses(log, [400]);
    expectWrites(log, 'project-create-peca-incomplete');
    await closeModal(page);
  });

  test('edit', async ({ page }) => {
    const log = recordWrites(page);
    await rowAction(projectRow(page), 'edit').click();
    const modal = openModal(page);
    // The form is patched asynchronously once the project is loaded.
    await expect(modal.locator('app-select-school')).toContainText(FREE_SCHOOL);
    await pickNgSelect(modal, 'Padrino', SPONSOR);
    await modal.getByRole('button', { name: 'Editar' }).click();

    await expectToast(page, 'Actualización', 'Actualización de proyecto exitoso');
    await expectStatuses(log, [200]);
    expectWrites(log, 'project-edit');
    await closeModal(page);
    await expect(projectRow(page)).toContainText(SPONSOR);
  });

  test('delete', async ({ page }) => {
    const log = recordWrites(page);
    await rowAction(projectRow(page), 'delete').click();
    await confirmDeleteDialog(page);

    await expectToast(page, 'Eliminación', 'Se ha eliminado un proyecto');
    await expectStatuses(log, [200]);
    expectWrites(log, 'project-delete');
    await expect(projectRow(page)).toHaveCount(0);
  });
});
