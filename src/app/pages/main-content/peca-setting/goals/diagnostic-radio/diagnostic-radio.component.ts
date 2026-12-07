import { Component } from '@angular/core';

@Component({
    selector: 'app-diagnostic-radio',
    templateUrl: './diagnostic-radio.component.html',
    styleUrls: ['./diagnostic-radio.component.scss'],
    standalone: false
})
export class DiagnosticRadioComponent {

  options = [
    { value: '1', label: 'Diagnóstico de lectura' },
    { value: '2', label: 'Diagnóstico de multiplicación' },
    { value: '3', label: 'Diagnósticos de razonamiento Lógico - Matemático' },
  ];
  option = this.options[0].value;

  constructor() { }

}
