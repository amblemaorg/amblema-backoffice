import { PipesModule } from "./_pipes/pipes.module";
import { BrowserModule } from "@angular/platform-browser";
import { APP_ID, NgModule } from "@angular/core";

import { AppRoutingModule } from "./app-routing.module";
import { AppComponent } from "./app.component";
import { BrowserAnimationsModule } from "@angular/platform-browser/animations";
import {
  NbThemeModule,
  NbLayoutModule,
  NbMenuModule,
  NbToastrModule,
} from "@nebular/theme";
import { NbEvaIconsModule } from "@nebular/eva-icons";
import { AuthGuard } from "./_guards/auth.guard";
import { NbAuthModule } from "@nebular/auth";
import { HTTP_INTERCEPTORS, provideHttpClient, withInterceptorsFromDi } from "@angular/common/http";

import { Utility } from "./_helpers/utility";
import { CustomToastrService } from "./services/helper/custom-toastr.service";

import localeVe from "@angular/common/locales/es-VE";
import { registerLocaleData } from "@angular/common";
import { LoadingInterceptorService } from "./_intercepts/loading-interceptor";
import { AuthModule } from "./auth/auth.module";
import { AuthJWTInterceptor } from "./_intercepts/auth-jwt-interceptor";
import { ModalModule } from "ngx-bootstrap/modal";
import { DialogConfirmationComponent } from "./pages/_components/shared/dialog/dialog-confirmation/dialog-confirmation.component";
import { DialogModule } from "./pages/_components/shared/dialog/dialog.module";
import { provideCharts, withDefaultRegisterables } from "ng2-charts";
import { ServiceWorkerModule } from "@angular/service-worker";
import { environment } from "../environments/environment";
import { NgxsModule } from "@ngxs/store";

registerLocaleData(localeVe, "es-VE");

@NgModule({ declarations: [AppComponent],
    bootstrap: [AppComponent], imports: [BrowserModule,
        AppRoutingModule,
        AuthModule,
        BrowserAnimationsModule,
        NbThemeModule.forRoot({ name: "default" }),
        NbLayoutModule,
        NbEvaIconsModule,
        NbAuthModule.forRoot(),
        NbToastrModule.forRoot(),
        NbMenuModule.forRoot(),
        // ngx-bootstrap 21 removed forRoot(); its providers are providedIn: 'root'.
        ModalModule,
        // NGXS 3.8+ resolves its root config in the root injector: forRoot must live here.
        // States are registered lazily with forFeature in PagesModule.
        NgxsModule.forRoot([], {
            compatibility: {
                strictContentSecurityPolicy: true,
            },
            developmentMode: !environment.production,
            // NGXS 18 flipped both defaults to false; keep the 3.8 behaviour.
            selectorOptions: {
                suppressErrors: true,
                injectContainerState: true,
            },
        }),
        DialogModule,
        ServiceWorkerModule.register("ngsw-worker.js", {
            enabled: environment.production,
        }),
        // PipesModule
        PipesModule], providers: [
        CustomToastrService,
        AuthGuard,
        provideCharts(withDefaultRegisterables()),
        // -- Custom Helper --
        Utility,
        {
            provide: HTTP_INTERCEPTORS,
            useClass: LoadingInterceptorService,
            multi: true,
        },
        {
            provide: HTTP_INTERCEPTORS,
            useClass: AuthJWTInterceptor,
            multi: true,
        },
        provideHttpClient(withInterceptorsFromDi()),
        // Angular 19 removed BrowserModule.withServerTransition; APP_ID is its replacement.
        { provide: APP_ID, useValue: "serverApp" },
    ] })
export class AppModule {}
