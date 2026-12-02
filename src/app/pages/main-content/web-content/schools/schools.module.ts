import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';

import { SchoolsRoutingModule } from './schools-routing.module';
import { SchoolsComponent } from './schools.component';
import { Angular2SmartTableModule } from 'angular2-smart-table';
import { NbCardModule, NbButtonModule } from '@nebular/theme';
import { SchoolSettingsComponent } from './school-settings/school-settings.component';

@NgModule({
  entryComponents: [
    SchoolSettingsComponent
  ],
  declarations: [
    SchoolsComponent,
    SchoolSettingsComponent
  ],
  imports: [
    CommonModule,
    SchoolsRoutingModule,
    Angular2SmartTableModule,
    NbCardModule,
    NbButtonModule,
  ]
})
export class SchoolsModule { }
