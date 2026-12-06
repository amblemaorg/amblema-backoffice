import { UntypedFormGroup, UntypedFormControl, Validators } from '@angular/forms';

export abstract class AddressForm {
  public addressForm: UntypedFormGroup = new UntypedFormGroup({
    addressState: new UntypedFormControl(null, [Validators.required]),
    addressMunicipality: new UntypedFormControl(null, [Validators.required]),
    address: new UntypedFormControl(null, [Validators.required]),
  });
}
