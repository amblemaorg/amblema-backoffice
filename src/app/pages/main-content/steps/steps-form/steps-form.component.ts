import { Component, OnInit, Input, OnDestroy, Injector } from '@angular/core';
import {
  UntypedFormGroup,
  UntypedFormBuilder,
  UntypedFormControl,
  Validators,
} from '@angular/forms';
import { ACTION } from 'src/app/_helpers/text-content/text-crud';
import { CustomToastrService } from 'src/app/services/helper/custom-toastr.service';
import { ItemCheck } from 'src/app/_models/step.model';
import { APPROVAL_TYPE } from '../../../../_models/step.model';
import { StepService } from 'src/app/services/step.service';
import { VIDEO_PATTERN } from 'src/app/pages/_components/form-components/shared/constant/validation-patterns-list';
import {
  FileValidator,
  EXTENSIONS,
} from 'src/app/pages/_components/shared/file-validator';
import { Store } from '@ngxs/store';
import { AddStep } from 'src/app/store/step.action';
import { HttpEvent, HttpEventType } from '@angular/common/http';
import { DialogConfirmationComponent } from 'src/app/pages/_components/shared/dialog/dialog-confirmation/dialog-confirmation.component';
import { BsModalService } from 'ngx-bootstrap/modal';
import { Subscription } from 'rxjs';

@Component({
    selector: 'app-steps-form',
    templateUrl: './steps-form.component.html',
    styles: [],
    providers: [BsModalService],
    standalone: false
})
export class StepsFormComponent implements OnInit, OnDestroy {

  @Input() id: string;
  @Input() title: string;
  @Input() kind: string;

  showProgress = false;
  subscription: Subscription;

  public form: UntypedFormGroup = new UntypedFormGroup({
    name: new UntypedFormControl(null, [Validators.required]),
    approvalType: new UntypedFormControl(null, [Validators.required]),
    hasText: new UntypedFormControl(false),
    text: new UntypedFormControl(null),
    hasDate: new UntypedFormControl(false),
    hasFile: new UntypedFormControl(false),
    file: new UntypedFormControl(null),
    file2: new UntypedFormControl(null),
    hasVideo: new UntypedFormControl(false),
    video: new UntypedFormControl(null),
    hasChecklist: new UntypedFormControl(false),
    checklist: new UntypedFormControl(null),
    hasUpload: new UntypedFormControl(false),
    order: new UntypedFormControl(null),
  });

  public submitted = false;

  // -- Change mode form --
  public APPROVAL_TYPE;
  public selectedApproval;

  // Conf checklist
  public checklist: ItemCheck[] = []; // Objective list
  public MODE_LIST = ACTION.CREATE;
  public ID_ITEM: number;
  public ACTION = ACTION;

  constructor(
    public store?: Store,
    public toastr?: CustomToastrService,
    public stepService?: StepService,
    public fb?: UntypedFormBuilder,
    public modalServicesBs?: BsModalService,
    private injector?: Injector
  ) {
    this.APPROVAL_TYPE = APPROVAL_TYPE;
  }

  ngOnInit(): void {
    this.resetForm();
  }

  ngOnDestroy(): void {}

  public onSelectedApproval(event: any): void {
    this.selectedApproval = event;

    this.form.controls.hasText.setValue(false);
    this.form.controls.text.reset();
    this.form.controls.hasDate.setValue(false);
    this.form.controls.hasFile.setValue(false);
    this.form.controls.file.reset();
    this.form.controls.hasVideo.setValue(false);
    this.form.controls.video.reset();
    this.form.controls.hasChecklist.setValue(false);
    this.form.controls.checklist.reset();
    this.form.controls.hasUpload.setValue(false);
  }

  onSubmit(): void {
    // This is to valid the check list if has a check
    const checkListValid =
      this.form.controls.hasChecklist.value && this.checklist.length > 0
        ? true
        : this.form.controls.hasChecklist.value && this.checklist.length === 0
        ? false
        : true;

    this.submitted = true;

    if (this.form.valid && checkListValid) {
      const formData = new FormData();

      formData.append('name', this.form.controls.name.value);
      formData.append('approvalType', this.form.controls.approvalType.value);

      formData.append('tag', this.kind);
      formData.append('hasDate', this.form.controls.hasDate.value);
      formData.append('hasText', this.form.controls.hasText.value);
      formData.append('text', this.form.controls.text.value);

      // To send file, to be true
      if (this.form.controls.hasFile.value) {
        if (this.form.controls.file.value) {
          formData.append('file', this.form.controls.file.value);
        }
        if (this.form.controls.file2.value) {
          formData.append('file2', this.form.controls.file2.value);
        }
      }

      // To send video, to be true
      if (this.form.controls.hasVideo.value) {
        formData.append(
          'video',
          JSON.stringify({
            name: Math.random().toString(),
            url: this.form.controls.video.value,
          })
        );
      }

      // To send list, to be true
      if (this.form.controls.hasChecklist.value) {
        formData.append('checklist', JSON.stringify(this.checklist));
      }

      formData.append('hasFile', this.form.controls.hasFile.value);
      formData.append('hasVideo', this.form.controls.hasVideo.value);

      formData.append('hasChecklist', this.form.controls.hasChecklist.value);
      formData.append('hasUpload', this.form.controls.hasUpload.value);

      this.showProgress = true;


      this.stepService.setStep(formData).subscribe(
        (response: HttpEvent<any>) => {
          switch (response.type) {
            case HttpEventType.Response:

              this.resetForm();
              this.store.dispatch(new AddStep(response.body));
              this.toastr.registerSuccess('Registro', 'Paso registrado');
              break;
          }
        },
        (err: any) => {
          this.showProgress = false;
          this.toastr.error(
            'Problemas al registrar',
            'Las fallas pueden ser la conexión o el nombre del paso esta dúplicado'
          );
        }
      );
    }
  }

  /**
   * Enable / Disabled inputs
   */

  changeText(): void {
    if (this.form.controls.hasText.value) {
      this.form.controls.text.setValidators([Validators.required]);
    } else {
      this.form.controls.text.clearValidators();
    }
    this.form.controls.text.updateValueAndValidity();
  }

  changeFile(): void {
    if (this.form.controls.hasFile.value) {
      this.form.controls.file.setValidators([
        Validators.required,
        FileValidator.fileExtensions(EXTENSIONS),
      ]);
    } else {
      this.form.controls.file.clearValidators();
    }
    this.form.controls.file.updateValueAndValidity();
  }

  changeVideo(): void {
    if (this.form.controls.hasVideo.value) {
      this.form.controls.video.setValidators([
        Validators.required,
        Validators.pattern(VIDEO_PATTERN),
      ]);
    } else {
      this.form.controls.video.clearValidators();
    }
    this.form.controls.video.updateValueAndValidity();
  }

  resetForm() {
    this.form.reset();

    this.form.controls.hasText.setValue(false);
    this.form.controls.hasDate.setValue(false);
    this.form.controls.hasFile.setValue(false);
    this.form.controls.hasVideo.setValue(false);
    this.form.controls.hasChecklist.setValue(false);
    this.form.controls.hasUpload.setValue(false);

    this.submitted = false;
    this.checklist = [];
  }

  /**
   * CRUD CheckList
   */

  public addObjective() {
    this.checklist = Object.assign([], this.checklist);

    if (this.checklist.length < 5) {
      this.checklist.push({ name: this.form.controls.checklist.value });
      this.form.controls.checklist.reset();
    } else {
      this.toastr.error(
        'Limite de registro',
        'Solo se pueden registrar 5 objectivos'
      );
    }
  }

  public onEditObjective(index: number): void {
    this.MODE_LIST = ACTION.EDIT;
    this.ID_ITEM = index;
    this.form.controls.checklist.setValue(this.checklist[index].name);
  }

  public onDeleteObjective(index: number): void {
    const modal = this.modalServicesBs.show(
      DialogConfirmationComponent,
      Object.assign({}, { class: 'modal-dialog-centered' })
    );

    // -- Set up modal
    (modal.content as DialogConfirmationComponent).showConfirmationModal(
      'Eliminar objectivo',
      '¿Desea eliminar el objectivo seleccionado?'
    );

    this.subscription = (modal.content as DialogConfirmationComponent).onClose.subscribe(
      (result) => {
        if (result === true) {
          this.checklist = this.checklist.filter((value, key) => key !== index);
          this.toastr.deleteRegister(
            'Eliminado',
            'Se ha eliminado el objetivo de la lista'
          );

          (modal.content as DialogConfirmationComponent).hideConfirmationModal();
        }
      }
    );
  }
  public onDeleteObjective2(index: number): void {
    this.checklist = this.checklist.filter((value, key) => key !== index);
    this.toastr.deleteRegister(
      'Eliminado',
      'Se ha eliminado el objetivo de la lista'
    );
  }

  protected confirmAction() {
    this.checklist = Object.assign([], this.checklist);
    if (this.MODE_LIST === ACTION.EDIT) {
      this.checklist[this.ID_ITEM].name = this.form.controls.checklist.value;
    }
    this.MODE_LIST = ACTION.CREATE;
    this.form.controls.checklist.reset();
  }
}
