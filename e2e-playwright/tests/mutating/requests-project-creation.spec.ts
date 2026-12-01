import { Locator, Page } from '@playwright/test';
import { expect, test } from '../fixtures';
import { closeModal, openModal, tableRows, waitForRows } from '../table';
import { reseedAndLogin } from './session';
import { expectToast } from './ui';
import { expectStatuses, expectWrites, recordWrites } from './writes';

/**
 * Project requests (public contact forms) and user creation requests (find requests made
 * from a project): approve or reject each seeded pending request on the reseeded
 * amblema_qa. Never the trash icon.
 *
 * Approvals create users and send email. The backend runs with the e2e override (SMTP
 * credentials blanked), so `send_email` fails and logs the error while the endpoint still
 * answers and persists the change.
 */
const PROJECT_REQUESTS_URL = '/pages/requests/project-requests';
const CREATION_REQUESTS_URL = '/pages/requests/creation-requests';
/** Email of the school created when «U.E. Contacto Escuela» is approved (seed email). */
const CONTACT_SCHOOL_EMAIL = 'qa-contacto-escuela@example.invalid';
const STATUS_TOAST = ['Solicitud', 'Se ha cambiado de estatus la solicitud'] as const;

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
 * A seeded pending request: how to find its row and how to recognise it in the modal.
 * The creation requests table shows the requester (the user who asked for the creation),
 * not the requested entity, so those rows are located by requester and type.
 */
type RequestTarget = {
  /** Text of the row: requested name (project requests) or requester (creation requests). */
  rowText: string;
  /** Exact «Tipo de solicitante» label, when the row text alone is ambiguous. */
  type?: string;
  /**
   * Text that identifies the requested entity in the request modal: its seed email, or
   * the plantel code for creation school requests (that modal shows no school email).
   */
  modalText: string;
};

const PROJECT_SCHOOL: RequestTarget = {
  rowText: 'U.E. Contacto Escuela',
  modalText: CONTACT_SCHOOL_EMAIL,
};
const PROJECT_SPONSOR: RequestTarget = {
  rowText: 'Comercial Contacto C.A.',
  modalText: 'qa-contacto-padrino@example.invalid',
};
const PROJECT_COORDINATOR: RequestTarget = {
  rowText: 'Rosa Contacto',
  modalText: 'qa-contacto-coordinador@example.invalid',
};
/** «U.E. Buscada por Coordinador», requested by the coordinator Jesús Mora. */
const CREATION_SCHOOL: RequestTarget = {
  rowText: 'Jesús Mora',
  type: 'Escuela',
  modalText: 'QAF01',
};
/** «Padrino Buscado C.A.», requested by the coordinator Jesús Mora. */
const CREATION_SPONSOR: RequestTarget = {
  rowText: 'Jesús Mora',
  type: 'Padrino',
  modalText: 'qa-busca-padrino@example.invalid',
};
/** «Coordinador Buscado», requested by the school E.B. Rafael Urdaneta. */
const CREATION_COORDINATOR: RequestTarget = {
  rowText: 'E.B. Rafael Urdaneta',
  type: 'Coordinador',
  modalText: 'qa-busca-coordinador@example.invalid',
};

/**
 * Pattern matching the whole text of an element (ignoring surrounding whitespace). Only
 * used with labels that contain no regex metacharacters.
 *
 * :param text: Literal text.
 */
function exactText(text: string): RegExp {
  return new RegExp(`^\\s*${text}\\s*$`);
}

/**
 * Cell of a located row whose whole text is the given label.
 *
 * :param row: Located table row.
 * :param text: Exact cell text (status, type...).
 */
function exactCell(row: Locator, text: string): Locator {
  return row.locator('td').filter({ hasText: exactText(text) });
}

/**
 * Row of a request, located by its text and, if given, its exact type.
 *
 * :param page: Page that shows the requests table.
 * :param target: Request to locate.
 */
function requestRow(page: Page, target: RequestTarget): Locator {
  const rows = tableRows(page).filter({ hasText: target.rowText });
  return target.type ? rows.filter({ has: page.locator('td').filter({ hasText: exactText(target.type) }) }) : rows;
}

/**
 * Open the request of a row with the eye icon, check that the modal shows the expected
 * request, choose the decision and confirm it («Proceder» → «Confirmar»).
 *
 * :param page: Page that shows the requests table.
 * :param target: Request to decide.
 * :param decision: Approve or reject.
 */
async function decideRequest(page: Page, target: RequestTarget, decision: Decision): Promise<void> {
  const row = requestRow(page, target);
  await expect(exactCell(row, 'Pendiente')).toHaveCount(1);
  await row.locator('a.ng2-smart-action:has(svg[data-icon="eye"])').first().click();
  const modal = openModal(page);
  await expect(modal).toContainText(target.modalText);
  await modal
    .locator('label', { hasText: 'Acciones para la solicitud' })
    .locator('xpath=following-sibling::select')
    .selectOption(DECISION_VALUE[decision]);
  await modal.getByRole('button', { name: 'Proceder', exact: true }).click();
  await modal.getByRole('button', { name: 'Confirmar', exact: true }).click();
}

/**
 * Wait until the row of a request shows the status of the decision.
 *
 * :param page: Page that shows the requests table.
 * :param target: Request decided.
 * :param decision: Decision taken.
 */
async function expectRowStatus(page: Page, target: RequestTarget, decision: Decision): Promise<void> {
  await expect(exactCell(requestRow(page, target), DECISION_STATUS[decision])).toHaveCount(1);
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
 * Known bug: the creation-request coordinator approval dispatches
 * `SetCoordinatorUser(resq.body)`, which is undefined, and the state handler logs
 * "TypeError: Cannot read properties of undefined (reading 'cardType')". Record any such
 * error as an annotation instead of failing the test.
 *
 * :param errors: Errors collected during the approval.
 */
function annotatePageErrors(errors: string[]): void {
  for (const error of errors) {
    test.info().annotations.push({ type: 'known-console-error', description: error.slice(0, 500) });
  }
}

test.describe('project requests', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(PROJECT_REQUESTS_URL);
    await waitForRows(page);
  });

  test('approve school', async ({ page }) => {
    const log = recordWrites(page);
    await decideRequest(page, PROJECT_SCHOOL, 'approve');

    await expectToast(page, ...STATUS_TOAST);
    await expectStatuses(log, [200]);
    expectWrites(log, 'project-request-approve-school');
    await closeModal(page);
    await expectRowStatus(page, PROJECT_SCHOOL, 'approve');

    await page.goto('/pages/schools-users');
    await waitForRows(page);
    await expect(tableRows(page).filter({ hasText: CONTACT_SCHOOL_EMAIL })).toHaveCount(1);
  });

  test('reject sponsor', async ({ page }) => {
    const log = recordWrites(page);
    await decideRequest(page, PROJECT_SPONSOR, 'reject');

    await expectToast(page, ...STATUS_TOAST);
    await expectStatuses(log, [200]);
    expectWrites(log, 'project-request-reject-sponsor');
    await closeModal(page);
    await expectRowStatus(page, PROJECT_SPONSOR, 'reject');
  });

  test('approve coordinator', async ({ page }) => {
    const log = recordWrites(page);
    const errors = collectPageErrors(page);
    await decideRequest(page, PROJECT_COORDINATOR, 'approve');

    await expectToast(page, ...STATUS_TOAST);
    await expectStatuses(log, [200]);
    expectWrites(log, 'project-request-approve-coordinator');
    await closeModal(page);
    // Known display bug: the store replaces the row with `response.record`, which has no
    // `name` or `type` for coordinators, so the updated row shows «Aceptada» with an empty
    // «Solicitante» (and type «Padrino») until reload. Assert the persisted state instead.
    await page.reload();
    await waitForRows(page);
    await expectRowStatus(page, PROJECT_COORDINATOR, 'approve');
    annotatePageErrors(errors);
  });
});

test.describe('creation requests', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(CREATION_REQUESTS_URL);
    await waitForRows(page);
  });

  test('approve school', async ({ page }) => {
    const log = recordWrites(page);
    await decideRequest(page, CREATION_SCHOOL, 'approve');

    await expectToast(page, ...STATUS_TOAST);
    await expectStatuses(log, [200]);
    expectWrites(log, 'creation-request-approve-school');
    await closeModal(page);
    await expectRowStatus(page, CREATION_SCHOOL, 'approve');
  });

  test('reject sponsor', async ({ page }) => {
    // Rejections show no toast on this screen: only the row status is asserted.
    const log = recordWrites(page);
    await decideRequest(page, CREATION_SPONSOR, 'reject');

    await expectStatuses(log, [200]);
    expectWrites(log, 'creation-request-reject-sponsor');
    await closeModal(page);
    // Known display bug: the component only updates the store row when approving, and its
    // list refresh (GetUserCreationRequests) is dispatched before the PUT answers, so the
    // row keeps «Pendiente» until reload. Assert the persisted state instead.
    await page.reload();
    await waitForRows(page);
    await expectRowStatus(page, CREATION_SPONSOR, 'reject');
  });

  test('approve coordinator', async ({ page }) => {
    const log = recordWrites(page);
    const errors = collectPageErrors(page);
    await decideRequest(page, CREATION_COORDINATOR, 'approve');

    await expectToast(page, ...STATUS_TOAST);
    await expectStatuses(log, [200]);
    expectWrites(log, 'creation-request-approve-coordinator');
    await closeModal(page);
    await expectRowStatus(page, CREATION_COORDINATOR, 'approve');
    annotatePageErrors(errors);
  });
});
