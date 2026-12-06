import { UntypedFormGroup, UntypedFormControl, Validators } from '@angular/forms';
import { ACTION } from '../../../../_helpers/text-content/text-crud';
import { Input, Directive } from '@angular/core';


@Directive()
export abstract class AbtractStepForm {

    // General form
    form: UntypedFormGroup = new UntypedFormGroup({
        name: new UntypedFormControl('', [Validators.required, Validators.maxLength(60)]),
        title: new UntypedFormControl('', [Validators.required, Validators.maxLength(140)]),
        description: new UntypedFormControl('', [Validators.required, Validators.maxLength(2800)])
    });

    ACTION = ACTION;

    // Behavior form
    @Input() MODE: string | null = ACTION.CREATE;
}
