import { Locator, Page } from '@playwright/test';
import { expect, test } from '../fixtures';
import { closeModal, openModal, rowAction, tableRows, waitForRows } from '../table';
import { reseedAndLogin } from './session';
import { confirmDeleteDialog, expectToast, pickNgSelect } from './ui';
import { expectStatuses, expectWrites, recordWrites } from './writes';

/**
 * School users: create one school, create another with an existing plantel code, then
 * edit and delete the first school, chained on the reseeded amblema_qa. «U.E. Andrés
 * Bello» (QA004) only lends its code: it is never edited or deleted (the PECA flows rely
 * on it).
 *
 * Coordinates: Google Maps is aborted in the fixtures, so the geo-map never geocodes. The
 * create form takes `coordinate` from `navigator.geolocation`, which the fixed position
 * below provides (the value is masked in the references anyway).
 */
const SCHOOL = {
  name: 'U.E. E2E Prueba',
  code: 'QAE01',
  // Not .invalid as the brief said: the form pattern accepts a TLD of at most 6 letters.
  email: 'qa-e2e-escuela@example.test',
  // The create form requires exactly 8 characters.
  password: 'QaE2e26!',
  phone: '02120000003',
  addressCity: 'Maracay',
  addressZoneType: 'Sector',
  addressZone: 'Centro',
  address: 'Calle QA 3',
  principalFirstName: 'Rosa',
  principalLastName: 'Directora',
  principalEmail: 'qa-e2e-director@example.test',
  principalPhone: '04140000003',
  nStudents: '120',
};
/** Plantel code of the seeded «U.E. Andrés Bello». */
const TAKEN_CODE = 'QA004';
/**
 * Email of the duplicate-code attempt. It differs from SCHOOL.email so the plantel code is
 * the only field that repeats an existing school.
 */
const DUPLICATE_EMAIL = 'qa-e2e-escuela-dup@example.test';
const UPDATED_STUDENTS = '150';

test.describe.configure({ mode: 'serial' });

test.describe('school users', () => {
  test.use({ geolocation: { latitude: 10.4806, longitude: -66.9036 }, permissions: ['geolocation'] });

  test.beforeAll(async ({ browser }) => {
    await reseedAndLogin(browser);
  });

  test.beforeEach(async ({ page }) => {
    await page.goto('/pages/schools-users');
    await waitForRows(page);
  });

  /**
   * Row of a school, located by its (unique) email.
   *
   * :param page: Page that shows the schools table.
   * :param email: School email.
   */
  function schoolRow(page: Page, email: string = SCHOOL.email): Locator {
    return tableRows(page).filter({ hasText: email });
  }


  /**
   * Open the "Información adicional" accordion and fill the number of students.
   *
   * :param modal: Open school form.
   * :param students: Number of students.
   */
  async function fillStudents(modal: Locator, students: string): Promise<void> {
    await modal.getByText('Información adicional', { exact: true }).click();
    await modal.getByPlaceholder('Cantidad de estudiantes', { exact: true }).fill(students);
  }

  /**
   * Open the create form and fill every field of SCHOOL, with the given code and email.
   *
   * :param page: Page that shows the schools table.
   * :param code: Plantel code.
   * :param email: School email.
   * :return: The open form.
   */
  async function fillCreateForm(page: Page, code: string, email: string): Promise<Locator> {
    await page.getByRole('button', { name: 'Registrar', exact: true }).click();
    const modal = openModal(page);
    await modal.getByPlaceholder('Nombre', { exact: true }).fill(SCHOOL.name);
    await modal.getByPlaceholder('Código del plantel', { exact: true }).fill(code);
    await modal.getByPlaceholder('Correo', { exact: true }).fill(email);
    await modal.getByPlaceholder('Contraseña', { exact: true }).fill(SCHOOL.password);
    await modal.getByPlaceholder('Télefono', { exact: true }).fill(SCHOOL.phone);
    // First real option of each select; the municipality list loads after the state.
    await pickNgSelect(modal, 'Estado');
    await pickNgSelect(modal, 'Municipio');
    await modal.getByPlaceholder('Calles / carreras', { exact: true }).fill(SCHOOL.address);
    await modal.getByPlaceholder('Ciudad', { exact: true }).fill(SCHOOL.addressCity);
    await modal
      .locator('label', { hasText: 'Tipo de zona' })
      .locator('xpath=following-sibling::select')
      .selectOption({ label: SCHOOL.addressZoneType });
    await modal.getByPlaceholder('Dirección de la zona', { exact: true }).fill(SCHOOL.addressZone);
    await modal.getByPlaceholder('Nombre del Director', { exact: true }).fill(SCHOOL.principalFirstName);
    await modal.getByPlaceholder('Apellido del Director', { exact: true }).fill(SCHOOL.principalLastName);
    await modal.getByPlaceholder('Correo del Director', { exact: true }).fill(SCHOOL.principalEmail);
    await modal.getByPlaceholder('Teléfono del Director', { exact: true }).fill(SCHOOL.principalPhone);
    await fillStudents(modal, SCHOOL.nStudents);
    return modal;
  }

  test('create', async ({ page }) => {
    const log = recordWrites(page);
    const modal = await fillCreateForm(page, SCHOOL.code, SCHOOL.email);
    await modal.getByRole('button', { name: 'Guardar', exact: true }).click();

    await expectToast(page, 'Registro', 'Usuario escuela registrado');
    await expectStatuses(log, [201]);
    expectWrites(log, 'school-create');
    // The submit button may stay on "Guardando...": close the modal without waiting for it.
    await closeModal(page);
    await expect(schoolRow(page)).toHaveCount(1);
  });

  test('create duplicate code', async ({ page }) => {
    // The brief expected a 4xx and the toast 'El código del plantel esta en uso'. The
    // backend no longer enforces a unique plantel code (amblema---backend 3ccf3ed dropped
    // `unique_c` from SchoolUser.code), so the duplicate is accepted with 201 and the
    // frontend error branch is unreachable. This records the observed behaviour; see the
    // Task 5 report.
    const log = recordWrites(page);
    const modal = await fillCreateForm(page, TAKEN_CODE, DUPLICATE_EMAIL);
    await modal.getByRole('button', { name: 'Guardar', exact: true }).click();

    await expectToast(page, 'Registro', 'Usuario escuela registrado');
    await expectStatuses(log, [201]);
    expectWrites(log, 'school-create-duplicate');
    await closeModal(page);

    // Clean up so only the school under test remains (after the reference comparison).
    const duplicate = schoolRow(page, DUPLICATE_EMAIL);
    await rowAction(duplicate, 'delete').click();
    await confirmDeleteDialog(page);
    await expect(duplicate).toHaveCount(0);
  });

  test('edit', async ({ page }) => {
    const log = recordWrites(page);
    await rowAction(schoolRow(page), 'edit').click();
    const modal = openModal(page);
    // The form is patched asynchronously once the school is loaded.
    await expect(modal.getByPlaceholder('Código del plantel', { exact: true })).toHaveValue(SCHOOL.code);
    await fillStudents(modal, UPDATED_STUDENTS);
    await modal.getByRole('button', { name: 'Editar' }).click();

    await expectToast(page, 'Actualización', 'Usuario actualizado satisfactoriamente');
    await expectStatuses(log, [200]);
    expectWrites(log, 'school-edit');
    await closeModal(page);

    // The list shows no number of students: reload and reopen the form to check the stored value.
    await page.reload();
    await waitForRows(page);
    await rowAction(schoolRow(page), 'edit').click();
    const reopened = openModal(page);
    await expect(reopened.getByPlaceholder('Código del plantel', { exact: true })).toHaveValue(SCHOOL.code);
    await reopened.getByText('Información adicional', { exact: true }).click();
    await expect(reopened.getByPlaceholder('Cantidad de estudiantes', { exact: true })).toHaveValue(UPDATED_STUDENTS);
    await closeModal(page);
  });

  test('delete', async ({ page }) => {
    const log = recordWrites(page);
    await rowAction(schoolRow(page), 'delete').click();
    await confirmDeleteDialog(page);

    await expectToast(page, 'Eliminación', 'Usuario escuela eliminado');
    await expectStatuses(log, [200]);
    expectWrites(log, 'school-delete');
    await expect(schoolRow(page)).toHaveCount(0);
  });
});
