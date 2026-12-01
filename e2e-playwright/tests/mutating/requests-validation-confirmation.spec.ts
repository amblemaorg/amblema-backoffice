import { Locator, Page } from '@playwright/test';
import { expect, test } from '../fixtures';
import { closeModal, openModal, tableRows, waitForRows } from '../table';
import { reseedAndLogin } from './session';
import { expectToast } from './ui';
import { expectStatuses, expectWrites, recordWrites } from './writes';

/**
 * Information validation (step documents uploaded by coordinators and sponsors) and
 * AmbLeMa foundation confirmation: approve or reject the seeded pending requests on the
 * reseeded amblema_qa. Never the trash icon.
 *
 * Approvals may try to send email; the backend runs with the e2e override (SMTP
 * credentials blanked), so the endpoints still answer and persist the change.
 */
const VALIDATE_URL = '/pages/requests/requests-validate-information';
const CONFIRMATION_URL = '/pages/requests/amblema-confirmation-request';
const REJECT_COMMENT = 'Documento ilegible (QA)';
const VALIDATE_TOAST = ['Estatus actualizado', 'Se ha cambiado el estatus de la solicitud'] as const;
const CONFIRMATION_TITLE = 'Solicitud de confirmación';
const CONFIRMATION_APPROVE_MESSAGE =
  'Confirmar acción, al aprobar esta solicitud el proyecto estará disponible para ser inscrito en el año escolar';
const CONFIRMATION_REJECT_MESSAGE = 'Se ha rechazado la solicitud';

type Decision = 'approve' | 'reject';
/** Option values of the «Acciones para la solicitud» select. */
const DECISION_VALUE: Record<Decision, string> = { approve: '2', reject: '3' };
/** Status column label after each decision. */
const DECISION_STATUS: Record<Decision, string> = { approve: 'Aceptada', reject: 'Rechazada' };

test.describe.configure({ mode: 'serial' });

test.beforeAll(async ({ browser }) => {
  await reseedAndLogin(browser);
});

/**
 * Cell of a located row whose whole text is the given label.
 *
 * :param row: Located table row.
 * :param text: Exact cell text.
 */
function exactCell(row: Locator, text: string): Locator {
  return row.locator('td').filter({ hasText: new RegExp(`^\\s*${text}\\s*$`) });
}

/**
 * Row of a request located by text, asserted to be unique before acting on it.
 *
 * :param page: Page that shows the requests table.
 * :param text: Text of the row (requester or school).
 */
async function uniqueRow(page: Page, text: string): Promise<Locator> {
  const row = tableRows(page).filter({ hasText: text });
  await expect(row).toHaveCount(1);
  return row;
}

/**
 * Wait until the row of a request shows the status of the decision.
 *
 * :param page: Page that shows the requests table.
 * :param text: Text of the row.
 * :param decision: Decision taken.
 */
async function expectRowStatus(page: Page, text: string, decision: Decision): Promise<void> {
  await expect(exactCell(tableRows(page).filter({ hasText: text }), DECISION_STATUS[decision])).toHaveCount(1);
}

/**
 * Pick the decision in the «Acciones para la solicitud» select of a request view and go
 * through «Proceder».
 *
 * :param view: Modal or dialog that shows the request.
 * :param decision: Approve or reject.
 */
async function chooseDecision(view: Locator, decision: Decision): Promise<void> {
  await view
    .locator('label', { hasText: 'Acciones para la solicitud' })
    .locator('xpath=following-sibling::select')
    .selectOption(DECISION_VALUE[decision]);
  await view.getByRole('button', { name: 'Proceder', exact: true }).click();
}

/**
 * Collect the console errors and uncaught page errors raised from now on.
 *
 * :param page: Page to observe.
 * :return: Live list of error texts.
 */
function collectPageErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') {
      errors.push(message.text());
    }
  });
  page.on('pageerror', (error) => errors.push(error.message));
  return errors;
}

/**
 * Record the console errors raised during a flow as annotations instead of failing.
 *
 * :param errors: Errors collected during the flow.
 */
function annotatePageErrors(errors: string[]): void {
  for (const error of errors) {
    test.info().annotations.push({ type: 'known-console-error', description: error.slice(0, 500) });
  }
}

/**
 * Open a validation request (ngx-bootstrap modal) with the eye icon of its row, check it
 * is the expected one and take the decision through «Proceder».
 *
 * :param page: Page that shows the requests table.
 * :param requester: Requester name that identifies the row.
 * :param attachment: Name of the uploaded document shown in the modal (identifies the step).
 * :param decision: Approve or reject.
 * :param comment: Rejection comment typed in the «Comentario» textarea.
 */
async function decideValidation(
  page: Page,
  requester: string,
  attachment: string,
  decision: Decision,
  comment?: string
): Promise<void> {
  const row = await uniqueRow(page, requester);
  await expect(exactCell(row, 'Pendiente')).toHaveCount(1);
  await row.locator('a.ng2-smart-action:has(svg[data-icon="eye"])').click();
  const modal = openModal(page);
  await expect(modal).toContainText(requester);
  await expect(modal).toContainText(attachment);
  await chooseDecision(modal, decision);
  if (comment !== undefined) {
    await modal.getByPlaceholder('Comentario', { exact: true }).fill(comment);
  }
  await modal.getByRole('button', { name: 'Confirmar', exact: true }).click();
}

/**
 * Open a confirmation request (Nebular dialog) with the eye icon of its row, check it is
 * the expected school and take the decision through «Proceder» → «Confirmar».
 *
 * :param page: Page that shows the requests table.
 * :param school: School name that identifies the row.
 * :param decision: Approve or reject.
 */
async function decideConfirmation(page: Page, school: string, decision: Decision): Promise<void> {
  const row = await uniqueRow(page, school);
  await expect(exactCell(row, 'Pendiente')).toHaveCount(1);
  await row.locator('a.ng2-smart-action:has(svg[data-icon="eye"])').click();
  const dialog = openModal(page);
  await expect(dialog).toContainText(school);
  await chooseDecision(dialog, decision);
  await dialog.getByRole('button', { name: 'Confirmar', exact: true }).click();
}

test.describe('information validation', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(VALIDATE_URL);
    await waitForRows(page);
  });

  test('approve coordinator curriculum', async ({ page }) => {
    const log = recordWrites(page);
    await decideValidation(page, 'María Torres', 'coordinatorSendCurriculum.pdf', 'approve');

    await expectToast(page, ...VALIDATE_TOAST);
    await expectStatuses(log, [200]);
    expectWrites(log, 'validate-info-approve');
    await closeModal(page);
    await expectRowStatus(page, 'María Torres', 'approve');
  });

  test('reject sponsor agreement', async ({ page }) => {
    const log = recordWrites(page);
    await decideValidation(page, 'Fundación Horizonte', 'sponsorAgreementSchool.pdf', 'reject', REJECT_COMMENT);

    await expectToast(page, ...VALIDATE_TOAST);
    await expectStatuses(log, [200]);
    expectWrites(log, 'validate-info-reject');
    await closeModal(page);
    await expectRowStatus(page, 'Fundación Horizonte', 'reject');
  });
});

test.describe('AmbLeMa confirmation', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(CONFIRMATION_URL);
    await waitForRows(page);
  });

  test('approve U.E. Los Samanes', async ({ page }) => {
    const log = recordWrites(page);
    const errors = collectPageErrors(page);
    await decideConfirmation(page, 'U.E. Los Samanes', 'approve');

    await expectToast(page, CONFIRMATION_TITLE, CONFIRMATION_APPROVE_MESSAGE);
    await expectStatuses(log, [200]);
    expectWrites(log, 'amblema-confirmation-approve');
    await closeModal(page);
    await expectRowStatus(page, 'U.E. Los Samanes', 'approve');
    annotatePageErrors(errors);
  });

  test('reject U.E. Simón Rodríguez', async ({ page }) => {
    const log = recordWrites(page);
    const errors = collectPageErrors(page);
    await decideConfirmation(page, 'U.E. Simón Rodríguez', 'reject');

    await expectToast(page, CONFIRMATION_TITLE, CONFIRMATION_REJECT_MESSAGE);
    await expectStatuses(log, [200]);
    expectWrites(log, 'amblema-confirmation-reject');
    await closeModal(page);
    await expectRowStatus(page, 'U.E. Simón Rodríguez', 'reject');
    annotatePageErrors(errors);
  });
});
