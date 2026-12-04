import { Locator, Page } from '@playwright/test';
import { expect, test } from '../fixtures';
import { cancelDeleteDialog, closeModal, openModal, rowAction, tableRows, waitForRows } from '../table';
import { reseedAndLogin } from './session';
import { confirmDeleteDialog, expectToast, pickNgSelect } from './ui';
import { expectStatuses, expectWrites, recordWrites } from './writes';

/**
 * Coordinator users: create, edit and delete one coordinator, chained on the reseeded
 * amblema_qa, plus a delete blocked because the coordinator belongs to a PECA project.
 * Never uses "resend password" (generates a password and sends an email).
 */
const COORDINATOR = {
  firstName: 'Elena',
  lastName: 'Pruebas',
  phone: '04140000001',
  cardType: 'V',
  cardId: '30000002',
  // Not .invalid as the brief said: the form pattern accepts a TLD of at most 6 letters.
  email: 'qa-e2e-coordinador@example.test',
  // The create form requires exactly 8 characters.
  password: 'QaE2e26!',
  homePhone: '02120000001',
  // State and municipality are chosen by visible name.
  state: 'Amazonas',
  municipality: 'Alto Orinoco',
  address: 'Calle QA 1',
  city: 'Caracas',
  home: 'Casa QA',
};
/** Birthdate picked in the calendar: 15 March 1990. */
const BIRTH = { year: 1990, month: /^mar/i, day: '15' };
const UPDATED_PROFESSION = 'Docente';
/** Seeded coordinator that belongs to a PECA project: cannot be deleted. */
const BLOCKED = { firstName: 'Carla', lastName: 'Rojas' };

test.describe.configure({ mode: 'serial' });

test.describe('coordinator users', () => {
  test.beforeAll(async ({ browser }) => {
    await reseedAndLogin(browser);
  });

  test.beforeEach(async ({ page }) => {
    await page.goto('/pages/coordinators-users');
    await waitForRows(page);
  });

  /** Row of a coordinator. The list shows names, not emails, so match first and last name (cells are separate). */
  function coordinatorRow(page: Page, firstName: string, lastName: string): Locator {
    return tableRows(page).filter({ hasText: firstName }).filter({ hasText: lastName });
  }


  /**
   * Pick the birthdate in the ngx-bootstrap calendar by navigating it (the input is
   * readonly): year view, back until the year is listed, then month and day.
   */
  async function pickBirthdate(modal: Locator, page: Page): Promise<void> {
    await modal.getByPlaceholder('Fecha de nacimiento', { exact: true }).click();
    const picker = page.locator('bs-datepicker-container').filter({ visible: true }).last();
    await picker.locator('bs-datepicker-navigation-view button.current').last().click();
    const year = picker.locator('bs-years-calendar-view td span', { hasText: String(BIRTH.year) });
    for (let i = 0; i < 10 && (await year.count()) === 0; i++) {
      await picker.locator('bs-datepicker-navigation-view button.previous').click();
    }
    await year.first().click();
    await picker.locator('bs-month-calendar-view td span').filter({ hasText: BIRTH.month }).first().click();
    await picker
      .locator('bs-days-calendar-view td span:not(.is-other-month)')
      .getByText(BIRTH.day, { exact: true })
      .first()
      .click();
  }

  test('create', async ({ page }) => {
    // Since ngx-bootstrap 8 the datepicker sends the picked day at local midnight
    // (04:00 UTC in Caracas); up to 7 it kept the current time of day. The clock stays
    // pinned to noon in Caracas (16:00 UTC) on the real date so the run does not depend on
    // the time it starts; the timezone itself stays unmasked.
    // The pin applies to this page only (the other tests run with the real clock).
    const noon = new Date();
    noon.setUTCHours(16, 0, 0, 0);
    await page.clock.setFixedTime(noon);
    const log = recordWrites(page);
    await page.getByRole('button', { name: 'Registrar', exact: true }).click();
    const modal = openModal(page);
    await modal.getByPlaceholder('Nombre', { exact: true }).fill(COORDINATOR.firstName);
    await modal.getByPlaceholder('Apellido', { exact: true }).fill(COORDINATOR.lastName);
    await modal.getByPlaceholder('Correo', { exact: true }).fill(COORDINATOR.email);
    await modal.getByPlaceholder('Contraseña', { exact: true }).fill(COORDINATOR.password);
    await modal.locator('select#type').selectOption(COORDINATOR.cardType);
    await modal.getByPlaceholder('Identidad', { exact: true }).fill(COORDINATOR.cardId);
    await modal.getByPlaceholder('Télefono', { exact: true }).fill(COORDINATOR.phone);
    await modal.getByPlaceholder('Teléfono de habitación', { exact: true }).fill(COORDINATOR.homePhone);
    await pickBirthdate(modal, page);
    // First real option of the select (index 0 is the disabled placeholder).
    await modal.locator('select#sex').selectOption({ index: 1 });
    await pickNgSelect(modal, 'Estado', COORDINATOR.state);
    await pickNgSelect(modal, 'Municipio', COORDINATOR.municipality);
    await modal.getByPlaceholder('Calles / carreras', { exact: true }).fill(COORDINATOR.address);
    await modal.getByPlaceholder('Ciudad', { exact: true }).fill(COORDINATOR.city);
    await modal.getByPlaceholder('Casa / Edificio', { exact: true }).fill(COORDINATOR.home);
    await modal.getByRole('button', { name: 'Guardar' }).click();

    await expectToast(page, 'Registro', 'Usuario coordinador registrado');
    await expectStatuses(log, [201]);
    expectWrites(log, 'coordinator-create');
    // The modal stays open after the creation.
    await closeModal(page);
    await expect(coordinatorRow(page, COORDINATOR.firstName, COORDINATOR.lastName)).toHaveCount(1);
  });

  test('edit', async ({ page }) => {
    const log = recordWrites(page);
    await rowAction(coordinatorRow(page, COORDINATOR.firstName, COORDINATOR.lastName), 'edit').click();
    const modal = openModal(page);
    // "Profesión" lives in a collapsed accordion.
    await modal.getByText('Información adicional', { exact: true }).click();
    await modal.getByPlaceholder('Profesión', { exact: true }).fill(UPDATED_PROFESSION);
    await modal.getByRole('button', { name: 'Editar' }).click();

    await expectToast(page, 'Actualización', 'Usuario actualizado satisfactoriamente');
    await expectStatuses(log, [200]);
    // The snapshot has address "Calle Qa 1": the backend normalises the stored capitalisation.
    expectWrites(log, 'coordinator-edit');
    await closeModal(page);

    // The list shows no profession: reload and reopen the form to check the stored value.
    await page.reload();
    await waitForRows(page);
    await rowAction(coordinatorRow(page, COORDINATOR.firstName, COORDINATOR.lastName), 'edit').click();
    const reopened = openModal(page);
    await reopened.getByText('Información adicional', { exact: true }).click();
    await expect(reopened.getByPlaceholder('Profesión', { exact: true })).toHaveValue(UPDATED_PROFESSION);
    await closeModal(page);
  });

  test('delete', async ({ page }) => {
    const log = recordWrites(page);
    await rowAction(coordinatorRow(page, COORDINATOR.firstName, COORDINATOR.lastName), 'delete').click();
    await confirmDeleteDialog(page);

    await expectToast(page, 'Eliminación', 'Usuario coordinador eliminado');
    await expectStatuses(log, [200]);
    expectWrites(log, 'coordinator-delete');
    await expect(coordinatorRow(page, COORDINATOR.firstName, COORDINATOR.lastName)).toHaveCount(0);
  });

  test('delete blocked', async ({ page }) => {
    const log = recordWrites(page);
    const row = coordinatorRow(page, BLOCKED.firstName, BLOCKED.lastName);
    await rowAction(row, 'delete').click();
    await openModal(page).getByRole('button', { name: 'Confirmar', exact: true }).click();

    await expectToast(page, 'Error', /Error al eliminar\. El registro está relacionado con/);
    // Observed: the backend rejects the delete with 419.
    await expectStatuses(log, [419]);
    expectWrites(log, 'coordinator-delete-blocked');
    // The dialog stays open with the error message: dismiss it and check nothing was removed.
    await cancelDeleteDialog(page);
    await expect(row).toHaveCount(1);
  });
});
