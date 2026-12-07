import { Component, OnInit, OnDestroy, ChangeDetectorRef } from '@angular/core';
import { PDFReportMath } from './pdf-report-math.service';
import { DatePipe } from '@angular/common';
import { MathOlympicsReportService } from 'src/app/services/report/math-olympics-report.service';
import { Subscription } from 'rxjs';
import { SortHelper } from 'src/app/_helpers/sort.helper';

@Component({
    selector: 'app-math-olympics-report',
    templateUrl: './math-olympics-report.component.html',
    styleUrls: ['./math-olympics-report.component.scss'],
    providers: [PDFReportMath, DatePipe],
    standalone: false
})
export class MathOlympicsReportComponent implements OnInit, OnDestroy {
  public dateInitSelected: any = null;
  public dateEndSelected: any = null;

  public datesInit = new Array<any>();
  public datesEnd = new Array<any>();

  subscriptionService: Subscription;

  disabledBtn = false;


  public olympicsType = 'math';

  constructor(
    public cd: ChangeDetectorRef,
    public mathOlympicsReportService: MathOlympicsReportService,
    private generateReporte?: PDFReportMath
  ) { }

  public ngOnInit() {
    this.subscriptionService = this.mathOlympicsReportService
      .getSchoolYears()
      .subscribe((response) => {
        // Newest first; also used by the enrolled schools and sponsor status graphics
        this.datesInit = SortHelper.schoolYearsDesc(response);
        this.datesEnd = this.datesInit;
      });
  }

  async ngOnDestroy() {
    if (this.subscriptionService) {
      this.subscriptionService.unsubscribe();
    }
  }

  onGenerateReport() {
    this.disabledBtn = true;

    this.subscriptionService = this.mathOlympicsReportService
      .getMathOlympicsReport(this.dateInitSelected, this.dateEndSelected, this.olympicsType)
      .subscribe((response) => {
        const title = this.olympicsType === 'math'
          ? "Reporte de las olimpíadas de matemáticas"
          : "Reporte de las olimpíadas de lectura";

        this.generateReporte.generateMathOlympics(response, title, this.olympicsType);

        setTimeout(() => {
          this.disabledBtn = false;
          this.cd.detectChanges();
        }, 3500);
      }, () => this.disabledBtn = false);

  }

  public onChangeDateInit(event: any) {

    let position: any;

    this.datesInit.forEach((value, index) => {
      if (value.id === event) {
        position = index;
      }
    });

    // datesInit is newest first: end options are the start year and later ones
    this.datesEnd = this.datesInit.filter((value, index) => index <= position);

    if (!this.datesEnd.length) { this.dateEndSelected = null; }
  }
}
