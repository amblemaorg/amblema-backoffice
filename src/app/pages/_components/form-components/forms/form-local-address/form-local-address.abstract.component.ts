import { Component, Input } from "@angular/core";
import { AbstractControl, UntypedFormControl } from "@angular/forms";
@Component({
    template: "",
    standalone: false
})
export abstract class FormLocalAddressAbstractComponent {
  /** inputs */
  @Input() public state: AbstractControl | null = new UntypedFormControl(null);
  @Input() public municipality: AbstractControl | null = new UntypedFormControl(null);
  @Input() public address: AbstractControl | null = new UntypedFormControl("");
  @Input() public submitted: boolean | null = false;
}
