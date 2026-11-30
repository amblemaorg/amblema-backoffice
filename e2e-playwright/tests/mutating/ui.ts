import { Locator, Page, expect } from '@playwright/test';
import { openModal } from '../table';

/**
 * Helpers for the widgets the mutating flows interact with (Nebular toasts, ng-select,
 * delete confirmation dialog).
 */

/**
 * Wait for a Nebular toast with the given title and message.
 * Some toasts are shown with a 2500 ms delay, hence the 10 s timeout.
 *
 * :param page: Page that shows the toast.
 * :param title: Toast title.
 * :param message: Toast message, literal or pattern.
 */
export async function expectToast(page: Page, title: string, message: string | RegExp): Promise<void> {
  const toast = page.locator('nb-toast').filter({ hasText: title }).filter({ hasText: message }).first();
  await expect(toast).toBeVisible({ timeout: 10_000 });
}

/**
 * Exact text pattern (ignoring surrounding whitespace) for a literal string.
 *
 * :param text: Literal text.
 */
function exactText(text: string): RegExp {
  return new RegExp(`^\\s*${text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*$`);
}

/**
 * Pick an option of the ng-select that follows a label.
 *
 * :param scope: Container of the label (form, modal...).
 * :param label: Label text (exact when a string).
 * :param option: Option text (exact when a string, and typed to filter the list).
 */
export async function pickNgSelect(scope: Locator, label: string | RegExp, option: string | RegExp): Promise<void> {
  const labelText = typeof label === 'string' ? exactText(label) : label;
  const select = scope
    .locator('label')
    .filter({ hasText: labelText })
    .first()
    .locator('xpath=following::ng-select[1]');
  await select.locator('.ng-select-container').click();
  if (typeof option === 'string') {
    await select.locator('input').first().fill(option);
  }
  // The dropdown panel may be appended to <body>, outside the scope.
  const optionText = typeof option === 'string' ? exactText(option) : option;
  await scope.page().locator('ng-dropdown-panel .ng-option').filter({ hasText: optionText }).first().click();
}

/**
 * Confirm the delete dialog with "Confirmar" and wait until every modal is closed.
 *
 * :param page: Page that shows the dialog.
 */
export async function confirmDeleteDialog(page: Page): Promise<void> {
  await openModal(page).getByRole('button', { name: 'Confirmar', exact: true }).click();
  // openModal() matches the last visible modal: none left means count 0.
  await expect(openModal(page)).toHaveCount(0);
}
