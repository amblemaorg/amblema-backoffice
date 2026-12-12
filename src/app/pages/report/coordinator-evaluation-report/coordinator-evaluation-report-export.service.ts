import { Injectable } from '@angular/core';
import { formatDate } from '@angular/common';
import { saveAs } from 'file-saver';
import * as XLSX from 'xlsx-js-style';

import { IMAGE } from '../img-base-64';
import {
  CoordinatorEvaluationAnswer,
  CoordinatorEvaluationExportScope,
  CoordinatorEvaluationRecord,
  CoordinatorEvaluationReport,
} from 'src/app/_models/report/coordinator-evaluation-report.model';

const pdfMake = require('pdfmake/build/pdfmake.js');
const pdfFonts = require('pdfmake/build/vfs_fonts.js');
pdfMake.vfs = pdfFonts.pdfMake.vfs;

const GREEN = '#81b03e';
const PDF_FONT_SIZE = 8;
const LINE_HEIGHT_FACTOR = 1.17;
const TITLE = '#2e8aaa';
const NO_STATE = 'Sin estado';
const STATE_BAND = '#0b4a5e';

const STATUS_COLORS: { [key: string]: string } = {
  completed: '#d4edda',
  not_started: '#e4e9f2',
};

const REPORT_TITLES: { [key in CoordinatorEvaluationExportScope]: string } = {
  filters: 'Reporte de valoración general de la escuela',
  general: 'Reporte de valoración general de la escuela (general)',
  byState: 'Reporte de valoración general de la escuela por estado',
};

const FILE_PREFIXES: { [key in CoordinatorEvaluationExportScope]: string } = {
  filters: 'Reporte-valoracion-general-escuela',
  general: 'Reporte-general-valoracion-escuela',
  byState: 'Reporte-valoracion-general-escuela-por-estado',
};

interface StateGroup {
  name: string;
  records: CoordinatorEvaluationRecord[];
  completed: number;
  pending: number;
  averageScore: number | null;
}

@Injectable()
export class CoordinatorEvaluationReportExport {
  private readonly tableLayout = {
    hLineColor: () => '#00722e',
    vLineColor: () => '#00722e',
    paddingLeft: () => 3,
    paddingRight: () => 3,
  };

  private num(value: number | null | undefined): string {
    if (value === null || value === undefined) {
      return '—';
    }
    return Number.isInteger(value) ? `${value}` : value.toFixed(2).replace(/\.?0+$/, '');
  }

  private fmtDate(iso: string | null): string {
    if (!iso) {
      return '—';
    }
    try {
      return formatDate(iso, 'dd/MM/yyyy', 'es-VE');
    } catch {
      return iso.slice(0, 10);
    }
  }

  private answerCell(answer: CoordinatorEvaluationAnswer | undefined): string {
    if (!answer || !answer.optionLabel) {
      return '—';
    }
    return `${answer.optionLabel}\n(${this.num(answer.score)})`;
  }

  private answerText(answer: CoordinatorEvaluationAnswer | undefined): string {
    if (!answer || !answer.optionLabel) {
      return '';
    }
    return `${answer.optionLabel} (${this.num(answer.score)})`;
  }

  private sectionTitle(text: string): any {
    return { text, fontSize: 14, bold: true, color: STATE_BAND, margin: [0, 5, 0, 8] };
  }

  private stateBand(text: string, columns: number): any[] {
    const band = {
      text,
      colSpan: columns,
      bold: true,
      fontSize: 12,
      color: '#FFF',
      fillColor: STATE_BAND,
      margin: [4, 3, 0, 3],
    };
    return [band, ...Array.from({ length: columns - 1 }, () => ({}))];
  }

  private groupByState(report: CoordinatorEvaluationReport): StateGroup[] {
    const groups: { [name: string]: StateGroup } = {};
    report.records.forEach((rec) => {
      const name = rec.state ? rec.state.name : NO_STATE;
      if (!groups[name]) {
        groups[name] = {
          name,
          records: [],
          completed: 0,
          pending: 0,
          averageScore: null,
        };
      }
      groups[name].records.push(rec);
      if (rec.status === 'completed') {
        groups[name].completed += 1;
      } else {
        groups[name].pending += 1;
      }
    });

    return Object.keys(groups)
      .map((name) => {
        const g = groups[name];
        const scores = g.records
          .filter((r) => r.status === 'completed' && r.totalScore !== null)
          .map((r) => r.totalScore as number);
        g.averageScore = scores.length
          ? Math.round((scores.reduce((a, b) => a + b, 0) / scores.length) * 100) / 100
          : null;
        return g;
      })
      .sort((a, b) => {
        if (a.name === NO_STATE || b.name === NO_STATE) {
          return a.name === NO_STATE ? 1 : -1;
        }
        return a.name.localeCompare(b.name, 'es');
      });
  }

  private fileName(
    report: CoordinatorEvaluationReport,
    ext: string,
    scope: CoordinatorEvaluationExportScope = 'filters'
  ): string {
    const pad = (n: number) => (n < 10 ? `0${n}` : `${n}`);
    const now = new Date();
    const date = `${pad(now.getDate())}-${pad(now.getMonth() + 1)}-${now.getFullYear()}_${pad(
      now.getHours()
    )}-${pad(now.getMinutes())}`;
    const year = (report.schoolYear.name || '').replace(/[^0-9A-Za-z-]+/g, '');
    return `${FILE_PREFIXES[scope]}-${year}_${date}.${ext}`;
  }

  private header(texts: string[], color: string = GREEN, fontSize: number = PDF_FONT_SIZE): any[] {
    const lineHeight = fontSize * LINE_HEIGHT_FACTOR;
    const lineCount = (text: string) => text.split('\n').length;
    const maxLines = Math.max(...texts.map(lineCount));
    return texts.map((text) => {
      const margin = ((maxLines - lineCount(text)) * lineHeight) / 2;
      return {
        text,
        bold: true,
        color: '#FFF',
        fillColor: color,
        alignment: 'center',
        margin: [0, margin, 0, margin],
      };
    });
  }

  private withTimeout(promise: Promise<void>, ms: number = 120000): Promise<void> {
    return new Promise<void>((resolve, reject) => {
      const timer = setTimeout(
        () => reject(new Error('Tiempo de espera agotado al generar el archivo')),
        ms
      );
      promise.then(
        () => {
          clearTimeout(timer);
          resolve();
        },
        (e) => {
          clearTimeout(timer);
          reject(e);
        }
      );
    });
  }

  private legendText(report: CoordinatorEvaluationReport): string {
    const qs = (report.instrument && report.instrument.questions) || [];
    const opts = (report.instrument && report.instrument.options) || [];
    const parts = qs.map((q) => `P${q.number}: ${q.dimension}`);
    const scaleParts = opts.length
      ? opts.map((o) => `${o.label} = ${this.num(o.score).replace('.', ',')}`).join(' · ')
      : 'Siempre = 25 · Con frecuencia = 16,67 · Pocas veces = 8,33 · Nunca = 0';
    const scale = `Escala (25 pts c/u, base 100): ${scaleParts}.`;
    return parts.length ? `${parts.join(' · ')}. ${scale}` : scale;
  }

  // -------------------------------------------------------------------- PDF

  toPdf(
    report: CoordinatorEvaluationReport,
    filters: string,
    scope: CoordinatorEvaluationExportScope = 'filters'
  ): Promise<void> {
    return this.withTimeout(
      new Promise<void>((resolve, reject) => {
        setTimeout(() => {
          try {
            pdfMake
              .createPdf(this.pdfDefinition(report, filters, scope))
              .download(this.fileName(report, 'pdf', scope), () => resolve());
          } catch (e) {
            reject(e);
          }
        }, 50);
      })
    );
  }

  private pdfDefinition(
    report: CoordinatorEvaluationReport,
    filters: string,
    scope: CoordinatorEvaluationExportScope
  ): any {
    const c = report.counts;
    const content: any[] = [
      { image: IMAGE, width: 90, absolutePosition: { x: 30, y: 15 } },
      {
        text: REPORT_TITLES[scope],
        color: TITLE,
        alignment: 'center',
        fontSize: 16,
        bold: true,
        margin: [0, 35, 0, 10],
      },
      {
        table: {
          widths: ['auto', '*', 'auto', 'auto'],
          body: [
            [
              { text: 'Período académico:', bold: true },
              report.schoolYear.name,
              { text: 'Fecha:', bold: true },
              formatDate(new Date(), 'dd/MM/yyyy', 'es-VE'),
            ],
            [{ text: 'Filtros:', bold: true }, { text: filters, colSpan: 3 }, {}, {}],
          ],
        },
        layout: this.tableLayout,
        margin: [0, 15, 0, 10],
      },
      {
        table: {
          headerRows: 1,
          widths: [70, 80, 80, 95],
          body: [
            this.header(['Total escuelas', 'Completadas', 'Pendientes', 'Promedio / 100']),
            [
              { text: `${c.total}`, alignment: 'center' },
              { text: `${c.completed}`, alignment: 'center' },
              { text: `${c.pending}`, alignment: 'center' },
              { text: this.num(c.averageScore), alignment: 'center', bold: true },
            ],
          ],
        },
        layout: this.tableLayout,
        margin: [0, 0, 0, 10],
      },
      ...(scope === 'byState' ? this.stateTables(report) : [this.flatTable(report)]),
      { text: this.legendText(report), fontSize: 8, italics: true, margin: [0, 8, 0, 0] },
    ];

    return {
      info: {
        title: REPORT_TITLES[scope],
        author: 'Fundación AmbLeMa',
        subject: 'Valoración general de la escuela',
      },
      pageSize: 'A4',
      pageOrientation: 'landscape',
      pageMargins: [25, 25, 25, 30],
      defaultStyle: { fontSize: PDF_FONT_SIZE },
      footer: (currentPage: number, pageCount: number) => ({
        text: `Página ${currentPage} de ${pageCount}`,
        alignment: 'right',
        fontSize: 7,
        margin: [0, 5, 25, 0],
      }),
      content,
    };
  }

  private flatTable(report: CoordinatorEvaluationReport): any {
    const headers = [
      'Escuela',
      'Coordinador',
      'Estado',
      'Estatus',
      'P1\nRecepción',
      'P2\nPlanif.',
      'P3\nFamilias',
      'P4\nAcceso',
      'Puntaje\n/ 100',
      'Fecha',
    ];
    const body: any[] = [this.header(headers)];
    report.records.forEach((r) => {
      body.push([
        { text: r.schoolName || '', bold: true },
        r.coordinator && r.coordinator.name ? r.coordinator.name : '—',
        r.state ? r.state.name : '—',
        {
          text: r.statusLabel,
          alignment: 'center',
          bold: true,
          fillColor: STATUS_COLORS[r.status] || '#e4e9f2',
        },
        { text: this.answerCell(r.answers[0]), alignment: 'center' },
        { text: this.answerCell(r.answers[1]), alignment: 'center' },
        { text: this.answerCell(r.answers[2]), alignment: 'center' },
        { text: this.answerCell(r.answers[3]), alignment: 'center' },
        { text: this.num(r.totalScore), alignment: 'center', bold: true },
        { text: this.fmtDate(r.submittedAt), alignment: 'center' },
      ]);
    });

    return {
      table: {
        headerRows: 1,
        dontBreakRows: true,
        widths: ['*', 85, 62, 55, 58, 58, 58, 58, 42, 48],
        body,
      },
      layout: this.tableLayout,
    };
  }

  private stateTables(report: CoordinatorEvaluationReport): any[] {
    const groups = this.groupByState(report);
    const summaryBody: any[] = [
      this.header(['Estado', 'Total', 'Completadas', 'Pendientes', 'Promedio / 100']),
      ...groups.map((g) => [
        { text: g.name, bold: true },
        { text: `${g.records.length}`, alignment: 'center' },
        { text: `${g.completed}`, alignment: 'center' },
        { text: `${g.pending}`, alignment: 'center' },
        { text: this.num(g.averageScore), alignment: 'center', bold: true },
      ]),
    ];

    const blocks: any[] = [
      this.sectionTitle('Resumen por estado'),
      {
        table: {
          headerRows: 1,
          widths: ['*', 60, 75, 75, 85],
          body: summaryBody,
        },
        layout: this.tableLayout,
        margin: [0, 0, 0, 14],
      },
      this.sectionTitle('Detalle por estado'),
    ];

    const colHeaders = [
      'Escuela',
      'Coordinador',
      'Estatus',
      'P1\nRecepción',
      'P2\nPlanif.',
      'P3\nFamilias',
      'P4\nAcceso',
      'Puntaje\n/ 100',
      'Fecha',
    ];

    groups.forEach((g) => {
      const body: any[] = [
        this.stateBand(`${g.name} (${g.completed}/${g.records.length} completadas)`, colHeaders.length),
        this.header(colHeaders),
      ];
      g.records.forEach((r) => {
        body.push([
          { text: r.schoolName || '', bold: true },
          r.coordinator && r.coordinator.name ? r.coordinator.name : '—',
          {
            text: r.statusLabel,
            alignment: 'center',
            bold: true,
            fillColor: STATUS_COLORS[r.status] || '#e4e9f2',
          },
          { text: this.answerCell(r.answers[0]), alignment: 'center' },
          { text: this.answerCell(r.answers[1]), alignment: 'center' },
          { text: this.answerCell(r.answers[2]), alignment: 'center' },
          { text: this.answerCell(r.answers[3]), alignment: 'center' },
          { text: this.num(r.totalScore), alignment: 'center', bold: true },
          { text: this.fmtDate(r.submittedAt), alignment: 'center' },
        ]);
      });

      blocks.push({
        table: {
          headerRows: 2,
          dontBreakRows: true,
          widths: ['*', 95, 58, 62, 62, 62, 62, 46, 52],
          body,
        },
        layout: this.tableLayout,
        margin: [0, 0, 0, 12],
      });
    });

    return blocks;
  }

  // ------------------------------------------------------------------ Excel

  toExcel(
    report: CoordinatorEvaluationReport,
    filters: string,
    scope: CoordinatorEvaluationExportScope = 'filters'
  ): Promise<void> {
    return this.withTimeout(
      new Promise<void>((resolve, reject) => {
        setTimeout(() => {
          try {
            this.buildExcel(report, filters, scope);
            resolve();
          } catch (e) {
            reject(e);
          }
        }, 50);
      })
    );
  }

  private buildExcel(
    report: CoordinatorEvaluationReport,
    filters: string,
    scope: CoordinatorEvaluationExportScope
  ): void {
    const workbook = XLSX.utils.book_new();
    const intro: any[][] = [
      [REPORT_TITLES[scope]],
      ['Período académico', report.schoolYear.name],
      ['Filtros', filters],
      ['Fecha', formatDate(new Date(), 'dd/MM/yyyy', 'es-VE')],
      [],
    ];

    if (scope === 'byState') {
      this.appendStateSheets(workbook, report, intro);
    } else {
      const rows: any[][] = [
        ...intro,
        [
          'Escuela',
          'Coordinador',
          'Estado',
          'Estatus',
          'P1: Recepción y uso',
          'P2: Planificación vs. improvisación',
          'P3: Relación con familias',
          'P4: Acceso y comunicación',
          'Puntaje / 100',
          'Fecha de envío',
        ],
        ...report.records.map((r) => [
          r.schoolName || '',
          r.coordinator && r.coordinator.name ? r.coordinator.name : '',
          r.state ? r.state.name : '',
          r.statusLabel,
          this.answerText(r.answers[0]),
          this.answerText(r.answers[1]),
          this.answerText(r.answers[2]),
          this.answerText(r.answers[3]),
          r.totalScore,
          r.submittedAt ? this.fmtDate(r.submittedAt) : '',
        ]),
      ];
      this.appendSheet(workbook, 'Valoraciones', rows, intro.length, [
        34, 26, 18, 14, 22, 22, 22, 22, 14, 14,
      ]);
    }

    const output = XLSX.write(workbook, { type: 'array', bookType: 'xlsx' });
    saveAs(
      new Blob([output], { type: 'application/octet-stream' }),
      this.fileName(report, 'xlsx', scope)
    );
  }

  private appendStateSheets(
    workbook: any,
    report: CoordinatorEvaluationReport,
    intro: any[][]
  ): void {
    const groups = this.groupByState(report);
    const summary: any[][] = [
      ...intro,
      ['Estado', 'Total escuelas', 'Completadas', 'Pendientes', 'Promedio / 100'],
      ...groups.map((g) => [g.name, g.records.length, g.completed, g.pending, g.averageScore]),
      [
        'Total',
        report.counts.total,
        report.counts.completed,
        report.counts.pending,
        report.counts.averageScore,
      ],
    ];
    this.appendSheet(workbook, 'Resumen', summary, intro.length, [28, 16, 14, 14, 16]);

    const rows: any[][] = [
      ...intro,
      [
        'Estado',
        'Escuela',
        'Coordinador',
        'Estatus',
        'P1: Recepción y uso',
        'P2: Planificación vs. improvisación',
        'P3: Relación con familias',
        'P4: Acceso y comunicación',
        'Puntaje / 100',
        'Fecha de envío',
      ],
    ];
    groups.forEach((g) =>
      g.records.forEach((r) =>
        rows.push([
          g.name,
          r.schoolName || '',
          r.coordinator && r.coordinator.name ? r.coordinator.name : '',
          r.statusLabel,
          this.answerText(r.answers[0]),
          this.answerText(r.answers[1]),
          this.answerText(r.answers[2]),
          this.answerText(r.answers[3]),
          r.totalScore,
          r.submittedAt ? this.fmtDate(r.submittedAt) : '',
        ])
      )
    );
    this.appendSheet(workbook, 'Por estado', rows, intro.length, [
      22, 34, 26, 14, 22, 22, 22, 22, 14, 14,
    ]);
  }

  private appendSheet(
    workbook: any,
    name: string,
    rows: any[][],
    headerRow: number,
    widths: number[]
  ): void {
    const sheet = XLSX.utils.aoa_to_sheet(rows);
    const range = XLSX.utils.decode_range(sheet['!ref']);
    const border = { style: 'thin', color: { rgb: 'FFCCCCCC' } };

    const title = sheet[XLSX.utils.encode_cell({ r: 0, c: 0 })];
    if (title) {
      title.s = { font: { sz: 14, bold: true } };
    }
    for (let r = 1; r < headerRow - 1; r++) {
      const label = sheet[XLSX.utils.encode_cell({ r, c: 0 })];
      if (label) {
        label.s = { font: { bold: true } };
      }
    }
    for (let c = range.s.c; c <= range.e.c; c++) {
      const cell = sheet[XLSX.utils.encode_cell({ r: headerRow, c })];
      if (cell) {
        cell.s = {
          font: { bold: true, color: { rgb: 'FF000000' } },
          fill: { patternType: 'solid', fgColor: { rgb: 'FFDDEBC4' } },
          alignment: { horizontal: 'center', vertical: 'center', wrapText: true },
          border: { top: border, bottom: border, left: border, right: border },
        };
      }
    }
    sheet['!cols'] = widths.map((wch) => ({ wch }));
    XLSX.utils.book_append_sheet(workbook, sheet, name);
  }
}
