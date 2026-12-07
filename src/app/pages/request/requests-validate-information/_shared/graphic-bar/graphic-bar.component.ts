import { Component, OnInit, Input } from '@angular/core';
import { ChartConfiguration, ChartDataset, ChartType } from 'chart.js';

/** Bar colour used when a dataset brings none (chart.js 2 "colors" input before). */
const DEFAULT_BAR_COLOR = '#2c819a';

@Component({
    selector: 'app-graphic-bar',
    templateUrl: './graphic-bar.component.html',
    styleUrls: ['./graphic-bar.component.scss'],
    standalone: false
})
export class GraphicBarComponent implements OnInit {
  // -- Init data
  @Input() public barChartData: ChartDataset<'bar'>[] = [
    { data: [65, 59, 80, 81, 56, 55, 40], label: 'Series A', backgroundColor: 'red' },
  ];

  // -- Label X
  @Input() public barChartLabels: string[] = [
    '2006',
    '2007',
    '2008',
    '2009',
    '2010',
    '2011',
    '2012',
  ];

  // -- General options
  public barChartOptions: ChartConfiguration<'bar'>['options'] = {
    responsive: true,
    // chart.js 2 printed ticks as "5000" whatever the browser locale; chart.js 3 uses Intl.
    locale: 'en-US',
    scales: { x: {}, y: { ticks: { format: { useGrouping: false } } } },
  };

  public barChartType: ChartType = 'bar';
  public barChartLegend = true;

  constructor() {}

  async ngOnInit() {
    // chart.js 3 has no "colors" input: apply the default colour to each dataset without one.
    this.barChartData.forEach((dataset) => {
      if (!dataset.backgroundColor) {
        dataset.backgroundColor = DEFAULT_BAR_COLOR;
      }
    });
  }
}
