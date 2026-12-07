import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';

import { RequestsValidateInformationRoutingModule } from './requests-validate-information-routing.module';
import { RequestsValidateInformationComponent } from './requests-validate-information.component';
import {
  NbCardModule,
  NbDialogModule,
  NbButtonModule,
  NbAlertModule,
  NbInputModule,
} from '@nebular/theme';
import { Angular2SmartTableModule } from 'angular2-smart-table';
import { InformationDetailsComponent } from './information-details/information-details.component';
import { ReactiveFormsModule, FormsModule } from '@angular/forms';
import { InitialWorkshopDetailsComponent } from './initial-workshop-details/initial-workshop-details.component';

// Import the library
import { CarouselModule } from 'ngx-owl-carousel-o';
// Needs to import the BrowserAnimationsModule
import { ActivityDetailsComponent } from './activity-details/activity-details.component';
import { SliderDetailsComponent } from './slider-details/slider-details.component';
import { TestimonyDetailsComponent } from './testimony-details/testimony-details.component';
import { ProgressModule } from '../../_components/shared/progress/progress.module';
import { SpecialActivityDetailsComponent } from './special-activity-details/special-activity-details.component';
import { YearbookDetailsComponent } from './yearbook-details/yearbook-details.component';
import { BsModalService, ModalModule } from 'ngx-bootstrap/modal';
import { ComponentLoaderFactory } from 'ngx-bootstrap/component-loader';
import { PositioningService } from 'ngx-bootstrap/positioning';
import { SpanPlanningComponent } from './span-planning/span-planning.component';
import { PhotosSchoolDetailsComponent } from './photos-school-details/photos-school-details.component';

import { GraphicBarComponent } from './_shared/graphic-bar/graphic-bar.component';
import { BaseChartDirective } from 'ng2-charts';

@NgModule({
    declarations: [
        RequestsValidateInformationComponent,
        InformationDetailsComponent,
        InitialWorkshopDetailsComponent,
        ActivityDetailsComponent,
        SliderDetailsComponent,
        TestimonyDetailsComponent,
        SpecialActivityDetailsComponent,
        YearbookDetailsComponent,
        SpanPlanningComponent,
        PhotosSchoolDetailsComponent,
        GraphicBarComponent,
    ],
    imports: [
        CarouselModule,
        NbCardModule,
        ReactiveFormsModule,
        FormsModule,
        Angular2SmartTableModule,
        NbButtonModule,
        CommonModule,
        NbAlertModule,
        ModalModule,
        ProgressModule,
        NbInputModule,
        RequestsValidateInformationRoutingModule,
        NbDialogModule.forChild(),
        BaseChartDirective,
    ],
    // ngx-bootstrap 21 removed ModalModule.forRoot(). Keep the module-level instances it
    // provided, so modals opened from this lazy module keep using its injector.
    providers: [BsModalService, ComponentLoaderFactory, PositioningService],
})
export class RequestsValidateInformationModule {}
