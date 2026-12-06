import { UntypedFormGroup, UntypedFormControl, Validators } from '@angular/forms';
import {
  CYRILLIC_PATTERN,
  NUMBER_PATTERN,
} from './components/reactive-input/_shared/validation-patterns';
import { EMAIL_PATTERN } from '../../_components/form-components/shared/constant/validation-patterns-list';
import { AddressForm } from './abstract-address-form';
import { DOCUMENT_TYPE } from './components/form/identity-card/document-type-values';
import { USER_TYPE } from 'src/app/_helpers/convention/user-type';
import { CustomToastrService } from 'src/app/services/helper/custom-toastr.service';
import { FORM_MODALITY } from './abstract-form-mode';

export abstract class UserForm extends AddressForm {
  public nameMessage = `Nombre inválido. Debes agregar solo letras en este campo`;
  public lastNameMessage = `Apellido inválido. Debes agregar solo letras en este campo`;
  public emailMessage = `El correo electrónico no corresponde a un formato correcto`;
  public phoneMessage = `Número telefónico inválido, ingrese sólo números`;

  public form: UntypedFormGroup;
  public formModality = FORM_MODALITY;

  public mode: string; // <-- Save the mode when change
  public role: string; // <-- Save the default role id
  public previousData: any; // <-- To back up previous data
  public showProgress = false;


  constructor(  ) {
    super();
    this.form = new UntypedFormGroup({
      ...this.addressForm.controls,
      name: new UntypedFormControl(),
      email: new UntypedFormControl(null, [
        Validators.required,
        Validators.pattern(EMAIL_PATTERN),
      ]),
      password: new UntypedFormControl(null, [
        Validators.required,
        Validators.minLength(8),
        Validators.maxLength(8),
      ]),
      role: new UntypedFormControl(null, [Validators.required]),
      status: new UntypedFormControl('1', [Validators.required]),
    });
  }

  public patchCardType(type: string): void {
    switch (type) {
      case DOCUMENT_TYPE.VENEZUELAN.LABEL:
        this.form.controls.cardType.setValue(DOCUMENT_TYPE.VENEZUELAN.VALUE);
        break;
      case DOCUMENT_TYPE.RIF.LABEL:
        this.form.controls.cardType.setValue(DOCUMENT_TYPE.RIF.VALUE);
        break;

      case DOCUMENT_TYPE.PASSPORT.LABEL:
        this.form.controls.cardType.setValue(DOCUMENT_TYPE.PASSPORT.VALUE);
        break;
    }
  }

  public showErrorMessage( error: any, toast: CustomToastrService ): void {

    if (error.error.cardId) {
      if (String(error.error.cardId[0].status) === '5') {
         toast.error(
           'Error de indentidad',
           'El documento de identidad ya esta registrado'
         );
      }
    }

    if (error.error.email) {
      if (String(error.error.email[0].status) === '5') {
          toast.error(
            'Datos duplicados',
            'El correo que se intenta registra ya existe.'
          );
      }
    }

  }
}

export abstract class UserAdminForm extends UserForm {
  public functionMessage = `Dato inválido, agrega sólo letras`;

  constructor() {
    super();
    // -- Add attr admin --
    this.form = new UntypedFormGroup({
      ...this.form.controls,
      firstName: new UntypedFormControl(null, [
        Validators.required,
        Validators.pattern(CYRILLIC_PATTERN),
      ]),
      lastName: new UntypedFormControl(null, [
        Validators.required,
        Validators.pattern(CYRILLIC_PATTERN),
      ]),
      cardType: new UntypedFormControl('1', [Validators.required]),
      cardId: new UntypedFormControl(null), // <-- Other component update the validation
      phone: new UntypedFormControl(null, [
        Validators.required,
        Validators.pattern(NUMBER_PATTERN),
      ]),
      function: new UntypedFormControl(null, [
        Validators.required,
        Validators.pattern(CYRILLIC_PATTERN),
      ]),
      userType: new UntypedFormControl( USER_TYPE.ADMIN.VALUE ),
    });
  }
}

export abstract class UserCoordinatorForm extends UserForm {
  constructor() {
    super();
  }
}

export abstract class UserSponsorForm extends UserForm {
  constructor() {
    super();
  }
}

export abstract class UserSchoolForm extends UserForm {
  constructor() {
    super();
  }
}
