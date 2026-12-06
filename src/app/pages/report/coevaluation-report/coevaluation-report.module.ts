import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  NbCardModule,
  NbButtonModule,
  NbDialogModule,
  NbIconModule,
  NbRadioModule,
  NbSpinnerModule,
  NbTabsetModule,
} from '@nebular/theme';
import { NgSelectModule } from '@ng-select/ng-select';
import { ChartsModule } from 'ng2-charts';

import { CoevaluationReportRoutingModule } from './coevaluation-report-routing.module';
import { CoevaluationReportComponent } from './coevaluation-report.component';
import { CoevaluationChartDialogComponent } from './coevaluation-chart-dialog/coevaluation-chart-dialog.component';

@NgModule({
  declarations: [CoevaluationReportComponent, CoevaluationChartDialogComponent],
  entryComponents: [CoevaluationChartDialogComponent],
  imports: [
    CommonModule,
    FormsModule,
    NbCardModule,
    NbButtonModule,
    NbDialogModule.forChild(),
    NbIconModule,
    NbRadioModule,
    NbSpinnerModule,
    NbTabsetModule,
    NgSelectModule,
    ChartsModule,
    CoevaluationReportRoutingModule,
  ],
})
export class CoevaluationReportModule {}
