import { Locator, Page, expect } from '@playwright/test';

/**
 * Helpers for the angular2-smart-table lists and their Bootstrap modals.
 *
 * Selectors are kept here on purpose: if the table library (angular2-smart-table, formerly
 * ng2-smart-table) or the modals change, only this file has to change, not the specs.
 */
export type RowAction = 'view' | 'edit' | 'delete' | 'modules' | 'save';

const ACTION_SELECTOR: Record<RowAction, string> = {
  view: 'a.angular2-smart-action:has(svg[data-icon="eye"])',
  edit: 'a.angular2-smart-action:has(i.nb-edit)',
  delete: 'a.angular2-smart-action:has(i.nb-trash)',
  modules: 'a.angular2-smart-action:has(svg[data-icon="book-open"])',
  // Shown instead of "edit" while a row is edited inline.
  save: 'a.angular2-smart-action:has(i.nb-checkmark)',
};

/** Rows of the first smart table on the page. */
export function tableRows(page: Page): Locator {
  return page.locator('angular2-smart-table tbody tr');
}

/** Wait until the list has rendered its seeded rows. */
export async function waitForRows(page: Page): Promise<number> {
  await expect(tableRows(page).first().locator('a.angular2-smart-action').first()).toBeVisible();
  return tableRows(page).count();
}

/**
 * Action icon of a located row (e.g. a row filtered by its text).
 *
 * :param row: Located table row.
 * :param action: Row action.
 * :return: The first icon of that action in the row.
 */
export function rowAction(row: Locator, action: RowAction): Locator {
  return row.locator(ACTION_SELECTOR[action]).first();
}

/**
 * Rows that offer an action, e.g. the row being edited inline (the only one with "save").
 *
 * :param page: Page that shows the table.
 * :param action: Row action.
 */
export function rowsWithAction(page: Page, action: RowAction): Locator {
  return tableRows(page).filter({ has: page.locator(ACTION_SELECTOR[action]) });
}

/**
 * 0-based index of the column whose header is exactly the given text (ignoring
 * surrounding whitespace); -1 if there is none.
 *
 * :param page: Page that shows the table.
 * :param header: Header text.
 */
export async function columnIndex(page: Page, header: string): Promise<number> {
  const headers = await page.locator('angular2-smart-table thead th').allInnerTexts();
  return headers.findIndex((text) => text.trim() === header);
}

/** Click an action icon on the given row (0-based). */
export async function clickRowAction(page: Page, action: RowAction, row = 0): Promise<void> {
  await rowAction(tableRows(page).nth(row), action).click();
}

/** Whether the row offers the action (depends on the screen and permissions). */
export async function hasRowAction(page: Page, action: RowAction, row = 0): Promise<boolean> {
  return (await tableRows(page).nth(row).locator(ACTION_SELECTOR[action]).count()) > 0;
}

/**
 * Every modal kind used by the backoffice: jQuery Bootstrap (`.modal`), ngx-bootstrap
 * (`modal-container`) and Nebular dialogs (`nb-dialog-container`).
 */
const MODAL_SELECTOR = '[role="dialog"] .modal-content, nb-dialog-container nb-card';

/** The modal currently open. */
export function openModal(page: Page): Locator {
  return page.locator(MODAL_SELECTOR).filter({ visible: true }).last();
}

/** Visible modals; zero once everything is closed. */
function visibleModals(page: Page): Locator {
  return page.locator(MODAL_SELECTOR).filter({ visible: true });
}

/**
 * Close the open modal without submitting anything: the "×" button or "Cerrar".
 * Never use "Proceder"/"Confirmar": approving a request creates users and sends email.
 */
export async function closeModal(page: Page): Promise<void> {
  const modal = openModal(page);
  const close = modal
    .locator('button.close, button[aria-label="Close"]')
    // Some "Cerrar" buttons carry aria-label="Close", so match the text too.
    .or(modal.locator('button', { hasText: /^\s*cerrar\s*$/i }))
    .filter({ visible: true })
    .first();
  await close.click();
  await expect(visibleModals(page)).toHaveCount(0);
}

/**
 * Dismiss the delete confirmation dialog with "Cancelar". Never confirms.
 */
export async function cancelDeleteDialog(page: Page): Promise<void> {
  await openModal(page).getByRole('button', { name: 'Cancelar', exact: true }).click();
  await expect(visibleModals(page)).toHaveCount(0);
}
