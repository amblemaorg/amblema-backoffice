import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  NbCardModule,
  NbButtonModule,
  NbIconModule,
  NbRadioModule,
  NbSpinnerModule,
} from '@nebular/theme';
import { NgSelectModule } from '@ng-select/ng-select';

import { CoordinatorEvaluationReportRoutingModule } from './coordinator-evaluation-report-routing.module';
import { CoordinatorEvaluationReportComponent } from './coordinator-evaluation-report.component';

@NgModule({
  declarations: [CoordinatorEvaluationReportComponent],
  imports: [
    CommonModule,
    FormsModule,
    NbCardModule,
    NbButtonModule,
    NbIconModule,
    NbRadioModule,
    NbSpinnerModule,
    NgSelectModule,
    CoordinatorEvaluationReportRoutingModule,
  ],
})
export class CoordinatorEvaluationReportModule {}
