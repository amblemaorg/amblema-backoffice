import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';

import { ProjectsRoutingModule } from './projects-routing.module';
import { ProjectsComponent } from './projects.component';
import { NbCardModule, NbButtonModule, NbSpinnerModule, NbAlertModule, NbIconModule } from '@nebular/theme';
import { ProjectFormComponent } from './project-form/project-form.component';
import { Angular2SmartTableModule } from 'angular2-smart-table';
import { ModalModule } from '../_components/shared/modal/modal-forms/modal.module';
import { ReactiveInputModule } from '../_components/form-components/reactive-input/reactive-input.module';
import { SelectSchoolComponent } from './select-school/select-school.component';
import { SelectSponsorComponent } from './select-sponsor/select-sponsor.component';
import { SelectCoordinatorComponent } from './select-coordinator/select-coordinator.component';
import { NgSelectModule } from '@ng-select/ng-select';
import { ReactiveFormsModule, FormsModule } from '@angular/forms';
import { ProjectDetailsComponent } from './project-details/project-details.component';
import { ProjectModulesComponent } from './project-modules/project-modules.component';


@NgModule({
  declarations: [
    ProjectsComponent,
    ProjectFormComponent,
    SelectSchoolComponent,
    SelectSponsorComponent,
    SelectCoordinatorComponent,
    ProjectDetailsComponent,
    ProjectModulesComponent],
  imports: [
    CommonModule,
    NbCardModule,
    Angular2SmartTableModule,
    NbIconModule,
    NbButtonModule,
    ReactiveFormsModule,
    FormsModule,
    NbSpinnerModule,
    NbAlertModule,
    ModalModule,
    NgSelectModule,
    ReactiveInputModule,
    ProjectsRoutingModule,
    NgSelectModule,
  ]
})
export class ProjectsModule { }
