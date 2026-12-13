import { Component, OnInit, OnDestroy } from '@angular/core';
import { Observable, Subscription } from 'rxjs';
import { map } from 'rxjs/operators';
import { Select, Store } from '@ngxs/store';

import { CoordinatorEvaluationReportService } from 'src/app/services/report/coordinator-evaluation-report.service';
import { CustomToastrService } from 'src/app/services/helper/custom-toastr.service';
import {
  SchoolYearEnrolledState,
  GetSchoolYearsEnrolled,
} from 'src/app/store/_enrolled/school-year-enrolled.action';
import { SchoolUserState, GetSchoolUsersCompact } from 'src/app/store/user/school-user.action';
import {
  CoordinatorUserState,
  GetCoordinatorUsersCompact,
} from 'src/app/store/user/coordinator-user.action';
import { SchoolYearEnrolled } from 'src/app/_models/_enrolled/school-year.model';
import { SchoolUser } from 'src/app/_models/user/school.model';
import { CoordinatorUser } from 'src/app/_models/user/coordinator-user.model';
import { State } from 'src/app/_models/state.model';
import { StateService } from 'src/app/services/state.service';
import { SortHelper } from 'src/app/_helpers/sort.helper';
import {
  CoordinatorEvaluationExportScope,
  CoordinatorEvaluationReport,
  CoordinatorEvaluationStatus,
} from 'src/app/_models/report/coordinator-evaluation-report.model';
import { CoordinatorEvaluationReportExport } from './coordinator-evaluation-report-export.service';

interface StatusOption {
  value: CoordinatorEvaluationStatus;
  label: string;
}

@Component({
  selector: 'app-coordinator-evaluation-report',
  templateUrl: './coordinator-evaluation-report.component.html',
  styleUrls: ['./coordinator-evaluation-report.component.scss'],
  providers: [CoordinatorEvaluationReportExport],
})
export class CoordinatorEvaluationReportComponent implements OnInit, OnDestroy {
  @Select(SchoolYearEnrolledState.schoolYearsEnrolled)
  private schoolYears$: Observable<SchoolYearEnrolled[]>;
  @Select(SchoolUserState.schoolUsersCompact)
  schools$: Observable<SchoolUser[]>;
  @Select(CoordinatorUserState.coordinatorUsersCompact)
  coordinators$: Observable<CoordinatorUser[]>;

  schoolYearOptions$: Observable<SchoolYearEnrolled[]>;

  selectedSchoolYear: SchoolYearEnrolled | null = null;
  selectedStates: State[] = [];
  selectedSchool: SchoolUser | null = null;
  selectedCoordinator: CoordinatorUser | null = null;
  selectedStatus: StatusOption | null = null;

  states: State[] = [];
  readonly statusOptions: StatusOption[] = [
    { value: 'completed', label: 'Completada' },
    { value: 'not_started', label: 'Pendiente' },
  ];

  report: CoordinatorEvaluationReport | null = null;
  appliedFiltersLabel = '';
  loading = false;
  exporting = false;
  exportScope: CoordinatorEvaluationExportScope = 'filters';
  exportingFormat: 'pdf' | 'xlsx' | null = null;

  private subscription: Subscription;
  private statesSubscription: Subscription;

  constructor(
    private store: Store,
    private reportService: CoordinatorEvaluationReportService,
    private stateService: StateService,
    private exporter: CoordinatorEvaluationReportExport,
    private toastr: CustomToastrService
  ) {}

  ngOnInit(): void {
    this.schoolYearOptions$ = this.schoolYears$.pipe(
      map((schoolYears) => schoolYears && SortHelper.schoolYearsDesc(schoolYears))
    );
    this.store.dispatch(new GetSchoolYearsEnrolled());
    this.store.dispatch(new GetSchoolUsersCompact());
    this.store.dispatch(new GetCoordinatorUsersCompact());
    this.statesSubscription = this.stateService.getState().subscribe(
      (response) => (this.states = response.records || []),
      () => this.toastr.error('Error', 'No se pudieron cargar los estados')
    );
  }

  ngOnDestroy(): void {
    if (this.subscription) {
      this.subscription.unsubscribe();
    }
    if (this.statesSubscription) {
      this.statesSubscription.unsubscribe();
    }
  }

  onSearch(): void {
    if (!this.selectedSchoolYear || this.loading || this.exporting) {
      return;
    }
    this.loading = true;
    this.report = null;
    if (this.subscription) {
      this.subscription.unsubscribe();
    }
    const filtersLabelSnapshot = this.buildFiltersLabel();
    this.subscription = this.reportService
      .getReport(this.selectedSchoolYear.id, {
        schoolId: this.selectedSchool ? this.selectedSchool.id : null,
        stateId: this.selectedStateIds(),
        coordinatorId: this.selectedCoordinator ? this.selectedCoordinator.id : null,
        status: this.selectedStatus ? this.selectedStatus.value : null,
      })
      .subscribe(
        (report) => {
          this.loading = false;
          this.report = report;
          this.appliedFiltersLabel = filtersLabelSnapshot;
          if (!report.records || !report.records.length) {
            this.toastr.info(
              'Sin resultados',
              'No hay evaluaciones ni escuelas para los filtros seleccionados'
            );
          }
        },
        (err) => {
          this.loading = false;
          const msg = (err && err.error && err.error.message) || 'No se pudo consultar el reporte';
          this.toastr.error('Error', msg);
        }
      );
  }

  hasData(report: CoordinatorEvaluationReport | null): boolean {
    return Boolean(report && report.records && report.records.length);
  }

  private selectedStateIds(): string | null {
    return this.selectedStates && this.selectedStates.length
      ? this.selectedStates.map((s) => s.id).join(',')
      : null;
  }

  private buildFiltersLabel(): string {
    let stateLabel = 'Todos los estados';
    if (this.selectedStates && this.selectedStates.length === 1) {
      stateLabel = this.selectedStates[0].name;
    } else if (this.selectedStates && this.selectedStates.length > 1) {
      stateLabel = this.selectedStates.map((s) => s.name).join(', ');
    }
    const parts = [
      stateLabel,
      this.selectedSchool ? this.selectedSchool.name : 'Todas las escuelas',
      this.selectedCoordinator ? this.selectedCoordinator.name : 'Todos los coordinadores',
      this.selectedStatus ? this.selectedStatus.label : 'Todos los estatus',
    ];
    return parts.join(' · ');
  }

  formatNum(value: number | null | undefined): string {
    if (value === null || value === undefined) {
      return '—';
    }
    return Number.isInteger(value) ? `${value}` : value.toFixed(2).replace(/\.?0+$/, '');
  }

  get scaleNote(): string {
    const opts = (this.report && this.report.instrument && this.report.instrument.options) || [];
    const scaleParts = opts.length
      ? opts.map((o) => `${o.label} = ${this.formatNum(o.score).replace('.', ',')}`).join(' · ')
      : 'Siempre = 25 · Con frecuencia = 16,67 · Pocas veces = 8,33 · Nunca = 0';
    return `Escala (25 pts por pregunta, base 100): ${scaleParts}.`;
  }

  onExport(format: 'pdf' | 'xlsx'): void {
    if (!this.hasData(this.report) || this.exporting) {
      return;
    }
    const scope = this.exportScope;
    const baseReport = this.report as CoordinatorEvaluationReport;
    this.exporting = true;
    this.exportingFormat = format;

    const release = () => {
      setTimeout(() => {
        this.exporting = false;
        this.exportingFormat = null;
      }, 800);
    };

    const runExport = (data: CoordinatorEvaluationReport, label: string) => {
      if (!data.records || !data.records.length) {
        this.toastr.info('Sin resultados', 'No hay registros para exportar');
        release();
        return;
      }
      const task =
        format === 'pdf'
          ? this.exporter.toPdf(data, label, scope)
          : this.exporter.toExcel(data, label, scope);
      task
        .catch(() => this.toastr.error('Error', 'No se pudo generar el archivo'))
        .then(release);
    };

    if (scope === 'filters') {
      runExport(baseReport, this.appliedFiltersLabel || this.buildFiltersLabel());
      return;
    }

    const label =
      scope === 'byState'
        ? 'Todas las escuelas del período (agrupadas por estado)'
        : 'Todas las escuelas del período';
    this.reportService.getReport(baseReport.schoolYear.id).subscribe(
      (fullReport) => runExport(fullReport, label),
      () => {
        this.toastr.error('Error', 'No se pudo consultar el reporte completo para exportar');
        release();
      }
    );
  }
}
