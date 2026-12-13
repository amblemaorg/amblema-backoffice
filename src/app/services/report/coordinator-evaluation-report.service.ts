import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from 'src/environments/environment';
import {
  CoordinatorEvaluationReport,
  CoordinatorEvaluationStatus,
} from 'src/app/_models/report/coordinator-evaluation-report.model';

@Injectable({
  providedIn: 'root',
})
export class CoordinatorEvaluationReportService {
  private readonly ENDPOINT = 'statistics/coordinatorevaluationsreport';

  constructor(private httpClient: HttpClient) {}

  getReport(
    schoolYearId: string,
    filters?: {
      schoolId?: string | null;
      stateId?: string | null;
      coordinatorId?: string | null;
      status?: CoordinatorEvaluationStatus | null;
    }
  ): Observable<CoordinatorEvaluationReport> {
    let params = new HttpParams();
    if (filters) {
      if (filters.schoolId) {
        params = params.set('schoolId', filters.schoolId);
      }
      if (filters.stateId) {
        params = params.set('stateId', filters.stateId);
      }
      if (filters.coordinatorId) {
        params = params.set('coordinatorId', filters.coordinatorId);
      }
      if (filters.status) {
        params = params.set('status', filters.status);
      }
    }
    return this.httpClient.get<CoordinatorEvaluationReport>(
      `${environment.api}${this.ENDPOINT}/${schoolYearId}`,
      { params }
    );
  }
}
