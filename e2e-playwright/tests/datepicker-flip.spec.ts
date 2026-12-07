import { test, expect } from './fixtures';
import { openModal, waitForRows } from './table';

/**
 * Datepicker flip (ngx-bootstrap, `adaptivePosition: true`): when the birth-date input of the
 * coordinator register modal sits near the bottom of the viewport, the calendar opens above
 * it (container class `top`) instead of below. Read-only: the form is never submitted.
 */
test('datepicker opens above the input near the bottom', async ({ page, apiServerErrors }) => {
  await page.goto('/pages/coordinators-users');
  await waitForRows(page);
  await page.getByRole('button', { name: 'REGISTRAR' }).click();
  const modal = openModal(page);
  await expect(modal).toBeVisible();

  const input = modal.locator('input[bsDatepicker]').first();
  await input.scrollIntoViewIfNeeded();
  const box = await input.boundingBox();
  expect(box).not.toBeNull();
  expect(box!.y).toBeGreaterThan(650);

  await input.click();
  const picker = page.locator('bs-datepicker-container');
  await expect(picker).toBeVisible();
  await expect(picker).toHaveClass(/\btop\b/);
  const pickerBox = (await picker.boundingBox())!;
  const inputBox = (await input.boundingBox())!;
  expect(pickerBox.y + pickerBox.height).toBeLessThanOrEqual(inputBox.y);

  // Escape closes the calendar and the modal in one go: nothing is submitted.
  await page.keyboard.press('Escape');
  await expect(modal).toBeHidden();
  expect(apiServerErrors).toEqual([]);
});
