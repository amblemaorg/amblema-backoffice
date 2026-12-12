import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  NbCardModule,
  NbButtonModule,
  NbInputModule,
  NbAlertModule,
  NbAccordionModule,
  NbSpinnerModule,
  NbDialogModule,
  NbIconModule,
  NbTooltipModule,
} from '@nebular/theme';
import { QuillModule } from 'ngx-quill';
import { YearbookOrderRoutingModule } from './yearbook-order-routing.module';
import { YearbookOrderComponent } from './yearbook-order.component';
import { YearbookDescriptionModalComponent } from './yearbook-description-modal/yearbook-description-modal.component';

@NgModule({
  declarations: [YearbookOrderComponent, YearbookDescriptionModalComponent],
  imports: [
    CommonModule,
    FormsModule,
    NbCardModule,
    NbButtonModule,
    NbInputModule,
    NbAlertModule,
    NbAccordionModule,
    NbSpinnerModule,
    NbDialogModule.forChild(),
    NbIconModule,
    NbTooltipModule,
    QuillModule.forRoot(),
    YearbookOrderRoutingModule
  ],
  entryComponents: [YearbookDescriptionModalComponent]
})
export class YearbookOrderModule { }
