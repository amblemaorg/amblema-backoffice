import { BaseForm } from './base-form';
import { UntypedFormControl } from '@angular/forms';
import { Directive } from '@angular/core';

@Directive()
export abstract class DetailsForm extends BaseForm {
    constructor(who?: string) {
        super(who);
        // New data related
        this.form.addControl('lastName', new UntypedFormControl());
        this.form.addControl('cardType', new UntypedFormControl());
        this.form.addControl('cardId', new UntypedFormControl());
    }
}
