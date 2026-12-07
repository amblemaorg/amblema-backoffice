import { Component, OnInit } from '@angular/core';
import { AbstractReactiveSelect } from './abstract-reactive-select';
import { Validators } from '@angular/forms';

@Component({
    selector: 'app-select-tag',
    template: `
    <div class="form-group">
      <label for="tag" class="label">Etiqueta</label>
      <select
        name="tag"
        id="tag"
        [formControl]="control"
        class="form-control form-group"
        (change)="onChange($event.target.value)">
        @for (item of tags; track item) {
          <option [value]="item.value">{{ item.label }}</option>
        }
      </select>
      <app-reactive-validation [validationErrors]="validationErrors"></app-reactive-validation>
    </div>
    `,
    styles: [],
    standalone: false
})
export class SelectTagComponent extends AbstractReactiveSelect implements OnInit {
  readonly tags = [
    { value: 'Ambiente', label: 'Ambiente' },
    { value: 'Lectura', label: 'Lectura' },
    { value: 'Matemáticas', label: 'Matemáticas' },
    { value: 'Otra', label: 'Otra' },
  ];

  constructor() {
    super();
  }

  ngOnInit() {
    this.control.setValidators([Validators.required]);
    this.control.setValue(this.tags[0].value);
  }

}
