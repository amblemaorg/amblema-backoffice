import { Component, ElementRef, Input, OnInit, ViewChild } from '@angular/core';
import { NbDialogRef } from '@nebular/theme';
import { ChartOptions, ChartTooltipItem, ChartData } from 'chart.js';
import { Color, Label } from 'ng2-charts';

import {
  CoevaluationLevelCode,
  CoevaluationReport,
} from 'src/app/_models/report/coevaluation-report.model';

interface LevelSlice {
  code: CoevaluationLevelCode;
  label: string;
  count: number;
  percentage: number;
  color: string;
}

const LEVEL_COLORS: { [code in CoevaluationLevelCode]: string } = {
  excellence: '#00722e',
  commitment: '#81b03e',
  progress: '#a87600',
  beginning: '#6b7c85',
};

@Component({
  selector: 'app-coevaluation-chart-dialog',
  templateUrl: './coevaluation-chart-dialog.component.html',
  styleUrls: ['./coevaluation-chart-dialog.component.scss'],
})
export class CoevaluationChartDialogComponent implements OnInit {
  @Input() report: CoevaluationReport;
  @Input() filtersLabel = '';

  @ViewChild('chartCanvas') chartCanvas?: ElementRef<HTMLCanvasElement>;

  slices: LevelSlice[] = [];
  totalCompleted = 0;
  totalTeachers = 0;

  pieChartLabels: Label[] = [];
  pieChartData: number[] = [];
  pieChartType = 'pie';
  pieChartLegend = false;
  pieChartColors: Color[] = [];
  pieChartOptions: ChartOptions = {};

  constructor(protected dialogRef: NbDialogRef<CoevaluationChartDialogComponent>) {}

  ngOnInit(): void {
    this.buildChartData();
  }

  close(): void {
    this.dialogRef.close();
  }

  downloadPng(): void {
    const canvas = this.chartCanvas ? this.chartCanvas.nativeElement : null;
    if (!canvas) {
      return;
    }
    const yearName =
      this.report && this.report.schoolYear && this.report.schoolYear.name
        ? this.report.schoolYear.name
        : '';
    const yearSlug = (yearName || 'reporte')
      .replace(/\s+/g, '_')
      .replace(/[^a-zA-Z0-9_-]/g, '');

    const scale = 2;
    const width = 760;
    const height = 430;
    const pad = 28;

    const exportCanvas = document.createElement('canvas');
    exportCanvas.width = width * scale;
    exportCanvas.height = height * scale;
    const ctx = exportCanvas.getContext('2d');
    if (!ctx) {
      return;
    }
    ctx.scale(scale, scale);

    // Fondo blanco
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);

    // Encabezado
    ctx.fillStyle = '#00809a';
    ctx.font = 'bold 18px Montserrat, Arial, sans-serif';
    const title = yearName
      ? `Distribución de docentes por nivel — ${yearName}`
      : 'Distribución de docentes por nivel';
    ctx.fillText(title, pad, pad + 16);

    ctx.fillStyle = '#1a2138';
    ctx.font = '12px Montserrat, Arial, sans-serif';
    if (this.filtersLabel) {
      ctx.fillText(this.filtersLabel, pad, pad + 38, width - pad * 2);
    }

    ctx.fillStyle = '#6b7c85';
    ctx.font = '12px Montserrat, Arial, sans-serif';
    ctx.fillText(
      `${this.totalCompleted} de ${this.totalTeachers} docente(s) con coevaluación completada`,
      pad,
      pad + 58
    );

    // Separador
    ctx.strokeStyle = '#e4e9f2';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(pad, pad + 72);
    ctx.lineTo(width - pad, pad + 72);
    ctx.stroke();

    // Gráfica (izquierda), conservando relación de aspecto del canvas original
    const chartBoxX = pad;
    const chartBoxY = pad + 88;
    const chartBoxW = 360;
    const chartBoxH = height - chartBoxY - pad;
    const aspect = canvas.width > 0 && canvas.height > 0 ? canvas.width / canvas.height : 1;
    let drawW = chartBoxW;
    let drawH = drawW / aspect;
    if (drawH > chartBoxH) {
      drawH = chartBoxH;
      drawW = drawH * aspect;
    }
    const drawX = chartBoxX + (chartBoxW - drawW) / 2;
    const drawY = chartBoxY + (chartBoxH - drawH) / 2;
    ctx.drawImage(canvas, drawX, drawY, drawW, drawH);

    // Leyenda (derecha)
    const legendX = chartBoxX + chartBoxW + 28;
    const legendW = width - legendX - pad;
    const rowH = 44;
    const totalLegendH = this.slices.length * rowH;
    let rowY = chartBoxY + Math.max(0, (chartBoxH - totalLegendH) / 2);

    this.slices.forEach((slice) => {
      // Borde suave de fila
      ctx.strokeStyle = '#e4e9f2';
      ctx.lineWidth = 1;
      ctx.strokeRect(legendX, rowY, legendW, 34);

      // Punto de color
      ctx.fillStyle = slice.color;
      ctx.beginPath();
      ctx.arc(legendX + 16, rowY + 17, 6, 0, Math.PI * 2);
      ctx.fill();

      // Etiqueta del nivel
      ctx.fillStyle = '#1a2138';
      ctx.font = 'bold 13px Montserrat, Arial, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(slice.label, legendX + 30, rowY + 21);

      // Cantidad y porcentaje alineados a la derecha
      const pctText = `${slice.percentage.toFixed(1).replace(/\.0$/, '')} %`;
      ctx.fillStyle = '#6b7c85';
      ctx.font = '12px Montserrat, Arial, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(pctText, legendX + legendW - 12, rowY + 21);

      ctx.fillStyle = '#1a2138';
      ctx.font = 'bold 13px Montserrat, Arial, sans-serif';
      ctx.fillText(`${slice.count}`, legendX + legendW - 64, rowY + 21);

      ctx.textAlign = 'left';
      rowY += rowH;
    });

    const link = document.createElement('a');
    link.href = exportCanvas.toDataURL('image/png');
    link.download = `grafica_coevaluacion_${yearSlug}.png`;
    link.click();
  }

  private buildChartData(): void {
    if (!this.report) {
      return;
    }

    this.totalTeachers = this.report.bySchool.reduce((acc, s) => acc + (s.nTeachers || 0), 0);
    this.totalCompleted = this.report.byLevel.reduce((acc, g) => acc + (g.count || 0), 0);

    this.slices = this.report.byLevel.map((group) => {
      const count = group.count || 0;
      const percentage =
        this.totalCompleted > 0 ? Math.round((count / this.totalCompleted) * 1000) / 10 : 0;
      return {
        code: group.code,
        label: this.shortLevel(group.label),
        count,
        percentage,
        color: LEVEL_COLORS[group.code] || '#6b7c85',
      };
    });

    this.pieChartLabels = this.slices.map((s) => s.label);
    this.pieChartData = this.slices.map((s) => s.count);
    this.pieChartColors = [
      {
        backgroundColor: this.slices.map((s) => s.color),
        borderColor: '#ffffff',
        borderWidth: 2,
      },
    ];

    const total = this.totalCompleted;
    this.pieChartOptions = {
      responsive: true,
      maintainAspectRatio: false,
      tooltips: {
        callbacks: {
          label: (tooltipItem: ChartTooltipItem, data: ChartData) => {
            const idx = tooltipItem.index || 0;
            const label = data.labels ? String(data.labels[idx]) : '';
            const raw =
              data.datasets && data.datasets[0] && data.datasets[0].data
                ? Number(data.datasets[0].data[idx]) || 0
                : 0;
            const pct = total > 0 ? ((raw / total) * 100).toFixed(1) : '0.0';
            const noun = raw === 1 ? 'docente' : 'docentes';
            return `${label}: ${raw} ${noun} (${pct} %)`;
          },
        },
      },
    };
  }

  private shortLevel(label: string): string {
    if (!label) {
      return '';
    }
    const short = label
      .replace(/\s*\([^)]*\)\s*/g, '')
      .replace(/^Docente\s+(?:HQS|en)\s+/i, '')
      .replace(/^con\s+/i, '')
      .trim();
    return short.charAt(0).toUpperCase() + short.slice(1).toLowerCase();
  }
}
