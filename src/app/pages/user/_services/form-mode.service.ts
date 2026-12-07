import { Injectable, OnInit } from '@angular/core';
import { Observable, Subject, BehaviorSubject, of } from 'rxjs';

@Injectable({
  providedIn: 'root',
})
export class FormModeService {
  private mode$: BehaviorSubject<any> = new BehaviorSubject({
    label: 'Registrar',
    value: '1',
  });

  // '1' || '2' always evaluated to '1' (TS 5.6+ rejects it as TS2872); same default.
  setMode(value = '1') {
    this.mode$.next({
      label: value === '1' ? 'Registrar' : 'Editar',
      value,
    });
  }

  getMode(): Observable<any> {
    return of(this.mode$.value);
  }
}
