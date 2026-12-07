# Inventario de dependencias para la subida a Angular 21

Datos tomados el 2026-12-01 del registro de npm (`peerDependencies` de cada versión publicada)
y del uso real en `src/` y `angular.json`, después de retirar las dependencias muertas
(fase 0, tarea 1). Es la entrada de los planes de las fases 1 a 6.

**Estado (2026-12-07, fase 4 cerrada):** Angular 17.3.12, CLI/build-angular 17.3.17,
CDK/google-maps 17.3.10, TypeScript 5.4.5, RxJS 7.8.1, `zone.js` 0.14.10, Node 18.20.8 (npm 10)
en el contenedor. Builder `application` (esbuild): `ng build` deja la app en `dist/browser`, la
ruta de nginx; build de E2E en ~1 min (antes ~6). Nebular 13.0.0, `ngx-bootstrap` 12.0.0,
`@ng-select/ng-select` 12.0.7, `ngx-owl-carousel-o` 17.0.1, `ngx-quill` 24.0.5 (Quill 1.3.7),
`angular2-smart-table` 3.8.0, `ngx-mask` 19.0.0, `ng-multiselect-dropdown` 1.0.0,
`@angular-eslint/*` 17.5.3 (ESLint 8.57.1, `@typescript-eslint` 7.18.0), `@types/node` 18.19.
Ya no queda ninguna librería View Engine (sin `ngcc`). Siguen en su versión hasta la fase 5
(Angular 18 los exige): `@ngxs/*` 3.8.2, `ng2-charts` 3.1.2 + `chart.js` 3.9.1,
`ngx-image-compress` 15.1.5; Quill 2 llega con `ngx-quill` 26. ESLint: 113 errores y 3 avisos
sin corregir, los mismos que en la fase 3 (no es puerta de fase; se corrigen en la fase 6b).
NGXS 3.8 obliga a tener `NgxsModule.forRoot` en `AppModule`. Nebular publica su Sass por
`exports`: sus imports van sin `~`.

Nota: Angular 22 ya existe y varias librerías tienen su `latest` en 22. El objetivo sigue
siendo **Angular 21** (Nebular 17, la última, exige `^21`): en cada salto se instala la
versión indicada en la tabla, nunca `@latest`.

## Librerías con dependencia de Angular

Versión máxima cuya `peerDependencies['@angular/core']` acepta cada Angular (comprobado
contra la última minor de cada major). `—` = ninguna.

**Ojo con los peers abiertos** (`>=14`, `x.x.x` o sin peer): no garantizan nada. Para
esos paquetes manda el `minVersion` de la declaración parcial Ivy del paquete publicado
(`ɵɵngDeclare…({ minVersion: "…" })`), comprobado descargando cada versión: el linker de
Angular rechaza un paquete cuyo `minVersion` sea mayor que la versión instalada. Ya
corregidos con ese dato: `ngx-mask`, `ngx-image-compress`, `ng-multiselect-dropdown`.
`ng2-charts` también tiene peers abiertos, pero sus `minVersion` (12 en 3.1.2, 14 desde
4.x) no cambian la tabla. Antes de cada salto, el plan de la fase comprueba el
`minVersion` de la versión elegida de cada paquete.

| Paquete | Actual | Uso | 12 | 13 | 14 | 15 | 16 | 17 | 18 | 19 | 20 | 21 | Acción |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| `@angular/cdk` | 11.2.13 | dependencia de Nebular | 12.2 | 13.3 | 14.2 | 15.2 | 16.2 | 17.3 | 18.2 | 19.2 | 20.2 | 21.2 | actualizar con Angular (`ng update`) |
| `@nebular/theme`, `auth`, `eva-icons` | 7.0.5 | 69 ficheros + estilos prebuilt | 8.0.0 | 9.0.3 | 10.0.0 | 11.0.1 | 12.0.0 | 13.0.0 (≥17.1) | 14.0.2 (≥18.1.2) | 15.0.0 (≥19.1.6) | 16.0.0 | 17.0.0 | actualizar en cada salto (`ng update @nebular/theme`); en 17, 18 y 19 hay que estar en la minor de Angular que exige |
| `@ngxs/store` + plugins | 3.7.3 | 95 ficheros | 3.8.2 | 3.8.2 | 3.8.2 | 3.8.2 | 18.1.6 | 18.1.6 | 18.1.6 | 19.0.0 | 20.1.0 | 21.0.0 | 3.8 hasta Angular 15; salto a 18.x en Angular 16 (riesgo: API de selectores y `@Select` deprecado). **Fase 4:** la 3.8.2 (peer `>=12 <18`) sirve hasta la 17, así que el salto a 18.x se hace en la fase 5, con Angular 18 |
| `ngx-bootstrap` | 7.1.2 | 35 ficheros (datepicker, modal…) | 7.1.2 | 8.0.0 | 10.0.0 | 10.3.0 | 11.0.2 | 12.0.0 | 19.0.0 | 19.0.2 | 20.0.2 | 21.2.2 | actualizar en cada salto |
| `@ng-select/ng-select` | 6.1.0 | 12 ficheros | 7.4.0 | 10.0.4 | 10.0.4 | 10.0.4 | 11.2.0 | 12.0.7 | 13.9.1 | 15.0.0 | 20.7.0 | 23.0.0 | actualizar en cada salto. En 12, la 7.4.0 (peer `>=12 <13`): la 10.0.4 tiene peer `<16` pero no admite 12. **Hecho en 12: 7.4.0** |
| `ngx-mask` | 12.0.0 | 1 fichero | 13.2.2 | 13.2.2 | 19.0.0 | 19.0.0 | 19.0.0 | 19.0.0 (17.0) / 21.0.0 (≥17.1) | 21.0.0 | 21.0.0 | 21.0.0 | 21.1.0 | 13.2.2 en Angular 12–13; 19.0.0 de 14 a 17.0 (última con `minVersion` 14); 21.x desde 17.1 (`minVersion` 17.1.0, aunque el peer diga `>=14`). Riesgo: `NgxMaskModule.forRoot` → `provideNgxMask`. **Hecho (fase 4): 19.0.0** |
| `ngx-quill` + `quill` | 13.2.0 / 1.3.7 | editor de blog y contenidos | 15.0.0 | 17.0.0 | 20.0.1 | 21.0.2 | 23.0.3 | 25.3.3 | 26.0.10 | 27.1.2 | 28.0.2 | 30.1.3 | hasta 24.x usa Quill 1; **25+ exige Quill 2** (Angular 17): diff de payload previsto en el HTML guardado |
| `ngx-owl-carousel-o` | 5.1.1 | 5 ficheros (sliders, testimonios) | 6.0.3 | 7.0.5 | 14.0.2 | 15.0.2 | 16.0.1 | 17.0.1 | 18.0.1 | 20.0.0 | 20.1.1 | 21.0.3 | actualizar en cada salto; llega a 21 (no se sustituye) |
| `ngx-image-compress` | 11.0.3 | 1 fichero | 15.1.5 | 15.1.5 | 18.1.7 | 18.1.7 | 18.1.7 | 18.1.7 | 18.1.7 | 18.1.7 | 18.1.7 | 18.1.7 | peer `x.x.x`: decide el `minVersion`. 15.1.5 (`minVersion` 12) en Angular 12–13; 18.1.7 (`minVersion` 14) desde 14 |
| `ng-multiselect-dropdown` | 0.3.9 | `peca-report` | — | — | 1.0.0 | 1.0.0 | 1.0.0 | 1.0.0 | 1.0.0 | 1.0.0 | 1.0.0 | 1.0.0 | 1.0.0 no declara peers y es Ivy parcial con `minVersion` 14.0.0: se queda en 0.3.9 (View Engine, vía `ngcc`) en Angular 12–13 y pasa a 1.0.0 desde 14. Si 1.0.0 no compila, sustituir por `ng-select` múltiple |
| `ng2-charts` + `chart.js` | 2.4.3 / 2.9.4 | 5 + 3 ficheros | 3.1.2 | 3.1.2 | 4.1.1 | 4.1.1 | 5.0.4 | 6.0.1 | 7.0.0 | 8.0.0 | 9.0.0 | 10.0.0 | **sustituir en fase 2** por `ng2-charts` 3 + `chart.js` 3 (opciones nuevas: `scales.x/y`, `plugins.legend`), luego actualizar en cada salto; chart.js 4 desde ng2-charts 4. **Sustituida (fase 2): `ng2-charts` 3.1.2 + `chart.js` 3.9.1** |
| `ng2-smart-table` | 1.7.2 | 30 TS + 39 HTML/SCSS | → `angular2-smart-table` 2.0.8 | 2.4.0 | 2.10.1 | 2.10.1 | 3.8.0 | 3.8.0 | 4.2.0 | 4.2.0 | 4.2.0 | 4.2.0 | **sustituir en fase 2** (Angular 12) por `angular2-smart-table`; **Sustituida (fase 2): `angular2-smart-table` 2.0.8** (sigue siendo View Engine). `ng2-completer` 9.0.1 y `angular2-multiselect-dropdown` 5.0.4 se quedan como peers del fork hasta su 3.x (Angular 16). Tema de Nebular portado a `src/assets/scss/_angular2-smart-table.theme.scss` y `angular2-smart-table.prebuilt.css`. La clave de columna `editable` pasa a `isEditable`. **Fase 3:** 2.10.1; ninguna clave de compatibilidad funciona (`lookupSetting` compara `typeof x === undefined`): `sort` → `isSortable`, y `class` no es alias, hay que usar `classHeader`/`classContent`. **Fase 4:** 3.8.0 (adiós a `ng2-completer` y `angular2-multiselect-dropdown`); `filter: false` de columna → `isFilterable: false`, `filter.inputClass: 'form-control'` en todos los `settings`, y los renderers reciben los datos por `componentInitFunction` |
| `@agm/core` | 1.1.0 | 5 ficheros + `geocode.service.ts` | → `@angular/google-maps` 12.2 | 13.3 | … | | | | | | | 21.2 | **Sustituida (fase 2): `@angular/google-maps` 12.2.13**; versión igual a la de Angular. Sigue con `@types/googlemaps`, que es de lo que depende la 12.2 |
| `ng2-search-filter` | 0.5.1 | `Ng2SearchPipeModule` importado en `learning.module.ts`, **pipe sin uso en plantillas** | | | | | | | | | | | **Retirada (fase 2)**; no hace falta pipe propio |

## Librerías sin dependencia de Angular

| Paquete | Actual | Uso | Acción |
|---|---|---|---|
| `rxjs` | 6.6.7 | 130 ficheros | a 7.x en el salto que lo pida (Angular 14 lo admite; 16+ lo exige para NGXS 18). Migración automática de `ng update` + revisar `toPromise` |
| `zone.js`, `tslib`, `typescript` | 0.11.6 / 2.4 / 4.0.8 | — | con cada salto, las que pida `ng update` |
| `bootstrap` (CSS + JS) + `jquery` | 4.6.2 / 3.6.0 | 42 ficheros; modales Bootstrap por `data-toggle` y `$('#…').modal('show')` | se mantienen en Bootstrap 4 + jQuery: no dependen de Angular y pasar a Bootstrap 5 cambia plantillas y aspecto (ver «Pendiente de decidir») |
| `@fortawesome/fontawesome-free`, `eva-icons`, `nebular-icons` | — | `angular.json` y `@nebular/eva-icons` | se mantienen |
| `katex` | 0.15.6 | script global (fórmulas de Quill) | revisar con Quill 2 |
| `pdfmake`, `pdfmake-wrapper`, `html-to-pdfmake`, `jspdf`, `html2canvas`, `file-saver` | — | informes | sin cambio salvo que rompa el build; siempre con el E2E de exportaciones delante |
| `xlsx`, `xlsx-js-style` | 0.17.5 / 1.2.0 | informes | ídem; `xlsx` 0.17 tiene avisos de seguridad conocidos, se valora al final |
| `crypto-js`, `jwt-decode`, `jw-paginate` | — | 1 fichero cada uno | `jwt-decode` 4 cambia a export con nombre; actualizar solo si hace falta |

## Toolchain

| Pieza | Hoy | Acción |
|---|---|---|
| `postinstall` con `ngcc` | apunta a `./src/tsconfig.app.json`, que no existe | **Retirado (fase 4):** sin librerías View Engine |
| `tslint` + `codelyzer` | 6.1.3 / 5.2.2 | **Hecho (fase 3):** ESLint 8.57.1 + `@angular-eslint` |
| builder `browser` (webpack) | `@angular-devkit/build-angular:browser` | **Hecho (fase 4):** `application` (esbuild), `outputPath: {base: "dist"}` → `dist/browser` |
| `@types/node` | 8.10.66 | **Hecho (fase 3):** 16.18.87 (última 16.18 con TypeScript 4.6) |
| `patch-package` | sin carpeta `patches/` | **Retirado (fase 3)** |
| Node del contenedor | 14.15.3 | **18.20.8 desde la fase 4** (16.20.2 en la fase 3) (imagen anterior etiquetada `amblema-backoffice-node14`); 14 hasta Angular 13; 16 en 14–15; 18 en 16–17; 20 en 18–19; 22 LTS en 20–21 |

## Acoplamientos a vigilar

- `angular.json > styles` carga CSS de `ngx-owl-carousel-o`, `ng-multiselect-dropdown`,
  Nebular prebuilt, Quill y el datepicker de `ngx-bootstrap`; cada actualización de esas
  librerías puede mover la ruta del CSS.
- `angular.json > scripts` carga jQuery, Bootstrap JS, KaTeX, Quill (global), Font Awesome
  y html2canvas fuera del bundle; con el builder `application` siguen soportados.
- `@types/googlemaps` (global) se sustituye por `@types/google.maps` cuando `@angular/google-maps` lo haga (la 12.2 aún depende de `@types/googlemaps`).

## Pendiente para después de esta actualización

- **Bootstrap 4 → 5** (Fidel, 2026-12-01: fuera de esta actualización, se retoma después).
  Bootstrap 4 no tiene mantenimiento desde 2023. Pasar a la 5 cambia los atributos
  `data-toggle`/`data-target`, quita la dependencia de jQuery y altera el aspecto.
