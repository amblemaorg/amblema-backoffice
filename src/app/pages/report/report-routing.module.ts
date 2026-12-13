import { NgModule } from "@angular/core";
import { Routes, RouterModule } from "@angular/router";

const routes: Routes = [
  {
    path: "diagnostic-report",
    loadChildren: () =>
      import("./diagnostic-report/diagnostic-report.module").then(
        (m) => m.DiagnosticReportModule
      ),
  },
  {
    path: "peca-report",
    loadChildren: () =>
      import("./peca-report/peca-report.module").then(
        (m) => m.PecaReportModule
      ),
  },
  {
    path: "sponsor-report",
    loadChildren: () =>
      import("./sponsor-report/sponsor-report.module").then(
        (m) => m.SponsorReportModule
      ),
  },
  {
    path: "coordinator-report",
    loadChildren: () =>
      import("./coordinator-report/coordinator-report.module").then(
        (m) => m.CoordinatorReportModule
      ),
  },
  {
    path: "school-report",
    loadChildren: () =>
      import("./school-report/school-report.module").then(
        (m) => m.SchoolReportModule
      ),
  },
  {
    path: "teacher-report",
    loadChildren: () =>
      import("./teacher-report/teacher-report.module").then(
        (m) => m.TeacherReportModule
      ),
  },
  {
    path: "coevaluation-report",
    loadChildren: () =>
      import("./coevaluation-report/coevaluation-report.module").then(
        (m) => m.CoevaluationReportModule
      ),
  },
  {
    path: "coordinator-evaluation-report",
    loadChildren: () =>
      import(
        "./coordinator-evaluation-report/coordinator-evaluation-report.module"
      ).then((m) => m.CoordinatorEvaluationReportModule),
  },
  {
    path: "hqs-award-report",
    loadChildren: () =>
      import("./hqs-award-report/hqs-award-report.module").then(
        (m) => m.HqsAwardReportModule
      ),
  },
  {
    path: "math-olympics-report",
    loadChildren: () =>
      import("./math-olympics-report/math-olympics-report.module").then(
        (m) => m.MathOlympicsReportModule
      ),
  },
  
  /**
   * Graphics report module
   */

  {
    path: "enrolled-schools-report",
    loadChildren: () =>
      import(
        "./graphics-report/enrolled-schools-report/enrolled-schools-report.module"
      ).then((m) => m.EnrolledSchoolsReportModule),
  },
  {
    path: "sponsor-status",
    loadChildren: () =>
      import("./graphics-report/sponsor-status/sponsor-status.module").then(
        (m) => m.SponsorStatusModule
      ),
  },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class ReportRoutingModule { }
