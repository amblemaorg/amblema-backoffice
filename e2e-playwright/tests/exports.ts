import { readFile } from 'node:fs/promises';
import { Page } from '@playwright/test';
import ExcelJS from 'exceljs';
import * as XLSX from 'xlsx';

/**
 * Normalizers for the report exports (PDF and XLSX). A snapshot keeps what a person reads
 * in the file (text, cell values, bold, fills, merges) and drops what changes on every
 * run (binary layout, creation timestamps, the date of the day).
 */

/** One non-empty cell of a worksheet; style keys only when they differ from the default. */
export type CellSnapshot = { ref: string; value: string; bold?: true; fill?: string; color?: string };

/** One worksheet: name, merged ranges and its non-empty rows. */
export type SheetSnapshot = { name: string; merges: string[]; rows: { cells: CellSnapshot[] }[] };

/** A downloaded file. */
export type DownloadedFile = { name: string; buffer: Buffer };

/** Time zone of the backoffice users (the browser runs with it, see playwright.config). */
const TIME_ZONE = 'America/Caracas';

const SPANISH_MONTHS = [
  'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
  'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre',
];

/**
 * Text lines of every page of a PDF, in reading order (top to bottom, then left to
 * right). Items on the same baseline (rounded to 1 pt) form one line, joined with a space.
 *
 * :param buffer: PDF file contents.
 * :return: One array of lines per page.
 */
export async function pdfToText(buffer: Buffer): Promise<string[][]> {
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const loading = pdfjs.getDocument({
    data: new Uint8Array(buffer),
    disableFontFace: true,
    isEvalSupported: false,
    useSystemFonts: false,
  });
  const document = await loading.promise;
  const pages: string[][] = [];
  for (let number = 1; number <= document.numPages; number++) {
    const content = await (await document.getPage(number)).getTextContent();
    const lines = new Map<number, { x: number; text: string }[]>();
    for (const item of content.items) {
      if (!('str' in item) || item.str.trim() === '') continue;
      const y = Math.round(item.transform[5]);
      const line = lines.get(y) ?? [];
      line.push({ x: item.transform[4], text: item.str.trim() });
      lines.set(y, line);
    }
    pages.push(
      [...lines.entries()]
        .sort(([a], [b]) => b - a)
        .map(([, items]) => items.sort((a, b) => a.x - b.x).map((item) => item.text).join(' ')),
    );
  }
  await loading.destroy();
  return pages;
}

/**
 * Colour of a fill or font, as ARGB/theme text; undefined for the default.
 *
 * :param color: ExcelJS colour.
 */
function colorOf(color: Partial<ExcelJS.Color> | undefined): string | undefined {
  if (!color) return undefined;
  if (color.argb) return color.argb;
  if (color.theme !== undefined) return `theme:${color.theme}`;
  return undefined;
}

/**
 * Snapshot of a spreadsheet export, whatever its format: XLSX (a zip, read with ExcelJS,
 * styles included) or legacy BIFF `.xls` (read with SheetJS; the backoffice writes those
 * with SheetJS Community, which stores no styles, so only values and merges).
 *
 * :param buffer: File contents.
 * :return: One snapshot per worksheet, in workbook order.
 */
export async function spreadsheetToSnapshot(buffer: Buffer): Promise<SheetSnapshot[]> {
  const isZip = buffer.length > 1 && buffer[0] === 0x50 && buffer[1] === 0x4b;
  return isZip ? xlsxToSnapshot(buffer) : xlsToSnapshot(buffer);
}

/**
 * Snapshot of a legacy `.xls` workbook: displayed cell text and merged ranges.
 *
 * :param buffer: XLS file contents.
 * :return: One snapshot per worksheet, in workbook order.
 */
export function xlsToSnapshot(buffer: Buffer): SheetSnapshot[] {
  const workbook = XLSX.read(buffer, { type: 'buffer' });
  return workbook.SheetNames.map((name) => {
    const sheet = workbook.Sheets[name];
    const range = XLSX.utils.decode_range(sheet['!ref'] ?? 'A1:A1');
    const rows: { cells: CellSnapshot[] }[] = [];
    for (let r = range.s.r; r <= range.e.r; r++) {
      const cells: CellSnapshot[] = [];
      for (let c = range.s.c; c <= range.e.c; c++) {
        const ref = XLSX.utils.encode_cell({ r, c });
        const cell = sheet[ref] as XLSX.CellObject | undefined;
        const value = cell ? String(cell.w ?? cell.v ?? '') : '';
        if (value !== '') cells.push({ ref, value });
      }
      if (cells.length) rows.push({ cells });
    }
    const merges = (sheet['!merges'] ?? []).map((merge) => XLSX.utils.encode_range(merge)).sort();
    return { name, merges, rows };
  });
}

/**
 * Displayed text of a cell. Date cells become `yyyy-MM-dd`: ExcelJS renders them with
 * `Date.toString()` (time zone dependent) and SheetJS stores them as serial numbers with
 * float noise (e.g. 23:59:20 of the day before), so they are rounded to the nearest day.
 *
 * :param cell: ExcelJS cell.
 */
function cellText(cell: ExcelJS.Cell): string {
  if (cell.value instanceof Date) {
    const day = Math.round(cell.value.getTime() / 86_400_000) * 86_400_000;
    return new Date(day).toISOString().slice(0, 10);
  }
  return cell.text ?? '';
}

/**
 * Snapshot of every worksheet of an XLSX file: merged ranges and, per row, the cells that
 * have a value or a non-default style (bold, solid fill, font colour). Values are the text
 * Excel would show, so number and date formats are part of the snapshot.
 *
 * :param buffer: XLSX file contents.
 * :return: One snapshot per worksheet, in workbook order.
 */
export async function xlsxToSnapshot(buffer: Buffer): Promise<SheetSnapshot[]> {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(buffer as unknown as ArrayBuffer);
  return workbook.worksheets.map((sheet) => {
    const rows: { cells: CellSnapshot[] }[] = [];
    sheet.eachRow({ includeEmpty: false }, (row) => {
      const cells: CellSnapshot[] = [];
      row.eachCell({ includeEmpty: false }, (cell) => {
        // Cells covered by a merge repeat the master; the merge itself is in `merges`.
        if (cell.isMerged && cell.master !== cell) return;
        const snapshot: CellSnapshot = { ref: cell.address, value: cellText(cell) };
        if (cell.font?.bold) snapshot.bold = true;
        const fill = cell.fill?.type === 'pattern' && cell.fill.pattern === 'solid' ? colorOf(cell.fill.fgColor) : undefined;
        if (fill) snapshot.fill = fill;
        const color = colorOf(cell.font?.color);
        // Theme colour 1 (text 1) is the default font colour Excel writes on styled cells.
        if (color && color !== 'theme:1') snapshot.color = color;
        if (snapshot.value !== '' || snapshot.bold || snapshot.fill || snapshot.color) cells.push(snapshot);
      });
      if (cells.length) rows.push({ cells });
    });
    const merges = [...((sheet.model as { merges?: string[] }).merges ?? [])].sort();
    return { name: sheet.name, merges, rows };
  });
}

/**
 * Replace the date of the day (in the backoffice time zone) with `<HOY>`, in the formats
 * the exports use: `dd/MM/yyyy`, `d/M/yyyy`, `yyyy-MM-dd`, `dd-MM-yyyy` and
 * `d de <mes> de yyyy` / `d <mes> yyyy`. Any other date and every number are left as they are.
 *
 * :param text: Snapshot text.
 * :param now: Current instant (a parameter so the self-test can pin it).
 * :return: The text with today's date masked.
 */
export function maskVolatile(text: string, now: Date = new Date()): string {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', { timeZone: TIME_ZONE, year: 'numeric', month: 'numeric', day: 'numeric' })
      .formatToParts(now)
      .map((part) => [part.type, part.value]),
  );
  const year = parts.year;
  const month = Number(parts.month);
  const day = Number(parts.day);
  const pad = (value: number) => String(value).padStart(2, '0');
  const escape = (value: string) => value.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');
  const formats = [
    `${pad(day)}/${pad(month)}/${year}`,
    `${day}/${month}/${year}`,
    `${year}-${pad(month)}-${pad(day)}`,
    `${pad(day)}-${pad(month)}-${year}`,
  ];
  // The pins Excel is built with SheetJS `table_to_book`, which reads "dd/MM/yyyy" as
  // "MM/dd/yyyy" (backoffice bug, out of scope): today's date ends up with day and month
  // swapped while both are <= 12.
  if (day <= 12) formats.push(`${year}-${pad(day)}-${pad(month)}`);
  let masked = text.replace(
    new RegExp(`\\b${day} (?:de )?${SPANISH_MONTHS[month - 1]} (?:(?:de|del) )?${year}\\b`, 'gi'),
    '<HOY>',
  );
  for (const format of formats) {
    masked = masked.replace(new RegExp(`(?<![\\d/])${escape(format)}(?![\\d/])`, 'g'), '<HOY>');
  }
  return masked;
}

/**
 * Run an action that downloads a file and return it.
 *
 * :param page: Page that starts the download.
 * :param trigger: Action that starts it (e.g. a click on "Descargar").
 * :return: Suggested file name and contents.
 */
export async function downloadOf(page: Page, trigger: () => Promise<void>): Promise<DownloadedFile> {
  const [download] = await Promise.all([page.waitForEvent('download'), trigger()]);
  const path = await download.path();
  return { name: download.suggestedFilename(), buffer: await readFile(path) };
}

/**
 * Run an action that opens a generated PDF in a new tab (`window.open(blob:…)` from jsPDF,
 * or pdfmake's `open()`) and return the PDF contents.
 *
 * The PDF is taken from `URL.createObjectURL` in the page, not from the tab: headless
 * Chromium does not render a PDF tab and may turn it into a download. Tabs opened by the
 * action are closed afterwards.
 *
 * :param page: Page that opens the tab.
 * :param trigger: Action that opens it.
 * :return: PDF contents.
 */
export async function popupPdfOf(page: Page, trigger: () => Promise<void>): Promise<Buffer> {
  const before = await page.evaluate(() => {
    const w = window as unknown as { __pdfBlobs?: Blob[] };
    if (!w.__pdfBlobs) {
      w.__pdfBlobs = [];
      const create = URL.createObjectURL.bind(URL);
      URL.createObjectURL = (object: Blob | MediaSource) => {
        if (object instanceof Blob && object.type === 'application/pdf') w.__pdfBlobs!.push(object);
        return create(object);
      };
    }
    return w.__pdfBlobs.length;
  });
  const opened: Page[] = [];
  const onPopup = (popup: Page) => opened.push(popup);
  page.on('popup', onPopup);
  await trigger();
  await page.waitForFunction(
    (count) => ((window as unknown as { __pdfBlobs: Blob[] }).__pdfBlobs.length > count),
    before,
    { timeout: 20_000 },
  );
  const base64 = await page.evaluate(async () => {
    const blobs = (window as unknown as { __pdfBlobs: Blob[] }).__pdfBlobs;
    const bytes = new Uint8Array(await blobs[blobs.length - 1].arrayBuffer());
    let binary = '';
    for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
    return btoa(binary);
  });
  page.off('popup', onPopup);
  await Promise.all(opened.map((popup) => popup.close().catch(() => undefined)));
  return Buffer.from(base64, 'base64');
}
