import { Input, Directive } from '@angular/core';
import { AbstractControl, UntypedFormControl } from '@angular/forms';

@Directive()
export abstract class AbstractReactiveSelect {
  @Input() control: AbstractControl | null = new UntypedFormControl();
}
