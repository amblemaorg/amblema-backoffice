import { Page } from '@playwright/test';
import { test, expect, expectElementScreenshot } from './fixtures';
import { DownloadedFile, downloadOf, maskVolatile, pdfToText, popupPdfOf, spreadsheetToSnapshot } from './exports';

/**
 * Report exports (PDF with pdfmake/jsPDF, XLSX with xlsx/xlsx-js-style), compared as
 * normalized JSON: the text of the PDF and the cells of the XLSX. They protect the
 * replacement of chart.js/ng2-charts and any upgrade of the export libraries.
 * Read-only: generating a report only reads from the backend.
 */

/**
 * Snapshot of a downloaded export: file name and normalized contents, with the date of
 * the day masked. Fails if the contents do not mention the expected seeded text, so an
 * empty export can never become the reference.
 *
 * :param file: Downloaded file.
 * :param seeded: Text that must appear in the export (e.g. a seeded name).
 * :param snapshot: Snapshot name, without extension.
 */
async function expectExport(file: DownloadedFile, seeded: string, snapshot: string): Promise<void> {
  const contents = file.name.toLowerCase().endsWith('.pdf')
    ? await pdfToText(file.buffer)
    : await spreadsheetToSnapshot(file.buffer);
  // Names carry the generation time right after the date, "dd-MM-yyyy-HH-mm" or
  // "dd-MM-yyyy_HH-mm": mask the time first, so "yyyy-HH-mm" is never read as a date.
  const name = maskVolatile(file.name.replace(/(\d{1,2}-\d{1,2}-\d{4})([-_])\d{1,2}-\d{1,2}(?=\.\w+$)/, '$1$2<HORA>'));
  // The seeded text must be in the contents: the file name often repeats the school.
  expect(JSON.stringify(contents), 'export without seeded data').toContain(seeded);
  const json = maskVolatile(JSON.stringify({ name, contents }, null, 2));
  expect(json).toMatchSnapshot(`${snapshot}.json`);
}

/**
 * Click a button by its visible text and return the file it downloads.
 *
 * :param page: Report page.
 * :param name: Button text (exact start, e.g. "Generar reporte PDF").
 */
async function downloadFromButton(page: Page, name: string | RegExp): Promise<DownloadedFile> {
  const button = page.getByRole('button', { name });
  await expect(button).toBeEnabled();
  return downloadOf(page, () => button.click());
}

/**
 * User reports with one PDF and one Excel button and only a status filter. `seeded` is a
 * single word: PDF tables wrap long names over several lines.
 */
const USER_REPORTS: { name: string; path: string; seeded: string }[] = [
  { name: 'sponsor', path: '/pages/report/sponsor-report', seeded: 'Alimentos' },
  { name: 'coordinator', path: '/pages/report/coordinator-report', seeded: 'Carla' },
  { name: 'school', path: '/pages/report/school-report', seeded: 'Samanes' },
  { name: 'teacher', path: '/pages/report/teacher-report', seeded: 'Docente1' },
];

for (const report of USER_REPORTS) {
  test.describe(`${report.name} report`, () => {
    test.beforeEach(async ({ page }) => {
      await page.goto(report.path);
      await page.waitForLoadState('networkidle');
    });

    test('pdf', async ({ page, apiServerErrors }) => {
      const file = await downloadFromButton(page, /^\s*Generar reporte PDF/);
      await expectExport(file, report.seeded, `${report.name}-report-pdf`);
      expect(apiServerErrors).toEqual([]);
    });

    test('excel', async ({ page, apiServerErrors }) => {
      const file = await downloadFromButton(page, /^\s*Generar reporte Excel/);
      await expectExport(file, report.seeded, `${report.name}-report-xlsx`);
      expect(apiServerErrors).toEqual([]);
    });
  });
}

/**
 * Open an ng-multiselect-dropdown and pick "Seleccionar todos". Selectors of the widget
 * live only here: the dropdown is upgraded (or replaced) during the Angular upgrade.
 *
 * :param page: Report page.
 * :param index: 0-based index of the dropdown on the page.
 */
async function selectAllInMultiselect(page: Page, index: number): Promise<void> {
  const dropdown = page.locator('ng-multiselect-dropdown').nth(index);
  await dropdown.locator('.dropdown-btn').click();
  await dropdown.locator('.multiselect-item-checkbox', { hasText: 'Seleccionar todos' }).click();
  await dropdown.locator('.dropdown-btn').click();
}

test.describe('peca report', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/pages/report/peca-report');
    await page.waitForLoadState('networkidle');
    await page.locator('select').first().selectOption({ index: 1 });
    await selectAllInMultiselect(page, 0);
    await page.locator('nb-radio', { hasText: 'Escuela' }).click();
    await selectAllInMultiselect(page, 1);
    await page.getByRole('button', { name: 'Generar reporte', exact: true }).click();
    await expect(page.getByRole('button', { name: /Generar reporte Excel/ })).toBeVisible();
  });

  // Known gap: the seed has no custom PECA activities, so the export only holds the school
  // columns and the lapse rows (no activity percentages). Deferred to plan 2.
  test('excel', async ({ page, apiServerErrors }) => {
    const file = await downloadFromButton(page, /Generar reporte Excel/);
    await expectExport(file, 'Samanes', 'peca-report-xlsx');
    expect(apiServerErrors).toEqual([]);
  });

  test('pdf', async ({ page, apiServerErrors }) => {
    const buffer = await popupPdfOf(page, () => page.getByRole('button', { name: /Generar reporte PDF/ }).click());
    await expectExport({ name: 'peca-report.pdf', buffer }, 'Samanes', 'peca-report-pdf');
    expect(apiServerErrors).toEqual([]);
  });
});

/**
 * Pick an option of an ng-select by typing part of its label. Selectors of the widget live
 * only here, like the multiselect ones.
 *
 * :param page: Report page.
 * :param placeholder: Placeholder text that identifies the ng-select.
 * :param option: Text of the option (or, if omitted, the first option is taken).
 */
async function pickInNgSelect(page: Page, placeholder: string, option?: string): Promise<void> {
  const select = page.locator('ng-select', { hasText: placeholder });
  await select.locator('.ng-select-container').click();
  const options = page.locator('ng-dropdown-panel .ng-option');
  await (option ? options.filter({ hasText: option }) : options).first().click();
}

test.describe('diagnostic report', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/pages/report/diagnostic-report');
    await page.waitForLoadState('networkidle');
  });

  test('diagnostics pdf', async ({ page, apiServerErrors }) => {
    await pickInNgSelect(page, 'Buscar escuela', 'U.E. Los Samanes');
    const boxes = page.locator('nb-checkbox');
    for (let i = 0; i < (await boxes.count()); i++) {
      if (!(await boxes.nth(i).locator('input').isChecked())) await boxes.nth(i).locator('label').click();
    }
    await pickInNgSelect(page, 'Seleccionar el periodo escolar');
    const file = await downloadFromButton(page, /Generar reporte/);
    // A student row: the school name is also in the header and the file name.
    await expectExport(file, 'Luis Pérez 40', 'diagnostic-report-pdf');
    expect(apiServerErrors).toEqual([]);
  });

  for (const [format, button] of [['pdf', /Exportar a PDF/], ['xls', /Exportar a Excel/]] as const) {
    test(`pins ${format}`, async ({ page, apiServerErrors }) => {
      await page.locator('nb-radio', { hasText: 'Reporte de pines' }).click();
      await pickInNgSelect(page, 'Seleccionar el periodo escolar');
      const file = await downloadFromButton(page, button);
      await expectExport(file, 'Samanes', `diagnostic-pins-${format}`);
      expect(apiServerErrors).toEqual([]);
    });
  }
});

test.describe('math olympics report', () => {
  for (const [type, label] of [['math', 'Matemática'], ['reading', 'Lectura']] as const) {
    test(`${type} pdf`, async ({ page, apiServerErrors }) => {
      await page.goto('/pages/report/math-olympics-report');
      await page.waitForLoadState('networkidle');
      const selects = page.locator('nb-card-body select');
      await selects.nth(0).selectOption({ label });
      await selects.nth(1).selectOption({ index: 1 });
      await selects.nth(2).selectOption({ index: 1 });
      const file = await downloadFromButton(page, /Generar reporte/);
      await expectExport(file, 'Samanes', `math-olympics-${type}-pdf`);
      expect(apiServerErrors).toEqual([]);
    });
  }
});

/**
 * Chart reports: the chart (chart.js through ng2-charts) only appears after "Consultar",
 * so it is captured here, together with its PDF export. That PDF is an html2canvas image
 * inside a jsPDF document: it has no text, so only its page count is checked; the chart
 * itself is covered by the screenshot.
 */
const CHART_REPORTS: { name: string; path: string }[] = [
  { name: 'enrolled-schools', path: '/pages/report/enrolled-schools-report' },
  { name: 'sponsor-status', path: '/pages/report/sponsor-status' },
];

/**
 * quarterly-graph picks each series colour with Math.random(): replace it with a seeded
 * generator (mulberry32) so the chart looks the same on every run.
 */
const SEEDED_RANDOM = `(() => {
  let state = 20261201;
  Math.random = () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
})();`;

for (const report of CHART_REPORTS) {
  test(`${report.name} chart and export`, async ({ page, apiServerErrors }) => {
    await page.addInitScript(SEEDED_RANDOM);
    await page.goto(report.path);
    await page.waitForLoadState('networkidle');
    await pickInNgSelect(page, '- Inicio Período académico -');
    await pickInNgSelect(page, '- Fin Período académico -');
    await page.getByRole('button', { name: 'Consultar' }).click();
    const chart = page.locator('#graphic');
    await expect(chart.locator('canvas')).toBeVisible();
    await expectElementScreenshot(page, chart, `${report.name}-chart.png`);
    const buffer = await popupPdfOf(page, () => page.getByRole('button', { name: /Exportar/ }).click());
    expect(buffer.subarray(0, 5).toString()).toBe('%PDF-');
    expect((await pdfToText(buffer)).length).toBe(1);
    expect(apiServerErrors).toEqual([]);
  });
}
