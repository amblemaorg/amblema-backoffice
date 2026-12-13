import * as XLSX from 'xlsx';

export type UserReportExportScope = 'filters' | 'general' | 'byState';

export const NO_STATE_LABEL = 'Sin estado';

export interface UserStateGroup<T> {
  name: string;
  items: T[];
}

/** Agrupa registros por su campo de estado (orden alfabético en español; "Sin estado" al final). */
export function groupUsersByState<T>(
  records: T[],
  getState: (record: T) => string | null | undefined
): UserStateGroup<T>[] {
  const map: { [name: string]: T[] } = {};
  (records || []).forEach((record) => {
    const raw = getState(record);
    const name = raw && String(raw).trim() ? String(raw).trim() : NO_STATE_LABEL;
    if (!map[name]) {
      map[name] = [];
    }
    map[name].push(record);
  });

  return Object.keys(map)
    .map((name) => ({ name, items: map[name] }))
    .sort((a, b) => {
      if (a.name === NO_STATE_LABEL || b.name === NO_STATE_LABEL) {
        return a.name === NO_STATE_LABEL ? 1 : -1;
      }
      return a.name.localeCompare(b.name, 'es');
    });
}

/**
 * Construye un libro Excel con dos hojas (como Premios HQS "Por estado"):
 * - "Resumen": conteo por estado y total general.
 * - "Por estado": filas agrupadas por estado con "Estado" como primera columna.
 */
export function buildByStateExcelBinary(
  title: string,
  columnHeaders: string[],
  rows: { [header: string]: any }[],
  stateHeaderKey: string = 'Estado'
): string {
  const groups = groupUsersByState(rows, (row) => row[stateHeaderKey]);
  const orderedHeaders = [
    stateHeaderKey,
    ...columnHeaders.filter((h) => h !== stateHeaderKey),
  ];

  const workbook = XLSX.utils.book_new();
  workbook.Props = {
    Title: title,
    Subject: 'Data',
    Author: 'AmbLeMa',
    CreatedDate: new Date(Date.now()),
  };

  // Hoja 1: Resumen
  const summaryMatrix: any[][] = [
    [title],
    [],
    ['Estado', 'Cantidad'],
    ...groups.map((g) => [g.name, g.items.length]),
    ['Total', rows.length],
  ];
  workbook.SheetNames.push('Resumen');
  workbook.Sheets['Resumen'] = XLSX.utils.aoa_to_sheet(summaryMatrix);

  // Hoja 2: Por estado
  const detailRows: any[][] = [];
  groups.forEach((g) => {
    g.items.forEach((row) => {
      detailRows.push(
        orderedHeaders.map((header) =>
          header === stateHeaderKey ? g.name : row[header]
        )
      );
    });
  });

  const detailMatrix: any[][] = [[title], [], orderedHeaders, ...detailRows];
  workbook.SheetNames.push('Por estado');
  workbook.Sheets['Por estado'] = XLSX.utils.aoa_to_sheet(detailMatrix);

  return XLSX.write(workbook, {
    type: 'binary',
    bookType: 'xls',
  });
}
