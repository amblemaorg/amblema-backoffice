import { NgModule } from '@angular/core';
import { Routes, RouterModule } from '@angular/router';
import { CoordinatorEvaluationReportComponent } from './coordinator-evaluation-report.component';

const routes: Routes = [
  {
    path: '',
    component: CoordinatorEvaluationReportComponent,
  },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class CoordinatorEvaluationReportRoutingModule {}
