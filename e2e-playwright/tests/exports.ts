import { readFile } from 'node:fs/promises';
import { Page } from '@playwright/test';
import ExcelJS from 'exceljs';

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
  const document = await pdfjs.getDocument({
    data: new Uint8Array(buffer),
    disableFontFace: true,
    isEvalSupported: false,
    useSystemFonts: false,
  }).promise;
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
  await document.destroy();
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
        const snapshot: CellSnapshot = { ref: cell.address, value: cell.text ?? '' };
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
 * `d de <mes> de yyyy`. Any other date and every number are left as they are.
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
  let masked = text.replace(
    new RegExp(`\\b${day} de ${SPANISH_MONTHS[month - 1]} (?:de|del) ${year}\\b`, 'gi'),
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
 * Run an action that opens a generated PDF in a new tab (`window.open(blob:…)`) and return
 * the PDF contents. The tab is closed afterwards.
 *
 * :param page: Page that opens the tab.
 * :param trigger: Action that opens it.
 * :return: PDF contents.
 */
export async function popupPdfOf(page: Page, trigger: () => Promise<void>): Promise<Buffer> {
  const [popup] = await Promise.all([page.waitForEvent('popup'), trigger()]);
  const base64 = await popup.evaluate(async () => {
    const blob = await (await fetch(location.href)).blob();
    return new Promise<string>((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result).split(',')[1]);
      reader.readAsDataURL(blob);
    });
  });
  await popup.close();
  return Buffer.from(base64, 'base64');
}
