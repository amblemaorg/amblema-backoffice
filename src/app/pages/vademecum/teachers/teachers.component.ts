import { DatePipe } from '@angular/common';
import { Component, Inject, LOCALE_ID, OnDestroy, OnInit } from '@angular/core';
import { Subject } from 'rxjs';
import { debounceTime, takeUntil } from 'rxjs/operators';
import { SortHelper } from 'src/app/_helpers/sort.helper';
import { SchoolYearEnrolled } from 'src/app/_models/_enrolled/school-year.model';
import { SchoolUser } from 'src/app/_models/user/school.model';
import {
  TeacherAccessFilters,
  TeacherAccessOrigin,
  TeacherAccessRecord,
} from 'src/app/_models/vademecum/teacher-access.model';
import { CustomToastrService } from 'src/app/services/helper/custom-toastr.service';
import { SchoolYearService } from 'src/app/services/school-year.service';
import { SchoolUserService } from 'src/app/services/user/school-user.service';
import {
  VademecumServerSource,
  VademecumTableSources,
  vademecumTableSettings,
} from '../_shared/vademecum-table';

function escapeHtml(value: string): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function teacherHtml(row: TeacherAccessRecord): string {
  const name = `${row.firstName || ''} ${row.lastName || ''}`.trim() || row.email;
  return `${escapeHtml(name)}<br><small>${escapeHtml(row.email)}</small>`;
}

const EMPTY_FILTERS: TeacherAccessFilters = {
  schoolYearId: null,
  origin: null,
  schoolId: null,
  q: '',
};

/** Vademécum › Docentes con acceso: padrón de matrícula PECA + externos autorizados por año escolar. */
@Component({
  selector: 'app-vademecum-teachers',
  templateUrl: './teachers.component.html',
  styleUrls: ['./teachers.component.scss'],
})
export class TeachersComponent implements OnInit, OnDestroy {
  private readonly destroy$ = new Subject<void>();
  private readonly search$ = new Subject<void>();

  filters: TeacherAccessFilters = { ...EMPTY_FILTERS };
  schoolYears: SchoolYearEnrolled[] = [];
  schools: SchoolUser[] = [];

  teachersSource: VademecumServerSource;
  readonly teachersSettings: any;

  constructor(
    private tableSources: VademecumTableSources,
    private schoolYearService: SchoolYearService,
    private schoolUserService: SchoolUserService,
    private toastr: CustomToastrService,
    @Inject(LOCALE_ID) private locale: string,
  ) {
    const datePipe = new DatePipe(this.locale);
    const fmt = (value: string | null) => (value ? datePipe.transform(value, 'dd/MM/yyyy HH:mm') : '—');

    this.teachersSettings = vademecumTableSettings(
      {
        teacher: {
          title: 'Docente',
          type: 'html',
          valuePrepareFunction: (_: any, row: TeacherAccessRecord) => teacherHtml(row),
        },
        cardId: {
          title: 'Cédula',
          valuePrepareFunction: (value: string | null) => value || '—',
        },
        origin: {
          title: 'Tipo',
          valuePrepareFunction: (value: TeacherAccessOrigin) => (value === 'external' ? 'Externo' : 'Docente'),
        },
        schools: {
          title: 'Escuela',
          valuePrepareFunction: (_: any, row: TeacherAccessRecord) =>
            row.schools.map((school) => school.name).join(', ') || '—',
        },
        lastLoginAt: {
          title: 'Último acceso',
          valuePrepareFunction: fmt,
        },
      },
      [],
      true,
    );

    this.teachersSource = this.tableSources.create('teachers', this.queryParams());
    this.teachersSource.loadError$.pipe(takeUntil(this.destroy$)).subscribe(() =>
      this.toastr.error('Error', 'No se pudo cargar la lista de docentes con acceso.'),
    );
  }

  ngOnInit(): void {
    this.search$.pipe(debounceTime(350), takeUntil(this.destroy$)).subscribe(() => this.reload());
    this.loadCatalogs();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  get hasFilters(): boolean {
    return !!(this.filters.schoolYearId || this.filters.origin || this.filters.schoolId || this.filters.q.trim());
  }

  onFilterChange(): void {
    this.reload();
  }

  onOriginChange(origin: TeacherAccessOrigin | null): void {
    this.filters.origin = origin;
    if (origin === 'external') {
      this.filters.schoolId = null;
    }
    this.reload();
  }

  onSearch(): void {
    this.search$.next();
  }

  clearFilters(): void {
    this.filters = { ...EMPTY_FILTERS };
    this.reload();
  }

  private queryParams(): { [key: string]: any } {
    return {
      schoolYearId: this.filters.schoolYearId,
      origin: this.filters.origin,
      schoolId: this.filters.schoolId,
      q: this.filters.q.trim(),
    };
  }

  private reload(): void {
    this.teachersSource.setFilters(this.queryParams());
  }

  private loadCatalogs(): void {
    this.schoolYearService
      .getSchoolYears()
      .pipe(takeUntil(this.destroy$))
      .subscribe(
        (years) => (this.schoolYears = SortHelper.schoolYearsDesc(years as SchoolYearEnrolled[])),
        () => this.toastr.error('Error', 'No se pudieron cargar los años escolares.'),
      );
    this.schoolUserService
      .getSchoolUsers('id,name')
      .pipe(takeUntil(this.destroy$))
      .subscribe(
        (schools) => (this.schools = SortHelper.byName(schools || [])),
        () => this.toastr.error('Error', 'No se pudieron cargar las escuelas.'),
      );
  }
}
