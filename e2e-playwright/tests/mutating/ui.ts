import { Locator, Page, expect, test } from '@playwright/test';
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
export function exactText(text: string): RegExp {
  return new RegExp(`^\\s*${text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*$`);
}

/**
 * Pick an option of the ng-select of a label: the first ng-select inside the nearest
 * ancestor of the label that contains one (labels in the backoffice are not linked to
 * their ng-select with `for`/`id`).
 *
 * :param scope: Container of the label (form, modal...).
 * :param label: Label text (exact when a string).
 * :param option: Option text (exact when a string; typed to filter the list when the
 *   ng-select is searchable). When omitted, the first option of the list is picked (for
 *   lists whose content does not matter to the flow, e.g. state and municipality).
 */
export async function pickNgSelect(scope: Locator, label: string | RegExp, option?: string | RegExp): Promise<void> {
  const labelText = typeof label === 'string' ? exactText(label) : label;
  const select = scope
    .locator('label')
    .filter({ hasText: labelText })
    .first()
    .locator('xpath=ancestor::*[.//ng-select][1]//ng-select')
    .first();
  await select.locator('.ng-select-container').click();
  // The dropdown panel may be appended to <body>, outside the scope.
  const options = scope.page().locator('ng-dropdown-panel .ng-option');
  if (option === undefined) {
    await options.first().click();
    return;
  }
  const input = select.locator('input').first();
  // Non-searchable ng-selects render a readonly input.
  if (typeof option === 'string' && (await input.getAttribute('readonly')) === null) {
    await input.fill(option);
  }
  const optionText = typeof option === 'string' ? exactText(option) : option;
  await options.filter({ hasText: optionText }).first().click();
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

/**
 * Collect the console errors and uncaught page errors raised from now on.
 *
 * :param page: Page to observe.
 * :return: Live list of error texts.
 */
export function collectPageErrors(page: Page): string[] {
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
 * Fail on any collected page error, except those matching a documented known bug, which
 * are recorded as `known-console-error` annotations instead.
 *
 * :param errors: Errors returned by `collectPageErrors`.
 * :param knownBug: Pattern of the only tolerated error (see README, "Bugs conocidos").
 */
export function expectNoPageErrors(errors: string[], knownBug?: RegExp): void {
  const known = knownBug ? errors.filter((error) => knownBug.test(error)) : [];
  for (const error of known) {
    test.info().annotations.push({ type: 'known-console-error', description: error.slice(0, 500) });
  }
  expect(errors.filter((error) => !known.includes(error)), 'unexpected page errors').toEqual([]);
}
