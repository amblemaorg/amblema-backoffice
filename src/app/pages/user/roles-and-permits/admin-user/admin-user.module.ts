import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';

import { AdminUserRoutingModule } from './admin-user-routing.module';
import { ModalFormAdminComponent } from './modal-form-admin/modal-form-admin.component';
import { AdminUserComponent } from './admin-user.component';
import { NbCardModule, NbButtonModule, NbSpinnerModule } from '@nebular/theme';
import { BsModalService, ModalModule } from 'ngx-bootstrap/modal';
import { ComponentLoaderFactory } from 'ngx-bootstrap/component-loader';
import { PositioningService } from 'ngx-bootstrap/positioning';
import { ReactiveFormsModule, FormsModule } from '@angular/forms';
import { ReactiveInputModule } from '../../_shared/components/reactive-input/reactive-input.module';
import { FormModule } from '../../_shared/components/form/form.module';
import { ReactiveSelectModule } from '../../_shared/components/reactive-select/reactive-select.module';
import { TableFormAdminComponent } from './table-form-admin/table-form-admin.component';
import { Angular2SmartTableModule } from 'angular2-smart-table';
import { ProgressModule } from 'src/app/pages/_components/shared/progress/progress.module';

@NgModule({
    declarations: [
        ModalFormAdminComponent,
        AdminUserComponent,
        TableFormAdminComponent,
    ],
    imports: [
        NbCardModule,
        NbButtonModule,
        NbSpinnerModule,
        ModalModule,
        CommonModule,
        ReactiveInputModule,
        ReactiveSelectModule,
        FormModule,
        ReactiveFormsModule,
        FormsModule,
        ProgressModule,
        Angular2SmartTableModule,
        AdminUserRoutingModule,
    ],
    // ngx-bootstrap 21 removed ModalModule.forRoot(). Keep the module-level instances it
    // provided, so modals opened from this lazy module keep using its injector.
    providers: [BsModalService, ComponentLoaderFactory, PositioningService],
})
export class AdminUserModule {}
