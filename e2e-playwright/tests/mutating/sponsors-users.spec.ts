import { Locator, Page } from '@playwright/test';
import { expect, test } from '../fixtures';
import { closeModal, openModal, rowAction, tableRows, waitForRows } from '../table';
import { reseedAndLogin } from './session';
import { confirmDeleteDialog, expectToast, pickNgSelect } from './ui';
import { expectStatuses, expectWrites, recordWrites } from './writes';

/**
 * Sponsor users: create, edit and delete one sponsor, chained on the reseeded amblema_qa.
 */
const SPONSOR = {
  name: 'Padrino E2E C.A.',
  // Not .invalid as the brief said: the form pattern accepts a TLD of at most 6 letters.
  email: 'qa-e2e-padrino@example.test',
  // The create form requires exactly 8 characters.
  password: 'QaE2e26!',
  // The J document: 8-9 digits (the card type is fixed to J and removed before submit).
  companyRif: '300000031',
  companyPhone: '02120000002',
  contactFirstName: 'Luis',
  contactLastName: 'Contacto',
  contactEmail: 'qa-e2e-contacto@example.test',
  contactPhone: '04140000002',
  addressCity: 'Valencia',
  address: 'Av. QA 2',
};
/** Value of the "Tienda" option of the company type select. */
const TYPE_STORE = '2';
/** Value of the "Otro" option: makes "Otra empresa" required. */
const TYPE_OTHER = '0';
const OTHER_TYPE_TEXT = 'Cooperativa';

test.describe.configure({ mode: 'serial' });

test.describe('sponsor users', () => {
  test.beforeAll(async ({ browser }) => {
    await reseedAndLogin(browser);
  });

  test.beforeEach(async ({ page }) => {
    await page.goto('/pages/sponsors-users');
    await waitForRows(page);
  });

  /** Row of the sponsor under test, located by its (unique) email. */
  function sponsorRow(page: Page): Locator {
    return tableRows(page).filter({ hasText: SPONSOR.email });
  }


  test('create', async ({ page }) => {
    const log = recordWrites(page);
    await page.getByRole('button', { name: 'Registrar', exact: true }).click();
    const modal = openModal(page);
    await modal.getByPlaceholder('Nombre de la empresa', { exact: true }).fill(SPONSOR.name);
    await modal.getByPlaceholder('RIF de la empresa', { exact: true }).fill(SPONSOR.companyRif);
    await modal.getByPlaceholder('Teléfono de la empresa', { exact: true }).fill(SPONSOR.companyPhone);
    await modal.getByPlaceholder('Correo', { exact: true }).fill(SPONSOR.email);
    await modal.getByPlaceholder('Contraseña', { exact: true }).fill(SPONSOR.password);
    await modal.locator('select#type-company').selectOption(TYPE_STORE);
    await modal
      .getByPlaceholder('Nombre de la persona de contacto', { exact: true })
      .fill(SPONSOR.contactFirstName);
    await modal
      .getByPlaceholder('Apellido de la persona de contacto', { exact: true })
      .fill(SPONSOR.contactLastName);
    await modal
      .getByPlaceholder('Teléfono de la persona de contacto', { exact: true })
      .fill(SPONSOR.contactPhone);
    await modal
      .getByPlaceholder('Correo de la persona de contacto', { exact: true })
      .fill(SPONSOR.contactEmail);
    // First real option of each select; the municipality list loads after the state.
    await pickNgSelect(modal, 'Estado');
    await pickNgSelect(modal, 'Municipio');
    await modal.getByPlaceholder('Ciudad', { exact: true }).fill(SPONSOR.addressCity);
    await modal.getByPlaceholder('Calles / carreras', { exact: true }).fill(SPONSOR.address);
    const save = modal.getByRole('button', { name: 'Guardar', exact: true });
    await save.click();
    // App quirk (Angular 11): on a fresh create form the RIF keeps a stale maxlength of 8
    // until the first submit re-runs the document validators, so a valid 9-digit RIF makes
    // the first click a no-op (form invalid, nothing sent). Click again only if nothing was
    // sent: once the upgrade fixes the quirk, the first click goes through and the second
    // is skipped (a second create would break the reference).
    await expect
      .poll(() => log.writes.length, { timeout: 1_500 })
      .toBeGreaterThan(0)
      .catch(async () => {
        test.info().annotations.push({ type: 'known-bug', description: 'sponsor create: stale RIF maxlength, second click' });
        await save.click();
      });

    await expectToast(page, 'Registro', 'Padrino registrado satisfactoriamente');
    await expectStatuses(log, [201]);
    expectWrites(log, 'sponsor-create');
    // The submit button may stay on "Guardando...": close the modal without waiting for it.
    await closeModal(page);
    await expect(sponsorRow(page)).toHaveCount(1);
  });

  test('edit', async ({ page }) => {
    const log = recordWrites(page);
    await rowAction(sponsorRow(page), 'edit').click();
    const modal = openModal(page);
    await modal.locator('select#type-company').selectOption(TYPE_OTHER);
    // "Otra empresa" appears (and becomes required) once the type is "Otro".
    await modal.getByPlaceholder('Otra empresa', { exact: true }).fill(OTHER_TYPE_TEXT);
    await modal.getByRole('button', { name: 'Editar' }).click();

    await expectToast(page, 'Actualización', 'Usuario actualizado satisfactoriamente');
    await expectStatuses(log, [200]);
    expectWrites(log, 'sponsor-edit');
    await closeModal(page);

    // The list shows no company type: reload and reopen the form to check the stored value.
    await page.reload();
    await waitForRows(page);
    await rowAction(sponsorRow(page), 'edit').click();
    const reopened = openModal(page);
    await expect(reopened.locator('select#type-company')).toHaveValue(TYPE_OTHER);
    await expect(reopened.getByPlaceholder('Otra empresa', { exact: true })).toHaveValue(OTHER_TYPE_TEXT);
    await closeModal(page);
  });

  test('delete', async ({ page }) => {
    const log = recordWrites(page);
    await rowAction(sponsorRow(page), 'delete').click();
    await confirmDeleteDialog(page);

    await expectToast(page, 'Eliminación', 'Usuario padrino eliminado');
    await expectStatuses(log, [200]);
    expectWrites(log, 'sponsor-delete');
    await expect(sponsorRow(page)).toHaveCount(0);
  });
});
