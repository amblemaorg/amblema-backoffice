import { Component, OnInit, Input } from '@angular/core';
import { ChartConfiguration, ChartDataset, ChartType } from 'chart.js';
import { ChartAverage } from '../../_model/average-graph.model';

@Component({
    selector: 'app-quarterly-graph',
    templateUrl: './quarterly-graph.component.html',
    styleUrls: ['./quarterly-graph.component.scss'],
    standalone: false
})
export class QuarterlyGraphComponent implements OnInit {
  @Input() legendy: string | null = 'Eje Y';
  @Input() title: string | null = 'Gráfico';
  @Input() data: ChartAverage[];

  constructor() {}
  /**
   * Data. Each series carries its own colours (chart.js 3 has no separate colours input).
   */
  public lineChartData: ChartDataset<'line'>[] = [];

  /**
   * Labels
   */
  public lineChartLabels: string[][] = [
    ['Septiembre', 'Octubre', 'Noviembre'],
    ['Diciembre', 'Enero', 'Febrero'],
    ['Marzo', 'Abril', 'Mayo'],
    ['Junio', 'Julio', 'Agosto']
  ];

  /**
   * General options (chart.js 3 equivalents of the chart.js 2 ones used before).
   */
  public lineChartOptions: ChartConfiguration<'line'>['options'] = {
    responsive: true,
    // Fixed 2x backing store: the canvas size is fractional (733.5 px), so at devicePixelRatio 1
    // the browser resamples it and the text blurs. Supersampling keeps it sharp.
    devicePixelRatio: 2,
    // chart.js 2 printed ticks as "2.0" whatever the browser locale; chart.js 3 uses Intl.
    locale: 'en-US',
    plugins: {
      title: {
        display: true,
        font: { size: 20 },
        color: 'rgb(44, 129, 154)',
        padding: 30,
      },
      tooltip: {
        mode: 'nearest',
      },
    },
    elements: {
      line: {
        tension: 0,
      },
    },
    scales: {
      y: {
        stacked: false,
        ticks: { format: { useGrouping: false } },
        title: {
          display: true,
          text: this.legendy,
          font: { weight: 'bold' },
        },
      },
      x: {
        grid: {
          display: false,
          drawTicks: false,
        },
      },
    },
  };

  public lineChartLegend = true;
  public lineChartType: ChartType = 'line';

  async ngOnInit() {


    /**
     * Set legends and title
     */
    this.lineChartOptions.scales.y.title.text = this.legendy;
    this.lineChartOptions.plugins.title.text = this.title;

    // -- Set data --

    this.data.forEach( (value, key) => {

      // -- Random color (one Math.random call per series, as before) --
      const color: any = '#' + (0x1000000 + (Math.random()) * 0xffffff).toString(16).substr(1, 6);

      this.lineChartData.push({
        data: value.coordinates,
        label: `${value.academicPeriod[0]}-${value.academicPeriod[1]}`,
        fill: false,
        borderWidth: 2,
        backgroundColor: color,
        borderColor: color,
        // ng2-charts 2 painted the points with the series colour too.
        pointBackgroundColor: color,
        pointBorderColor: color,
      });

    });
  }
}
