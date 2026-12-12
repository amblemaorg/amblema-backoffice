import { Component, OnInit, OnDestroy, ChangeDetectorRef } from "@angular/core";
import { LocalDataSource } from "ng2-smart-table";
import { UserReportService } from "src/app/services/report/user-report.service";
import { StateService } from "src/app/services/state.service";
import { State } from "src/app/_models/state.model";
import { Subscription } from "rxjs";
import { ReadlyStatusConvert, FilterStatus } from "src/app/_helpers/utility";
import { PDFReport } from "../pdf-report.service";
import {
  UserReportExportScope,
  buildByStateExcelBinary,
} from "../_shared/user-report-state.helper";
import { DatePipe } from "@angular/common";
import { CustomToastrService } from "src/app/services/helper/custom-toastr.service";
import * as XLSX from "xlsx";
import { saveAs } from "file-saver";

@Component({
  selector: "app-sponsor-report",
  templateUrl: "./sponsor-report.component.html",
  styleUrls: ["./sponsor-report.component.scss"],
  providers: [PDFReport, DatePipe],
})
export class SponsorReportComponent implements OnInit, OnDestroy {
  subscriptionService: Subscription;
  statesSubscription: Subscription;
  states: State[] = [];
  selectedStates: State[] = [];

  settings: any = {
    noDataMessage: "No hay registros",
    actions: {
      add: false,
      delete: false,
      edit: false,
    },

    columns: {
      name: {
        title: "Nombre de la empresa",
        type: "string",
      },
      companyRif: {
        title: "RIF",
        type: "number",
      },
      email: {
        title: "Correo",
        type: "string",
      },
      companyPhone: {
        title: "Teléfono",
        type: "number",
      },
      addressState: {
        title: "Estado",
        type: "string",
      },
      addressMunicipality: {
        title: "Municipio",
        type: "string",
      },
      addressCity: {
        title: "Ciudad",
        type: "string",
      },
      schools: {
        title: "Escuela(s) que apadrina",
        type: "string",
      },
      status: {
        title: "Estatus",
        type: "string",
        valuePrepareFunction: (row: any) => {
          return ReadlyStatusConvert([{ status: row }])[0].status;
        },
        filterFunction: FilterStatus,
      },
    },
  };

  source: LocalDataSource = new LocalDataSource();
  allData: any = [];
  data: any = [];

  status = [
    { label: "Activo", value: "1" },
    { label: "Inactivo", value: "2" },
  ];

  statusSelected = "1";
  exportScope: UserReportExportScope = "filters";

  disabledBtn = false;

  constructor(
    private toast: CustomToastrService,
    private cd: ChangeDetectorRef,
    private generatorReport: PDFReport,
    private userReporteService: UserReportService,
    private stateService: StateService
  ) {}

  ngOnInit() {
    this.statesSubscription = this.stateService.getState().subscribe(
      (response) => (this.states = response.records || []),
      () => this.toast.error("Error", "No se pudieron cargar los estados")
    );
    this.subscriptionService = this.userReporteService
      .getUserReport("0", "1")
      .subscribe((usersActive) => {
        this.allData = usersActive.users;
        this.subscriptionService = this.userReporteService
          .getUserReport("0", "2")
          .subscribe((response) => {
            if (response.users.length) {
              response.users.forEach((element) => {
                this.allData = [...this.allData, element];
              });
            }
            this.applyStateFilter();
          });
      });
  }

  async ngOnDestroy() {
    if (this.subscriptionService) {
      this.subscriptionService.unsubscribe();
    }
    if (this.statesSubscription) {
      this.statesSubscription.unsubscribe();
    }
  }

  applyStateFilter(): void {
    if (this.selectedStates && this.selectedStates.length) {
      const selectedNames = new Set(this.selectedStates.map((s) => s.name));
      this.data = this.allData.filter((row) => selectedNames.has(row.addressState));
    } else {
      this.data = [...this.allData];
    }
    this.source.load(this.data);
  }

  private selectedStateIds(): string {
    return this.selectedStates && this.selectedStates.length
      ? this.selectedStates.map((s) => s.id).join(",")
      : "";
  }

  onGenerateReportExcel(): void {
    this.disabledBtn = true;
    const workbookBin = this.makeExcel();
    const octetStream = this.binary2octet(workbookBin);
    const suffix = this.exportScope === "byState" ? " por estado" : "";
    saveAs(
      new Blob([octetStream], { type: "application/octet-stream" }),
      `Reporte de padrinos${suffix}.xls`
    );

    setTimeout(() => {
      this.disabledBtn = false;
      this.cd.detectChanges();
    }, 3500);
  }

  makeExcel(): void {
    const mappedKeys = {
      name: "Nombre de la empresa",
      companyRif: "RIF",
      email: "Correo",
      companyPhone: "Teléfono",
      addressState: "Estado",
      addressMunicipality: "Municipio",
      addressCity: "Ciudad",
      schools: "Escuela(s) que apadrinan",
      status: "Estatus",
    };
    const keysOfInterest = [
      "name",
      "companyRif",
      "email",
      "companyPhone",
      "addressState",
      "addressMunicipality",
      "addressCity",
      "schools",
      "status",
    ];

    const sourceRows = this.exportScope === "filters" ? this.data : this.allData;
    const data: any[] = sourceRows.map((record) => {
      const mappedData = Object.entries(record)
        .filter((entry) => {
          if (keysOfInterest.includes(entry[0])) {
            return entry;
          }
        })
        .map(([key, value]) => {
          let cellValue;
          if (key === "schools") {
            cellValue = value.toString();
          } else cellValue = value;
          if (key === "status") {
            cellValue = this.status.find(
              (element) => element.value === cellValue
            ).label;
          }
          return [`${mappedKeys[key]}`, cellValue];
        });
      const obj = mappedData.reduce(
        (acc, [key, value]) => ({ ...acc, [key]: value }),
        <any>{}
      );
      return obj;
    });

    const reportTitle = [["Reporte de Padrinos"]];
    // let  columnHeaders = Object.keys(data[0]);
    let columnHeaders = [
      "Nombre de la empresa",
      "RIF",
      "Correo",
      "Teléfono",
      "Estado",
      "Municipio",
      "Ciudad",
      "Escuela(s) que apadrinan",
      "Estatus",
    ];

    const status = {
      "1": "Activo",
      "2": "Inactivo",
    };

    const matrixz = data.filter(
      (rows) => rows["Estatus"] === status[this.statusSelected.toString()]
    );

    if (this.exportScope === "byState") {
      return buildByStateExcelBinary(
        "Reporte de Padrinos por estado",
        columnHeaders,
        matrixz
      ) as any;
    }

    const values = this.sortedValues(columnHeaders, matrixz);

    const workbook = XLSX.utils.book_new();
    workbook.Props = {
      Title: `"Reporte de Padrinos"`,
      Subject: "Data",
      Author: "AmbLeMa",
      CreatedDate: new Date(Date.now()),
    };

    workbook.SheetNames.push("Reporte de Padrinos");
    const matrix = [reportTitle, columnHeaders, ...values];
    const columns = XLSX.utils.aoa_to_sheet(matrix);
    workbook.Sheets["Reporte de Padrinos"] = columns;

    /* Exportar workbook como binario para descarga */
    const workbookBinary = XLSX.write(workbook, {
      type: "binary",
      bookType: "xls",
    });
    return workbookBinary;
  }

  private sortedValues(columnHeaders: string[], matrixz: any[]) {
    const matrixzSorted = [];

    matrixz.forEach((matrixzMap) => {
      const valuesSorted = {};

      columnHeaders.forEach((columnHeader) => {
        valuesSorted[columnHeader] = matrixzMap[columnHeader];
      });

      
      matrixzSorted.push(valuesSorted);
    });

    
    return matrixzSorted.map((record) => {
      return Object.values(record);
    });
  }

  private binary2octet(binary): ArrayBuffer {
    const buffer = new ArrayBuffer(binary.length);
    const view = new Uint8Array(buffer);
    for (let i = 0; i < binary.length; i++) {
      view[i] = binary.charCodeAt(i) & 0xff; // transformacion a octeto
    }
    return buffer;
  }

  onGenerateReport(): void {
    this.disabledBtn = true;
    const stateFilter =
      this.exportScope === "filters" ? this.selectedStateIds() : "";
    const groupByState = this.exportScope === "byState";

    this.userReporteService
      .getUserReport("0", this.statusSelected, null, null, null, stateFilter)
      .subscribe(
        (response) => {
          if (response.users.length) {
            this.generatorReport.generateUserReport(response, groupByState);
          } else {
            this.toast.info(
              "Información",
              "No hay registro en el estatus seleccionado"
            );
          }

          setTimeout(() => {
            this.disabledBtn = false;
            this.cd.detectChanges();
          }, 3500);
        },
        () => (this.disabledBtn = false)
      );
  }
}
