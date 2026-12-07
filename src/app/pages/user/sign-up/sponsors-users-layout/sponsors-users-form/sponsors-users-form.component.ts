import {
  Component,
  OnDestroy,
  OnChanges,
  SimpleChanges,
  Input,
} from '@angular/core';
import { ValidationService } from 'src/app/pages/_components/form-components/shared/services/validation.service';
import { CustomToastrService } from 'src/app/services/helper/custom-toastr.service';
import { UntypedFormGroup, UntypedFormControl, Validators } from '@angular/forms';
import {
  VIDEO_PATTERN,
  NORMAL_TEXT_PATTERN,
  NUMBER_PATTERN,
  EMAIL_PATTERN,
} from 'src/app/pages/_components/form-components/shared/constant/validation-patterns-list';
import { Store, Select } from '@ngxs/store';
import { Subscription, Observable, of } from 'rxjs';
import { STATUS } from 'src/app/_helpers/convention/status';
import { SponsorUserService } from 'src/app/services/user/sponsor-user.service';
import { USER_TYPE } from 'src/app/_helpers/convention/user-type';
import {
  SetSponsorUser,
  UpdateSponsorUser,
  SponsorUserState,
} from 'src/app/store/user/sponsor-user.action';
import { HttpEvent, HttpEventType } from '@angular/common/http';
import { Role, DEVNAME_ROLE } from 'src/app/_models/permission.model';
import { RolesState } from 'src/app/store/role.action';
import { ACTION } from 'src/app/_helpers/text-content/text-crud';
import { take } from 'rxjs/operators';

@Component({
    selector: 'app-sponsors-users-form',
    templateUrl: './sponsors-users-form.component.html',
    standalone: false
})
export class SponsorsUsersFormComponent implements OnChanges, OnDestroy {
  @Input() mode: string;

  @Select(RolesState.roles) role$: Observable<Role[]>;
  @Select(SponsorUserState.sponsorUser) user$: Observable<any>;
  subscription: Subscription;

  backUpData: any;
  showProgress = false;
  submitted = false;
  idState;

  ACTION = ACTION;

  form: UntypedFormGroup = new UntypedFormGroup({
    // -- Normal data --
    name: new UntypedFormControl(null, [Validators.required]),
    email: new UntypedFormControl(null, [
      Validators.required,
      Validators.pattern(EMAIL_PATTERN),
    ]),
    password: new UntypedFormControl(null, [Validators.required]),
    userType: new UntypedFormControl(USER_TYPE.SPONSOR.VALUE),
    role: new UntypedFormControl(null, [Validators.required]),
    status: new UntypedFormControl(),

    // -- Company data --
    image: new UntypedFormControl(null),
    webSite: new UntypedFormControl('', [Validators.pattern(VIDEO_PATTERN)]),
    companyRif: new UntypedFormControl(null, [
      Validators.required,
      Validators.minLength(8),
      Validators.maxLength(9),
    ]),
    cardType: new UntypedFormControl('J'),
    companyType: new UntypedFormControl(null, [Validators.required]),
    companyOtherType: new UntypedFormControl(''),
    companyPhone: new UntypedFormControl(null, [
      Validators.required,
      Validators.pattern(NUMBER_PATTERN),
    ]),

    // -- Contact data --
    contactFirstName: new UntypedFormControl(null, [
      Validators.required,
      Validators.pattern(NORMAL_TEXT_PATTERN),
    ]),
    contactLastName: new UntypedFormControl(null, [
      Validators.required,
      Validators.pattern(NORMAL_TEXT_PATTERN),
    ]),
    contactEmail: new UntypedFormControl(null, [
      Validators.required,
      Validators.pattern(EMAIL_PATTERN),
    ]),
    contactPhone: new UntypedFormControl(null, [
      Validators.required,
      Validators.pattern(NUMBER_PATTERN),
    ]),

    // -- Address data --
    addressState: new UntypedFormControl(null, [Validators.required]),
    addressMunicipality: new UntypedFormControl(null, [Validators.required]),
    addressCity: new UntypedFormControl(null, [Validators.required]),
    address: new UntypedFormControl(null, [Validators.required]),
  });

  constructor(
    private validatorService: ValidationService,
    private toastr: CustomToastrService,
    private store: Store,
    private sponsorUserService: SponsorUserService
  ) {}

  ngOnDestroy(): void {
    if (this.subscription) {
      this.subscription.unsubscribe();
    }
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes.mode.currentValue === ACTION.CREATE) {
      // -- Default role --
      this.subscription = this.role$.subscribe((response) => {
        this.restar();

        this.form
          .get('password')
          .setValidators([
            Validators.required,
            Validators.minLength(8),
            Validators.maxLength(8),
          ]);
        this.form.get('password').updateValueAndValidity();

        response.find((value) => {
          if (value.devName === DEVNAME_ROLE.SPONSOR) {
            this.form.controls.role.setValue(value.id);
          }
        });
      });
    } else {
      this.subscription = this.user$.pipe().subscribe((response: any) => {
        this.backUpData = response;

        this.form.patchValue(response);

        this.form.controls.role.setValue(response.role.id);
        this.form.controls.addressState.setValue(response.addressState.id);
        this.idState = response.addressState;

        this.form.controls.addressMunicipality.setValue(
          response.addressMunicipality.id
        );
        this.form.get('password').clearValidators();
        this.form.get('password').updateValueAndValidity();
        this.form.updateValueAndValidity();

        this.form
          .get('companyRif')
          .setValidators([
            Validators.required,
            Validators.minLength(8),
            Validators.maxLength(9),
          ]);
        this.form.get('companyRif').updateValueAndValidity();

        this.form.controls.companyOtherType.setValue(
          this.form.controls.companyOtherType.value
            ? this.form.controls.companyOtherType.value
            : ''
        );

      });
    }
  }

  onSubmit() {
    this.submitted = true;

    if (this.form.valid) {
      const data: any = this.form.value;
      data.userType = USER_TYPE.SPONSOR.VALUE;
      delete data.cardType; // <-- Deleting this data prevents errors

      this.toastr.info('Guardando', 'Enviando información, espere...');
      this.showProgress = true;

      if (data.webSite === null) {
        data.webSite = '';
      }

      if (this.mode === ACTION.CREATE) {
        this.sponsorUserService.setSponsorUser(data).subscribe(
          (event: HttpEvent<any>) => {
            switch (event.type) {
              case HttpEventType.Response:
                this.store.dispatch(new SetSponsorUser(event.body));
                this.toastr.registerSuccess(
                  'Registro',
                  'Padrino registrado satisfactoriamente'
                );
                this.restar();
                break;
            }
          },
          (err: any) => this.errorResponse(err)
        );
      } else {
        if (data.password === '' || data.password === null) {
          delete data.password;
        }

        this.sponsorUserService
          .updateSponsorUser(this.backUpData.id, data)
          .subscribe(
            (event: any) => {

              this.store.dispatch(
                new UpdateSponsorUser(this.backUpData, event)
              );
              this.toastr.updateSuccess(
                'Actualización',
                'Usuario actualizado satisfactoriamente'
              );
              this.submitted = false;
              this.form.get('password').reset();
              this.form.get('password').clearValidators();
              this.form.get('password').updateValueAndValidity();
            },
            (err: any) => {

              this.errorResponse(err);

            }
          );
      }
    } else {
      this.validatorService.markAllFormFieldsAsTouched(this.form);
    }
  }

  private restar(): void {
    this.form.reset();
    this.form.controls.cardType.setValue('J');
    this.form.controls.companyOtherType.setValue('');
    this.form.controls.companyType.setValue(null);
    this.form.controls.status.setValue(STATUS.ACTIVE.VALUE);
    this.form.controls.addressMunicipality.setValue(null);
    this.submitted = false;
  }

  errorResponse(err: any) {
    this.showProgress = false;


    if (err.error.status === 0) {
      this.toastr.error('Error de datos', 'Verifica los datos del formulario');
    }

    if (err.error.cardId) {
      if (String(err.error.cardId[0].status) === '5') {
        this.toastr.error(
          'Error de indentidad',
          'El documento de identidad ya esta registrado'
        );
      }
    }

    if (err.error.email) {
      if (String(err.error.email[0].status) === '5') {
        this.toastr.error(
          'Datos duplicados',
          'El correo que se intenta registra ya existe.'
        );
      }
    }
  }
}
