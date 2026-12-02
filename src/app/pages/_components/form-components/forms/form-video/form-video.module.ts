import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormVideoComponent } from './form-video.component';
import { ReactiveInputModule } from '../../reactive-input/reactive-input.module';
import { ReactiveTextAreaModule } from '../../reactive-text-area/reactive-text-area.module';
import { Angular2SmartTableModule } from 'angular2-smart-table';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { NbIconModule } from '@nebular/theme';



@NgModule({
  declarations: [FormVideoComponent],
  imports: [
    CommonModule,
    ReactiveInputModule,
    ReactiveTextAreaModule,
    Angular2SmartTableModule,
    NbIconModule,

    // Form
    FormsModule,
    ReactiveFormsModule
  ],
  exports: [
    FormVideoComponent
  ]
})
export class FormVideoModule { }
