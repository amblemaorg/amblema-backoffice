import { Page } from '@playwright/test';
import { test, expect } from './fixtures';
import { SEED_MAP } from './data';
import { LatLngLiteral, readMapsCalls } from './maps-stub';
import { closeModal, openModal, rowAction, tableRows, waitForRows } from './table';

/**
 * The map screens initialise Google Maps with the seeded coordinates. Google Maps is the
 * local stub (tests/maps-stub.ts): these tests check what the frontend asks the API for
 * (map centre and marker position), which survived the @agm/core →
 * @angular/google-maps replacement. Read-only: modals are closed without saving.
 */

/**
 * Open a row action of the list row that has a cell with exactly the given text.
 *
 * :param page: Page that shows the list.
 * :param text: Text of one of the row's cells (e.g. the school name).
 * :param action: Row action to click.
 */
async function openRow(page: Page, text: string, action: 'view' | 'edit'): Promise<void> {
  await waitForRows(page);
  const row = tableRows(page).filter({ has: page.getByRole('cell', { name: text, exact: true }) });
  await rowAction(row.first(), action).click();
  await expect(openModal(page)).toBeVisible();
}

/**
 * Wait until the stub has a map centred on the position and a marker on it.
 *
 * :param page: Page that loaded the Maps stub.
 * :param position: Expected centre and marker position.
 */
async function expectMapAt(page: Page, position: LatLngLiteral): Promise<void> {
  await expect
    .poll(async () => (await readMapsCalls(page)).maps.map((map) => map.center))
    .toContainEqual(position);
  const calls = await readMapsCalls(page);
  expect(calls.markers).toContainEqual(position);
}

test('school edit form shows the school on the map', async ({ page, apiServerErrors }) => {
  await page.goto('/pages/schools-users');
  await openRow(page, SEED_MAP.school.name, 'edit');
  await expectMapAt(page, SEED_MAP.school.position);
  await closeModal(page);
  expect(apiServerErrors).toEqual([]);
});

test('project request of a school shows its location', async ({ page, apiServerErrors }) => {
  await page.goto('/pages/requests/project-requests');
  await openRow(page, SEED_MAP.requests.projectSchool, 'view');
  await expectMapAt(page, SEED_MAP.requests.position);
  await closeModal(page);
  expect(apiServerErrors).toEqual([]);
});

test('creation request of a school shows its location', async ({ page, apiServerErrors }) => {
  await page.goto('/pages/requests/creation-requests');
  await openRow(page, SEED_MAP.requests.creationSchool, 'view');
  await expectMapAt(page, SEED_MAP.requests.position);
  await closeModal(page);
  expect(apiServerErrors).toEqual([]);
});

test('loads the Maps script once', async ({ page, apiServerErrors }) => {
  // Two school forms opened one after the other: the second one moves the map to its school
  // and the Maps script is still injected only once.
  await page.goto('/pages/schools-users');
  await openRow(page, SEED_MAP.school.name, 'edit');
  await expectMapAt(page, SEED_MAP.school.position);
  await closeModal(page);
  await openRow(page, SEED_MAP.secondSchool.name, 'edit');
  await expectMapAt(page, SEED_MAP.secondSchool.position);
  await expect(page.locator('script[src*="maps/api/js"]')).toHaveCount(1);
  await closeModal(page);
  expect(apiServerErrors).toEqual([]);
});
