import { Locator, Page } from '@playwright/test';
import { expect, test } from '../fixtures';
import { clickRowAction, closeModal, openModal, tableRows, waitForRows } from '../table';
import { reseedAndLogin } from './session';
import { confirmDeleteDialog, expectToast, pickNgSelect } from './ui';
import { expectStatuses, expectWrites, recordWrites } from './writes';

/**
 * Admin users: create, edit and delete one user, chained on the reseeded amblema_qa.
 * The seeded "Ana Administradora" is never touched.
 */
const ADMIN = {
  firstName: 'Elena',
  lastName: 'Pruebas',
  function: 'Analista',
  phone: '04140000001',
  cardType: 'V',
  cardId: '30000001',
  email: 'qa-e2e-admin@example.test',
  // Not .invalid as the brief said: the form pattern accepts a TLD of at most 6 letters.
  password: 'QaE2e26!',
  // First option of each ng-select by visible text (alphabetical order).
  state: 'Amazonas',
  municipality: 'Alto Orinoco',
  address: 'Calle QA 1',
};
const UPDATED_FUNCTION = 'Coordinadora';

test.describe.configure({ mode: 'serial' });

test.describe('admin users', () => {
  test.beforeAll(async ({ browser }) => {
    await reseedAndLogin(browser);
  });

  test.beforeEach(async ({ page }) => {
    await page.goto('/pages/admin-users');
    await waitForRows(page);
  });

  /** Row of the created admin. The list shows names, not emails, so match first and last name (cells are separate). */
  function adminRow(page: Page): Locator {
    return tableRows(page).filter({ hasText: ADMIN.firstName }).filter({ hasText: ADMIN.lastName });
  }

  /** 0-based position of the created admin in the list, as `clickRowAction` expects. */
  async function adminRowIndex(page: Page): Promise<number> {
    const texts = await tableRows(page).allInnerTexts();
    const index = texts.findIndex((text) => text.includes(ADMIN.firstName) && text.includes(ADMIN.lastName));
    expect(index, 'created admin is listed').toBeGreaterThanOrEqual(0);
    return index;
  }

  test('create', async ({ page }) => {
    const log = recordWrites(page);
    await page.getByRole('button', { name: 'REGISTRAR' }).click();
    const modal = openModal(page);
    await modal.getByPlaceholder('Nombre', { exact: true }).fill(ADMIN.firstName);
    await modal.getByPlaceholder('Apellido', { exact: true }).fill(ADMIN.lastName);
    await modal.getByPlaceholder('Cargo', { exact: true }).fill(ADMIN.function);
    await modal.getByPlaceholder('Télefono', { exact: true }).fill(ADMIN.phone);
    await modal.locator('select#type').selectOption(ADMIN.cardType);
    await modal.getByPlaceholder('Identidad', { exact: true }).fill(ADMIN.cardId);
    await modal.getByPlaceholder('Correo', { exact: true }).fill(ADMIN.email);
    await modal.getByPlaceholder('Contraseña', { exact: true }).fill(ADMIN.password);
    await pickNgSelect(modal, 'Estado', ADMIN.state);
    await pickNgSelect(modal, 'Municipio', ADMIN.municipality);
    await modal.getByPlaceholder('Calles / carreras', { exact: true }).fill(ADMIN.address);
    await modal.getByRole('button', { name: 'Guardar' }).click();

    await expectToast(page, 'Registro', 'Usuario registrado satisfactoriamente');
    await expectStatuses(log, [201]);
    expectWrites(log, 'admin-create');
    // The modal stays open after the creation.
    await closeModal(page);
    await expect(adminRow(page)).toHaveCount(1);
  });

  test('edit', async ({ page }) => {
    const log = recordWrites(page);
    await clickRowAction(page, 'edit', await adminRowIndex(page));
    const modal = openModal(page);
    await modal.getByPlaceholder('Cargo', { exact: true }).fill(UPDATED_FUNCTION);
    await modal.getByRole('button', { name: 'Editar' }).click();

    await expectToast(page, 'Actualización', 'Usuario actualizado satisfactoriamente');
    await expectStatuses(log, [200]);
    expectWrites(log, 'admin-edit');
    await closeModal(page);
    await expect(adminRow(page)).toContainText(UPDATED_FUNCTION);
  });

  test('delete', async ({ page }) => {
    const log = recordWrites(page);
    await clickRowAction(page, 'delete', await adminRowIndex(page));
    await confirmDeleteDialog(page);

    await expectToast(page, 'Eliminación', 'Usuario administrador eliminado');
    await expectStatuses(log, [200]);
    expectWrites(log, 'admin-delete');
    await expect(adminRow(page)).toHaveCount(0);
  });
});
