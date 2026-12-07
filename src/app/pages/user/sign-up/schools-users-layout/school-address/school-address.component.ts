import { Component, Input } from '@angular/core';
import { AbstractControl, UntypedFormControl } from '@angular/forms';
import { FormLocalAddressAbstractComponent } from 'src/app/pages/_components/form-components/forms/form-local-address/form-local-address.abstract.component';
@Component({
    selector: 'app-school-address',
    templateUrl: './school-address.component.html',
    styles: [
        `
      .button-left {
        border-radius: 0 !important;
        border-top-left-radius: 0.25rem !important;
        border-bottom-left-radius: 0.25rem !important;
      }

      .button-right {
        border-radius: 0 !important;
        border-top-right-radius: 0.25rem !important;
        border-bottom-right-radius: 0.25rem !important;
      }
    `,
    ],
    standalone: false
})

export class SchooladdressComponent extends FormLocalAddressAbstractComponent {
  @Input() addressCity: AbstractControl | null = new UntypedFormControl();
  @Input() addressZoneType: AbstractControl | null = new UntypedFormControl();
  @Input() addressZone: AbstractControl | null = new UntypedFormControl();

  zoneType = [
    { value: '1', label: 'Sector' },
    { value: '2', label: 'Barrio' },
    { value: '3', label: 'Caserio' },
  ];
}
