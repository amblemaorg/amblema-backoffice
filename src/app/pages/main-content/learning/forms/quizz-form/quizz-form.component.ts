import { Component, OnInit, OnDestroy, Output, EventEmitter } from '@angular/core';
import { TableActions, BaseTable } from 'src/app/_helpers/base-table';
import { UntypedFormGroup, UntypedFormControl, Validators } from '@angular/forms';
import { Select, Store } from '@ngxs/store';
import { LearningState, SetQuizze, UpdateQuizze, DeleteQuizze } from 'src/app/store/learning.action';
import { Observable, Subscription } from 'rxjs';
import { Quizze, Learning } from 'src/app/_models/learning.model';
import { DomSanitizer } from '@angular/platform-browser';

@Component({
    selector: 'app-quizz-form',
    templateUrl: './quizz-form.component.html',
    styles: [],
    standalone: false
})
export class QuizzFormComponent extends BaseTable implements OnInit, OnDestroy, TableActions {

  @Select( LearningState.quizzes ) data$: Observable<Quizze[]>;
  @Select( LearningState.learning ) learning$: Observable<Learning>;
  subscription: Subscription;

  @Output() senddata = new EventEmitter<Learning>();

  quizzes: Quizze[ ];
  oldQuizze: Quizze;

  anwers: any = [
    { value: 'optionA', label: 'Opción A' },
    { value: 'optionB', label: 'Opción B' },
    { value: 'optionC', label: 'Opción C' },
    { value: 'optionD', label: 'Opción D' },
  ];

  form: UntypedFormGroup = new UntypedFormGroup({
    question: new UntypedFormControl('', [Validators.required]),
    optionA: new UntypedFormControl('', [Validators.required]),
    optionB: new UntypedFormControl('', [Validators.required]),
    optionC: new UntypedFormControl('', [Validators.required]),
    optionD: new UntypedFormControl('', [Validators.required]),
    correctOption: new UntypedFormControl(this.anwers[0].value, [Validators.required])
  });
  submitted = false;

  constructor(
    private store: Store,
    private sanatizer: DomSanitizer
  ) {
    super('form-quizz');

    this.MODE = this.ACTION.CREATE;

    this.settings.actions.custom = [
      { name: this.ACTION.EDIT, title: `<i class="nb-edit"></i>` },
      { name: this.ACTION.DELETE, title: '<i class="nb-trash"></i>' }
    ];

    this.settings.columns = {
      question: {
        title: 'Pregunta',
        type: 'html',
        valuePrepareFunction: (row: string) =>  {
          return this.sanatizer.bypassSecurityTrustHtml(`<div class="content-wrapper"><span>${ row }</span></div>`);
        }
      },
      optionA: {
        title: 'Respuesta A',
        type: 'html',
        valuePrepareFunction: (row: string) =>  {
          return this.sanatizer.bypassSecurityTrustHtml(`<div class="content-wrapper"><span>${ row }</span></div>`);
        }
      },
      optionB: {
        title: 'Respuesta B',
        type: 'html',
        valuePrepareFunction: (row: string) =>  {
          return this.sanatizer.bypassSecurityTrustHtml(`<div class="content-wrapper"><span>${ row }</span></div>`);
        }
      },
      optionC: {
        title: 'Respuesta C',
        type: 'html',
        valuePrepareFunction: (row: string) =>  {
          return this.sanatizer.bypassSecurityTrustHtml(`<div class="content-wrapper"><span>${ row }</span></div>`);
        }
      },
      optionD: {
        title: 'Respuesta D',
        type: 'html',
        valuePrepareFunction: (row: string) =>  {
          return this.sanatizer.bypassSecurityTrustHtml(`<div class="content-wrapper"><span>${ row }</span></div>`);
        }
      },
      correctOption: {
        title: 'Correcta',
        type: 'string',
        valuePrepareFunction: (value) => {
          if (value === this.anwers[0].value) {
            return 'A';
          } else if (value === this.anwers[1].value) {
            return 'B';
          } else if (value === this.anwers[2].value) {
            return 'C';
          } else if (value === this.anwers[3].value) {
            return 'D';
          }
        }
      }
    };
  }

  ngOnInit(): void {
    this.subscription = this.data$.subscribe( response => {
        this.quizzes = response;
    });
  }

  ngOnDestroy(): void {
    if ( this.subscription ) {
      this.subscription.unsubscribe();
    }
  }

  onAction(event: any): void {
    switch (event.action) {
      case this.ACTION.CREATE:
          this.MODE = this.ACTION.CREATE;
          break;
      case this.ACTION.EDIT:
          this.MODE = this.ACTION.EDIT;
          this.oldQuizze = event.data;
          this.form.patchValue( event.data );
          break;
      case this.ACTION.DELETE:
          this.store.dispatch( new DeleteQuizze( event.data ) );
          break;
    }
  }

  onSubmit() {
    this.submitted = true;
    if (this.MODE === this.ACTION.CREATE && this.form.valid ) {
      this.store.dispatch( new SetQuizze( this.form.value ) );
      this.form.reset();
      this.submitted = false;
      this.form.controls.correctOption.setValue(this.anwers[0].value);
    } else if ( this.MODE === this.ACTION.EDIT && this.form.valid ) {
      this.store.dispatch( new UpdateQuizze( this.oldQuizze, this.form.value ));
      this.form.reset();
      this.submitted = false;
      this.MODE = this.ACTION.CREATE;
      this.form.controls.correctOption.setValue(this.anwers[0].value);
    }
  }

  onSaveAll() {
    this.subscription = this.learning$.subscribe( response => {
      this.senddata.emit(response);
    });
  }
}
