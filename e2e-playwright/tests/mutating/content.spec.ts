import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, rmSync } from 'node:fs';
import path from 'node:path';
import { Locator, Page } from '@playwright/test';
import { expect, test } from '../fixtures';
import { columnIndex, rowAction, rowsWithAction, tableRows, waitForRows } from '../table';
import { reseedAndLogin } from './session';
import { exactText, expectToast } from './ui';
import { expectStatuses, expectWrites, recordWrites } from './writes';

/**
 * Content: PECA goals (edit the goals of fourth grade) and web home content (texts, one
 * slide and one testimonial), on the reseeded amblema_qa.
 */
const SLIDE_IMAGE = path.resolve(__dirname, 'assets', 'slide.png');
/** Backend checkout next to this repository (fixed layout of the local stack). */
const BACKEND_DIR = path.resolve(__dirname, '..', '..', '..', '..', 'amblema---backend');
const WEBCONTENT_DIR = path.join(BACKEND_DIR, 'resources', 'images', 'webcontent');
/** Reading goal saved for fourth grade. */
const GOAL = '45';

test.describe.configure({ mode: 'serial' });

test.describe('content', () => {
  /** Files of the backend webcontent image directory before the run; null until listed. */
  let imagesBefore: Set<string> | null = null;

  /**
   * List the files of the backend webcontent image directory.
   *
   * :return: File names; empty only if the directory does not exist (other errors are thrown).
   */
  function listWebcontentImages(): string[] {
    try {
      return readdirSync(WEBCONTENT_DIR);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
        return [];
      }
      throw error;
    }
  }

  test.beforeAll(async ({ browser }) => {
    if (!existsSync(BACKEND_DIR)) {
      // The web home save still runs, but its images cannot be cleaned up afterwards.
      test.info().annotations.push({
        type: 'warning',
        description: `Backend checkout not found at ${BACKEND_DIR}: web content images will not be cleaned up.`,
      });
    }
    // Listed before the reseed so a failing reseed cannot make pre-existing files look new.
    imagesBefore = new Set(listWebcontentImages());
    await reseedAndLogin(browser);
  });

  test.afterAll(() => {
    // The save writes the uploaded images to the backend working tree. The directory is
    // ignored by git for *.png; remove only the files created by this run and that are
    // not versioned (`git ls-files` is empty for them), never anything pre-existing.
    if (imagesBefore === null) {
      return;
    }
    const before = imagesBefore;
    for (const file of listWebcontentImages().filter((name) => !before.has(name))) {
      const relative = path.posix.join('resources/images/webcontent', file);
      const tracked = execFileSync('git', ['-C', BACKEND_DIR, 'ls-files', '--', relative], { encoding: 'utf8' });
      if (tracked.trim() === '') {
        rmSync(path.join(WEBCONTENT_DIR, file), { force: true });
      }
    }
  });

  test('goals: edit fourth grade reading goal', async ({ page }) => {
    await page.goto('/pages/content/peca-setting/goals');
    await waitForRows(page);
    const row = tableRows(page).filter({ has: page.locator('td', { hasText: exactText('Cuarto grado') }) });
    await expect(row).toHaveCount(1);
    // The reading goal is the "Meta de Lectura" column; in edit mode its cell becomes an input.
    const column = await columnIndex(page, 'Meta de Lectura');
    expect(column).toBeGreaterThanOrEqual(0);
    await rowAction(row, 'edit').click();
    // In edit mode the grade is the value of a disabled input, not cell text: relocate
    // the row by its save icon and check it is the fourth grade one.
    const editRow = rowsWithAction(page, 'save');
    await expect(editRow).toHaveCount(1);
    await expect(editRow.locator('input[disabled]')).toHaveValue('Cuarto grado');
    // Type with real key presses: the angular2-smart-table 3 inline editor stores the cell
    // value on keyup only, not on the input event that fill() dispatches (2.x used both).
    const goalInput = editRow.locator('td').nth(column).locator('input');
    await goalInput.press('ControlOrMeta+a');
    await goalInput.pressSequentially(GOAL);
    await expect(goalInput).toHaveValue(GOAL);
    const log = recordWrites(page);
    await rowAction(editRow, 'save').click();

    await expectToast(page, 'Actualización', 'Metas configuradas');
    await expectStatuses(log, [200]);
    expectWrites(log, 'goals-save');

    // The goal is persisted: after a reload the row shows it as cell text.
    await page.reload();
    await waitForRows(page);
    await expect(row.locator('td').nth(column)).toHaveText(exactText(GOAL));
  });

  /**
   * Fill a textarea of the home form.
   *
   * :param field: Textarea locator.
   * :param value: Text to type.
   */
  async function fillText(field: Locator, value: string): Promise<void> {
    await field.fill(value);
    await expect(field).toHaveValue(value);
  }

  /**
   * Register the QA slide and testimonial, and fill the texts of the home page.
   *
   * :param page: Page that shows the web home form.
   */
  async function fillHome(page: Page): Promise<void> {
    // Texts: the pillar textareas have random ids and no labels, so they are addressed
    // by their fixed order inside app-content-text (about, environment, reading, math,
    // aula activa).
    const texts = page.locator('app-content-text textarea');
    await expect(texts).toHaveCount(5);
    const values = ['Sobre nosotros QA', 'Ambiente QA', 'Lectura QA', 'Matemáticas QA', 'Aula Activa QA'];
    for (const [index, value] of values.entries()) {
      await fillText(texts.nth(index), value);
    }

    const slider = page.locator('app-form-slider');
    await slider.locator('input[type="file"]').setInputFiles(SLIDE_IMAGE);
    await expect(slider.locator('img.img-fluid')).toBeVisible();
    await fillText(slider.locator('textarea'), 'Diapositiva QA');
    await slider.getByRole('button', { name: 'Registrar', exact: true }).click();
    await expect(slider.locator('angular2-smart-table tbody tr').filter({ hasText: 'Diapositiva QA' })).toHaveCount(1);

    const testimonial = page.locator('app-testimonial-form');
    await testimonial.locator('input[type="file"]').setInputFiles(SLIDE_IMAGE);
    await expect(testimonial.locator('img.img-fluid')).toBeVisible();
    await testimonial.locator('#name').fill('Ana');
    await testimonial.locator('#lastName').fill('Fundadora');
    await testimonial.locator('#position').fill('Directora');
    await fillText(testimonial.locator('textarea'), 'Testimonio QA');
    await testimonial.getByRole('button', { name: 'Registrar', exact: true }).click();
    await expect(
      testimonial.locator('angular2-smart-table tbody tr').filter({ hasText: 'Testimonio QA' }),
    ).toHaveCount(1);
  }

  test('web home: save texts, slide and testimonial', async ({ page }) => {
    await page.goto('/pages/content/web/home');
    await expect(page.locator('app-content-text textarea').first()).toBeVisible();
    await fillHome(page);

    const log = recordWrites(page);
    await page.getByRole('button', { name: 'Guardar cambios', exact: true }).click();

    await expectToast(page, 'Actualizacion', 'Contenido de la página de inicio guardado.');
    // The seed has no WebContent, so the first save creates it (201, not 200).
    await expectStatuses(log, [201]);
    expectWrites(log, 'web-home-save');
  });
});
