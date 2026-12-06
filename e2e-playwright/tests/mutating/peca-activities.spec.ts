import { Page } from '@playwright/test';
import { expect, test } from '../fixtures';
import { reseedAndLogin } from './session';
import { expectToast } from './ui';
import { expectStatuses, expectWrites, recordWrites } from './writes';

/**
 * PECA lapse activities: the math olympics date (lapse 1), on the reseeded amblema_qa.
 *
 * The form sends multipart/form-data (description, webDescription, date; file only when
 * one is attached). The seed leaves the date empty, so the calendar opens on 1970.
 */
const OLYMPICS_DATE = { year: 2027, month: /^may/i, day: '20' };

test.describe.configure({ mode: 'serial' });

test.describe('peca activities', () => {
  test.beforeAll(async ({ browser }) => {
    await reseedAndLogin(browser);
  });

  /**
   * Pick the olympics date in the ngx-bootstrap calendar (the input is readonly): year
   * view, forward until the year is listed, then month and day.
   *
   * :param page: Page showing the math olympics form.
   */
  async function pickOlympicsDate(page: Page): Promise<void> {
    await page.getByPlaceholder('Fecha de las olimpíadas', { exact: true }).click();
    const picker = page.locator('bs-datepicker-container').filter({ visible: true }).last();
    await picker.locator('bs-datepicker-navigation-view button.current').last().click();
    const year = picker.locator('bs-years-calendar-view td span', { hasText: String(OLYMPICS_DATE.year) });
    for (let i = 0; i < 10 && (await year.count()) === 0; i++) {
      await picker.locator('bs-datepicker-navigation-view button.next').click();
    }
    await year.first().click();
    await picker.locator('bs-month-calendar-view td span').filter({ hasText: OLYMPICS_DATE.month }).first().click();
    await picker
      // td.week is the week-number column, which can repeat the day number.
      .locator('bs-days-calendar-view td:not(.week) span:not(.is-other-month)')
      .getByText(OLYMPICS_DATE.day, { exact: true })
      .first()
      .click();
  }

  test('math olympics: save the date', async ({ page }) => {
    // Since ngx-bootstrap 8 the datepicker sends the picked day at local midnight
    // (04:00 UTC in Caracas); up to 7 it kept the current time of day (accepted by Fidel,
    // 2026-12-06). The clock is pinned to noon in Caracas on the real date, as in the
    // coordinator spec, so the run does not depend on the time it starts.
    const noon = new Date();
    noon.setUTCHours(16, 0, 0, 0);
    await page.clock.setFixedTime(noon);
    await page.goto('/pages/content/peca-setting/lapse/matholympic/1');
    await expect(page.getByPlaceholder('Fecha de las olimpíadas', { exact: true })).toBeVisible();
    const log = recordWrites(page);

    await pickOlympicsDate(page);
    await expect(page.getByPlaceholder('Fecha de las olimpíadas', { exact: true })).toHaveValue(/^20 may\.? 2027$/i);
    await page.getByRole('button', { name: /Guardar/ }).click();

    await expectToast(page, 'Actualización', 'Olimpíadas matemáticas actualizado');
    await expectStatuses(log, [200]);
    expectWrites(log, 'math-olympics-date');

    // The saved date survives a reload.
    await page.reload();
    await expect(page.getByPlaceholder('Fecha de las olimpíadas', { exact: true })).toHaveValue(/^20 may\.? 2027$/i);
  });
});
