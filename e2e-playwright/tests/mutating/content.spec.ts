import { execFileSync } from 'node:child_process';
import { readdirSync, rmSync } from 'node:fs';
import path from 'node:path';
import { Locator, Page } from '@playwright/test';
import { expect, test } from '../fixtures';
import { tableRows, waitForRows } from '../table';
import { reseedAndLogin } from './session';
import { exactText, expectToast } from './ui';
import { expectStatuses, expectWrites, recordWrites } from './writes';

/**
 * Content: PECA goals (edit the goals of fourth grade) and web home content (texts, one
 * slide and one testimonial), on the reseeded amblema_qa.
 */
const SLIDE_IMAGE = path.resolve(__dirname, 'assets', 'slide.png');
const BACKEND_DIR = path.resolve(__dirname, '..', '..', '..', '..', 'amblema---backend');
const WEBCONTENT_DIR = path.join(BACKEND_DIR, 'resources', 'images', 'webcontent');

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
    await row.locator('a.ng2-smart-action:has(i.nb-edit)').first().click();
    // In edit mode the grade is the value of a disabled input, not cell text: relocate
    // the row by its save icon and check it is the fourth grade one.
    const editRow = tableRows(page).filter({ has: page.locator('a.ng2-smart-action:has(i.nb-checkmark)') });
    await expect(editRow).toHaveCount(1);
    await expect(editRow.locator('input[disabled]')).toHaveValue('Cuarto grado');
    // The reading goal is the "Meta de Lectura" column; its cell becomes an input.
    const headers = await page.locator('ng2-smart-table thead th').allInnerTexts();
    const column = headers.findIndex((text) => exactText('Meta de Lectura').test(text));
    expect(column).toBeGreaterThanOrEqual(0);
    const input = editRow.locator('td').nth(column).locator('input');
    await input.fill('45');
    const log = recordWrites(page);
    await editRow.locator('a.ng2-smart-action:has(i.nb-checkmark)').first().click();

    await expectToast(page, 'Actualización', 'Metas configuradas');
    await expectStatuses(log, [200]);
    expectWrites(log, 'goals-save');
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
    await expect(slider.locator('ng2-smart-table tbody tr').filter({ hasText: 'Diapositiva QA' })).toHaveCount(1);

    const testimonial = page.locator('app-testimonial-form');
    await testimonial.locator('input[type="file"]').setInputFiles(SLIDE_IMAGE);
    await expect(testimonial.locator('img.img-fluid')).toBeVisible();
    await testimonial.locator('#name').fill('Ana');
    await testimonial.locator('#lastName').fill('Fundadora');
    await testimonial.locator('#position').fill('Directora');
    await fillText(testimonial.locator('textarea'), 'Testimonio QA');
    await testimonial.getByRole('button', { name: 'Registrar', exact: true }).click();
    await expect(
      testimonial.locator('ng2-smart-table tbody tr').filter({ hasText: 'Testimonio QA' }),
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
