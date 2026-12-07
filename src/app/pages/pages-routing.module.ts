import { NgModule } from "@angular/core";
import { Routes, RouterModule } from "@angular/router";
import { PagesComponent } from "./pages.component";

const routes: Routes = [
  {
    path: "",
    component: PagesComponent,
    children: [
      {
        path: "dashboard",
        loadChildren: () =>
          import("./dashboard/dashboard.module").then((m) => m.DashboardModule),
      },
      {
        path: "admin-users",
        loadChildren: () =>
          import(
            "./user/roles-and-permits/admin-users-layout/admin-users-layout.module"
          ).then((m) => m.AdminUsersLayoutModule),
      },
      {
        path: "permissions",
        loadChildren: () =>
          import(
            "./user/roles-and-permits/permissions-layout/permissions-layout.module"
          ).then((m) => m.PermissionsLayoutModule),
      },
      {
        path: "coordinators-users",
        loadChildren: () =>
          import(
            "./user/sign-up/coordinators-users-layout/coordinators-users-layouts.module"
          ).then((m) => m.CoordinatorsUsersLayoutsModule),
      },
      {
        path: "sponsors-users",
        loadChildren: () =>
          import(
            "./user/sign-up/sponsors-users-layout/sponsors-users-layout.module"
          ).then((m) => m.SponsorsUsersLayoutModule),
      },
      {
        path: "schools-users",
        loadChildren: () =>
          import(
            "./user/sign-up/schools-users-layout/schools-users-layout.module"
          ).then((m) => m.SchoolsUsersLayoutModule),
      },
      {
        path: "requests",
        loadChildren: () =>
          import("./request/request.module").then((m) => m.RequestModule),
      },
      {
        path: "content",
        loadChildren: () =>
          import("./main-content/main-content.module").then(
            (m) => m.MainContentModule
          ),
      },
      {
        path: "projects",
        loadChildren: () =>
          import("./projects/projects.module").then((m) => m.ProjectsModule),
      },
      {
        path: "report",
        loadChildren: () =>
          import("./report/report.module").then((m) => m.ReportModule),
      },
      // Redirect To
      {
        path: "",
        redirectTo: "dashboard",
        pathMatch: "full",
      },
    ],
  },
  { path: "", redirectTo: "", pathMatch: "full" },
  { path: "**", redirectTo: "" },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [],
  declarations: [],
})
export class DashboardRoutingModule {}
