import { Input, Output, EventEmitter, OnChanges, Directive } from '@angular/core';
import { MESSAGES } from '../../_components/form-components/shared/constant/validation-messages-list';
import { ACTION } from '../../../_helpers/text-content/text-crud';
import { UntypedFormGroup, UntypedFormControl, Validators } from '@angular/forms';

@Directive()
export abstract class BaseForm implements OnChanges {

    /**
     * NOTE: Create a function to clear the form and
     * add values to selects
     */

    // General form
    form: UntypedFormGroup = new UntypedFormGroup({
        firstName: new UntypedFormControl(),
        name: new UntypedFormControl(),
        email: new UntypedFormControl(),
        phone: new UntypedFormControl(),
        password: new UntypedFormControl(),
        status: new UntypedFormControl(),
        addressState: new UntypedFormControl(),
        addressMunicipality: new UntypedFormControl(),
        address: new UntypedFormControl('', [Validators.required]) // Custom control
    });

    // Behavior form
    @Input() ID: string | null = null;
    @Input() MODE: string | null = ACTION.CREATE;
    @Output() edit = new EventEmitter<any>();
    @Output() create = new EventEmitter<any>();

    readonly ACTION = ACTION; // To actions
    readonly MESSAGES = MESSAGES; // <-- To customer inputs

    title = '';
    who = ''; // <-- Title modal who
    submitted = false;

    constructor(who?: string) { this.who = who ? who : 'Usuario'; }

    // To change the title mode
    ngOnChanges(): void {
        if (this.MODE === ACTION.EDIT) {
            this.title = `Editar ${this.who}`;
        } else if (this.MODE === ACTION.CREATE) {
            this.title = `Registrar ${this.who}`;
 }
    }
}
