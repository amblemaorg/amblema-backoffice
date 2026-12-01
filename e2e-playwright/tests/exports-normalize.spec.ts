import ExcelJS from 'exceljs';
import { test, expect } from '@playwright/test';
import { maskVolatile, xlsxToSnapshot } from './exports';

/**
 * Self-tests of the export normalizers (no browser). If these fail, the export snapshots
 * cannot be trusted.
 */

test('xlsxToSnapshot keeps values, bold, fills and merges', async () => {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet('Informe');
  sheet.getCell('A1').value = 'Escuela';
  sheet.getCell('A1').font = { bold: true };
  sheet.getCell('B1').value = 'Total';
  sheet.getCell('B1').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFFF00' } };
  sheet.getCell('A2').value = 'U.E. Los Samanes';
  sheet.getCell('B2').value = 150;
  sheet.mergeCells('C1:D1');
  const buffer = Buffer.from(await workbook.xlsx.writeBuffer());

  const [snapshot] = await xlsxToSnapshot(buffer);

  expect(snapshot.name).toBe('Informe');
  expect(snapshot.merges).toEqual(['C1:D1']);
  expect(snapshot.rows[0].cells).toEqual([
    { ref: 'A1', value: 'Escuela', bold: true },
    { ref: 'B1', value: 'Total', fill: 'FFFFFF00' },
  ]);
  expect(snapshot.rows[1].cells).toEqual([
    { ref: 'A2', value: 'U.E. Los Samanes' },
    { ref: 'B2', value: '150' },
  ]);
});

test('maskVolatile masks only the date of the day', () => {
  const now = new Date('2026-12-01T15:00:00Z'); // 1 Dec 2026, 11:00 in Caracas
  expect(maskVolatile('Generado el 01/12/2026', now)).toBe('Generado el <HOY>');
  expect(maskVolatile('Generado el 1/12/2026', now)).toBe('Generado el <HOY>');
  expect(maskVolatile('informe-2026-12-01.xlsx', now)).toBe('informe-<HOY>.xlsx');
  expect(maskVolatile('1 de diciembre de 2026', now)).toBe('<HOY>');
  expect(maskVolatile('Fecha: 1 diciembre 2026', now)).toBe('Fecha: <HOY>');
  expect(maskVolatile('2026-01-12', now)).toBe('<HOY>'); // day/month swapped by table_to_book
  // Another day, and numbers that merely contain the digits, stay as they are.
  expect(maskVolatile('Generado el 01/12/2026', new Date('2026-12-02T15:00:00Z'))).toBe('Generado el 01/12/2026');
  expect(maskVolatile('Año escolar 2026-2027, 11/12/2026', now)).toBe('Año escolar 2026-2027, 11/12/2026');
  expect(maskVolatile('101/12/20260', now)).toBe('101/12/20260');
});
