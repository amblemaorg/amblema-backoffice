import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';

import { CreationRequestsRoutingModule } from './creation-requests-routing.module';
import { CreationRequestsComponent } from './creation-requests.component';
import { NbCardModule, NbAlertModule, NbButtonModule } from '@nebular/theme';
import { Angular2SmartTableModule } from 'angular2-smart-table';
import { ModalModule } from '../../_components/shared/modal/modal-forms/modal.module';
import { ReactiveFormsModule, FormsModule } from '@angular/forms';
import { ProgressModule } from '../../_components/shared/progress/progress.module';
import { MapModule } from '../../_components/shared/map/map.module';
import { GoogleMapsModule } from '@angular/google-maps';


@NgModule({
  declarations: [CreationRequestsComponent],
  imports: [
    NbCardModule,
    Angular2SmartTableModule,
    CommonModule,
    ModalModule,
    ReactiveFormsModule,
    MapModule,
    FormsModule,
    ProgressModule,
    NbButtonModule,
    NbAlertModule,
    CreationRequestsRoutingModule,
    GoogleMapsModule,

  ]
})
export class CreationRequestsModule { }
