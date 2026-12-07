# Inventario de dependencias para la subida a Angular 21

Datos tomados el 2026-12-01 del registro de npm (`peerDependencies` de cada versión publicada)
y del uso real en `src/` y `angular.json`, después de retirar las dependencias muertas
(fase 0, tarea 1). Es la entrada de los planes de las fases 1 a 6.

**Estado (2026-12-07, fase 5 cerrada):** Angular 21.2.27, CLI/build-angular 21.2.32,
`@angular/google-maps` 21.2.14, **`@angular/cdk` 21.0.6** (no 21.2: ver la tabla), TypeScript
5.9.3, RxJS 7.8.1, `zone.js` 0.15.1 (con `provideZoneChangeDetection()` explícito en `main.ts`,
migración de la 21), Node 22.23.5 (npm 10.9) en el contenedor. Nebular 17.0.0, `@ngxs/store`
21.0.0 (sin `logger-plugin` ni `storage-plugin`; `selectorOptions` de la 3.8 fijados en
`NgxsModule.forRoot`), `ngx-bootstrap` 21.2.2, `@ng-select/ng-select` 21.8.2,
`ngx-owl-carousel-o` 21.0.3, `ngx-quill` 30.1.3 con Quill 2.0.3 (`valueGetter` común
`quillHtmlValueGetter`), `ng2-charts` 10.0.0 + `chart.js` 4.6.3, `angular2-smart-table` 4.2.0 +
`lodash-es` 4.18.1, `ngx-mask` 21.1.0, `ngx-image-compress` 18.1.7, `ng-multiselect-dropdown`
1.0.0, `@angular-eslint/*` 21.4.0 (ESLint 8.57.1, `@typescript-eslint` 7.18.0), `@types/node`
22.20.7. Siguen en `NgModule` con `standalone: false` (migración de la 19), inyección por
constructor y `*ngIf`/`*ngFor`: la migración de control flow que lanza `ng update` de la 21 se
revirtió (no objetivo; queda para la fase 6b). ESLint: **1627 errores y 3 avisos** sin corregir
(116 en la 18 → 297 en la 19 → 764 en la 20 → 1630 en la 21; ver «Pendiente para la fase 6»).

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
| `@angular/cdk` | 11.2.13 | dependencia de Nebular | 12.2 | 13.3 | 14.2 | 15.2 | 16.2 | 17.3 | 18.2 | 19.2 | 20.2 | 21.0.6 | actualizar con Angular (`ng update`). **Fase 5:** 18.2.14, 19.2.19, 20.2.14 y **21.0.6** en la 21, no 21.2.14: Nebular 17.0.0 (la última) importa `_VIEW_REPEATER_STRATEGY` de `@angular/cdk/collections`, que la cdk quitó en la 21.1.0, y su peer `^21.0.0` no lo refleja. **No subir la cdk hasta que Nebular lo corrija** (la 21.0.6 admite `@angular/core` `^21 \|\| ^22`). `@angular/google-maps` no depende de la cdk y va en 21.2.14 |
| `@nebular/theme`, `auth`, `eva-icons` | 7.0.5 | 69 ficheros + estilos prebuilt | 8.0.0 | 9.0.3 | 10.0.0 | 11.0.1 | 12.0.0 | 13.0.0 (≥17.1) | 14.0.2 (≥18.1.2) | 15.0.0 (≥19.1.6) | 16.0.0 | 17.0.0 | actualizar en cada salto (`ng update @nebular/theme`); en 17, 18 y 19 hay que estar en la minor de Angular que exige. **Hecho (fase 5):** 14.0.2, 15.0.0, 16.0.0, 17.0.0; ninguna publica migraciones |
| `@ngxs/store` + plugins | 3.7.3 | 95 ficheros | 3.8.2 | 3.8.2 | 3.8.2 | 3.8.2 | 18.1.6 | 18.1.6 | 18.1.6 | 19.0.0 | 20.1.0 | 21.0.0 | 3.8 hasta Angular 15; salto a 18.x en Angular 16 (riesgo: API de selectores y `@Select` deprecado). **Fase 4:** la 3.8.2 (peer `>=12 <18`) sirve hasta la 17, así que el salto a 18.x se hace en la fase 5, con Angular 18. **Hecho (fase 5):** 18.1.6, 19.0.0, 20.1.0, 21.0.0; `logger-plugin` y `storage-plugin` desinstalados (sin uso); la 18 cambia `suppressErrors` e `injectContainerState` a `false` y se fijan los valores de la 3.8 en `NgxsModule.forRoot`. `@Select` sigue (deprecado) |
| `ngx-bootstrap` | 7.1.2 | 35 ficheros (datepicker, modal…) | 7.1.2 | 8.0.0 | 10.0.0 | 10.3.0 | 11.0.2 | 12.0.0 | 19.0.0 | 19.0.2 | 20.0.2 | 21.2.2 | actualizar en cada salto. **Hecho (fase 5).** Con la 19.x (Angular 18 y 19) el datepicker no se voltea cerca del borde inferior: se arregló en el wrapper `reactive-datepicker`. La 20.0.2 ya lo hace sola, y el arreglo se retiró en la 21. La 21 quita `forRoot()` de `ModalModule` y `BsDatepickerModule`: solo `admin-user.module.ts` y `requests-validate-information.module.ts` (los únicos módulos diferidos con `ModalModule.forRoot()`) declaran los mismos `providers` que daba; el import del datepicker no necesita ninguno |
| `@ng-select/ng-select` | 6.1.0 | 12 ficheros | 7.4.0 | 10.0.4 | 10.0.4 | 10.0.4 | 11.2.0 | 12.0.7 | 13.9.1 | 14.9.0 | 20.7.0 | 21.8.2 | actualizar en cada salto. **Hecho (fase 5):** 13.9.1, 14.9.0, 20.7.0 (exige Node `^22.12`), 21.8.2. En 12, la 7.4.0 (peer `>=12 <13`): la 10.0.4 tiene peer `<16` pero no admite 12. **Hecho en 12: 7.4.0** |
| `ngx-mask` | 12.0.0 | 1 fichero | 13.2.2 | 13.2.2 | 19.0.0 | 19.0.0 | 19.0.0 | 19.0.0 (17.0) / 21.0.0 (≥17.1) | 19.0.0 | 19.0.0 | 19.0.0 | 21.1.0 | 13.2.2 en Angular 12–13; 19.0.0 de 14 a 17.0 (última con `minVersion` 14); 21.x desde 17.1 (`minVersion` 17.1.0, aunque el peer diga `>=14`). Riesgo: `NgxMaskModule.forRoot` → `provideNgxMask`. **Hecho (fase 4): 19.0.0. Fase 5:** 19.0.0 de la 18 a la 20 (peer `>=14`, `minVersion` 14) y 21.1.0 en la 21 (misma API) |
| `ngx-quill` + `quill` | 13.2.0 / 1.3.7 | editor de blog y contenidos | 15.0.0 | 17.0.0 | 20.0.1 | 21.0.2 | 23.0.3 | 25.3.3 | 26.0.10 | 27.1.2 | 28.0.2 | 30.1.3 | hasta 24.x usa Quill 1; **25+ exige Quill 2** (Angular 17): diff de payload previsto en el HTML guardado. **Hecho (fase 5):** 26.0.10 + Quill 2.0.3, 27.1.2, 28.0.2, 30.1.3. Los dos editores usan `quillHtmlValueGetter` (`src/app/_helpers/quill-value.helper.ts`) para guardar el mismo HTML que Quill 1; la 30 ya no reentra en la zona de Angular y el contador de `app-textarea-editor` necesita `markForCheck()`. El script global pasa a `quill/dist/quill.js` |
| `ngx-owl-carousel-o` | 5.1.1 | 5 ficheros (sliders, testimonios) | 6.0.3 | 7.0.5 | 14.0.2 | 15.0.2 | 16.0.1 | 17.0.1 | 18.0.1 | 19.0.2 | 20.1.1 | 21.0.3 | actualizar en cada salto; llega a 21 (no se sustituye). **Hecho (fase 5):** 18.0.1, 19.0.2, 20.1.1, 21.0.3 |
| `ngx-image-compress` | 11.0.3 | 1 fichero | 15.1.5 | 15.1.5 | 18.1.7 | 18.1.7 | 18.1.7 | 18.1.7 | 18.1.7 | 18.1.7 | 18.1.7 | 18.1.7 | peer `x.x.x`: decide el `minVersion`. 15.1.5 (`minVersion` 12) en Angular 12–13; 18.1.7 (`minVersion` 14) desde 14. **Hecho (fase 5): 18.1.7** en la 18 (se provee pero no se usa: las imágenes las comprime `ImageHelper`) |
| `ng-multiselect-dropdown` | 0.3.9 | `peca-report` | — | — | 1.0.0 | 1.0.0 | 1.0.0 | 1.0.0 | 1.0.0 | 1.0.0 | 1.0.0 | 1.0.0 | 1.0.0 no declara peers y es Ivy parcial con `minVersion` 14.0.0: se queda en 0.3.9 (View Engine, vía `ngcc`) en Angular 12–13 y pasa a 1.0.0 desde 14. Si 1.0.0 no compila, sustituir por `ng-select` múltiple |
| `ng2-charts` + `chart.js` | 2.4.3 / 2.9.4 | 5 + 3 ficheros | 3.1.2 | 3.1.2 | 4.1.1 | 4.1.1 | 5.0.4 | 6.0.1 | 7.0.0 | 8.0.0 | 9.0.0 | 10.0.0 | **sustituir en fase 2** por `ng2-charts` 3 + `chart.js` 3 (opciones nuevas: `scales.x/y`, `plugins.legend`), luego actualizar en cada salto; chart.js 4 desde ng2-charts 4. **Sustituida (fase 2): `ng2-charts` 3.1.2 + `chart.js` 3.9.1. Fase 5:** 7.0.0 + `chart.js` 4.6.3 en la 18 (`NgChartsModule` → `BaseChartDirective` y `provideCharts(withDefaultRegisterables())`), 8.0.0, 9.0.0, 10.0.0 |
| `ng2-smart-table` | 1.7.2 | 30 TS + 39 HTML/SCSS | → `angular2-smart-table` 2.0.8 | 2.4.0 | 2.10.1 | 2.10.1 | 3.8.0 | 3.8.0 | 4.1.1 | 4.1.1 | 4.1.1 | 4.2.0 | **sustituir en fase 2** (Angular 12) por `angular2-smart-table`; **Sustituida (fase 2): `angular2-smart-table` 2.0.8** (sigue siendo View Engine). `ng2-completer` 9.0.1 y `angular2-multiselect-dropdown` 5.0.4 se quedan como peers del fork hasta su 3.x (Angular 16). Tema de Nebular portado a `src/assets/scss/_angular2-smart-table.theme.scss` y `angular2-smart-table.prebuilt.css`. La clave de columna `editable` pasa a `isEditable`. **Fase 3:** 2.10.1; ninguna clave de compatibilidad funciona (`lookupSetting` compara `typeof x === undefined`): `sort` → `isSortable`, y `class` no es alias, hay que usar `classHeader`/`classContent`. **Fase 4:** 3.8.0 (adiós a `ng2-completer` y `angular2-multiselect-dropdown`); `filter: false` de columna → `isFilterable: false`, `filter.inputClass: 'form-control'` en todos los `settings`, y los renderers reciben los datos por `componentInitFunction`. **Fase 5:** 4.1.1 en la 18, 19 y 20 y 4.2.0 en la 21, con `lodash-es` 4.18.1. La 4.2.0 declara peers `18 - 22`, pero está compilada con `ChangeDetectionStrategy.Eager` y solo enlaza con Angular ≥ 21.2. De la 3.8 a la 4.x solo cambian dos selectores del tema (`_angular2-smart-table.theme.scss`, `angular2-smart-table.prebuilt.css`) |
| `@agm/core` | 1.1.0 | 5 ficheros + `geocode.service.ts` | → `@angular/google-maps` 12.2 | 13.3 | … | | | | | | | 21.2 | **Sustituida (fase 2): `@angular/google-maps` 12.2.13**; versión igual a la de Angular. Sigue con `@types/googlemaps`, que es de lo que depende la 12.2. **Fase 5:** 21.2.14; compila sin cambiar a `@types/google.maps` (queda para la fase 6) |
| `ng2-search-filter` | 0.5.1 | `Ng2SearchPipeModule` importado en `learning.module.ts`, **pipe sin uso en plantillas** | | | | | | | | | | | **Retirada (fase 2)**; no hace falta pipe propio |

## Librerías sin dependencia de Angular

| Paquete | Actual | Uso | Acción |
|---|---|---|---|
| `rxjs` | 6.6.7 | 130 ficheros | a 7.x en el salto que lo pida (Angular 14 lo admite; 16+ lo exige para NGXS 18). Migración automática de `ng update` + revisar `toPromise` |
| `zone.js`, `tslib`, `typescript` | 0.11.6 / 2.4 / 4.0.8 | — | con cada salto, las que pida `ng update`. **Fase 5:** `typescript` 5.5.4 → 5.8.3 → 5.9.3, `zone.js` 0.15.1 desde la 19, `tslib` 2.9.1 instalado (rango `^2.4.0`). Zoneless no entra |
| `lodash-es` | 4.17.21 (transitiva) | dependencia de `angular2-smart-table` | **Fase 5:** 4.18.1 en `package.json`, la que pide `angular2-smart-table` 4.2.0 |
| `bootstrap` (CSS + JS) + `jquery` | 4.6.2 / 3.6.0 | 42 ficheros; modales Bootstrap por `data-toggle` y `$('#…').modal('show')` | se mantienen en Bootstrap 4 + jQuery: no dependen de Angular y pasar a Bootstrap 5 cambia plantillas y aspecto (ver «Pendiente de decidir») |
| `@fortawesome/fontawesome-free`, `eva-icons`, `nebular-icons` | — | `angular.json` y `@nebular/eva-icons` | se mantienen |
| `katex` | 0.15.6 | script global (fórmulas de Quill) | revisar con Quill 2. **Fase 5:** se queda en 0.15.6; el build y los editores funcionan con Quill 2 |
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
| Node del contenedor | 14.15.3 | **22.23.5 desde la fase 5** (Angular 18 a 21; 18.20.8 en la fase 4, 16.20.2 en la fase 3). Imágenes anteriores etiquetadas `amblema-backoffice-node14` y `amblema-backoffice-node18`. Se pasó directamente a la 22 (la 20 ya no tiene soporte; Angular 20-21 y `@ng-select/ng-select` 20 exigen `^22.12`). **Fase 6: Node 24.23.0** (imagen etiquetada `amblema-backoffice-node22` para volver atrás). La 22 deja de tener soporte en abril de 2027 |
| `@types/node` | — | — | **Fase 5:** 22.20.7 (antes 18.19) |
| ESLint | 8.57.1 + `@angular-eslint` | — | **Fase 5:** `@angular-eslint/*` 18.4.3 → 19.8.1 → 20.7.0 → 21.4.0; `@typescript-eslint` 7.18.0 sin cambios. Recuento por salto en «Pendiente para la fase 6» |

## Acoplamientos a vigilar

- `angular.json > styles` carga CSS de `ngx-owl-carousel-o`, `ng-multiselect-dropdown`,
  Nebular prebuilt, Quill y el datepicker de `ngx-bootstrap`; cada actualización de esas
  librerías puede mover la ruta del CSS.
- `angular.json > scripts` carga jQuery, Bootstrap JS, KaTeX, Quill (global), Font Awesome
  y html2canvas fuera del bundle; con el builder `application` siguen soportados.
- `@types/googlemaps` (global) sustituido por `@types/google.maps` 3.67.1 en la fase 6 (`googlemaps` ya solo aparece en documentos históricos).
- **`@angular/cdk` ↔ Nebular 17:** la cdk se queda en 21.0.6 mientras Nebular importe `_VIEW_REPEATER_STRATEGY`. Un `ng update` o un `npm install` que la suba a 21.1+ rompe el build ("No matching export").
- **`angular2-smart-table` 4.2.0 ↔ Angular ≥ 21.2:** no bajar Angular de la 21.2 con esta versión.

## Pendiente para la fase 6 (anotado al cerrar la fase 5)

- **ESLint (fase 6b):** 116 problemas en la 18 (113 errores, 3 avisos, como en las fases 3 y 4)
  → 297 en la 19 (+180 `prefer-standalone`, que choca con la migración oficial a
  `standalone: false`, y +1 `no-output-native` por el `@Output() finish`) → 764 en la 20 (+467
  `prefer-inject`) → **1630 en la 21 (1627 errores, 3 avisos)**, +867
  `template/prefer-control-flow`. Las tres reglas nuevas del conjunto recomendado señalan las
  migraciones opcionales que no se hicieron. Además, `@typescript-eslint` 7.18 avisa de que
  TypeScript 5.9.3 no está entre las versiones que soporta.
- **Control flow (fase 6b):** el `ng update` de la 21 aplica la migración a `@if`/`@for` como
  obligatoria (112 ficheros). Se revirtió porque es un no objetivo y `*ngIf`/`*ngFor` siguen
  funcionando. El diff descartado está en
  `.superpowers/sdd/2026-12-07-angular-21-phase-5/task-8-control-flow-migration.diff` (carpeta
  ignorada por git: solo existe en la máquina local); se puede regenerar con
  `ng generate @angular/core:control-flow`. Quitaría los 867 errores de `prefer-control-flow`.
- **`@angular/cdk`:** subir a 21.2 cuando Nebular publique una versión sin
  `_VIEW_REPEATER_STRATEGY`.
- **`tsconfig.json`:** *cerrado en la fase 6*: `module: preserve` con `moduleResolution: bundler` (antes `commonjs`, que daba TS5095 en `tsc` y el IDE).
- **`src/main.ts`:** la migración de la 21 dejó una coma final en `bootstrapModule(...)`. Se deja
  tal cual (sin modernizar el estilo).
- **NG04014 con `ng serve` (*cerrado en la fase 6*):** la ruta `pages/requests` tenía a
  la vez `children` y `loadChildren` (igual que `content` y `report`). La validación de rutas solo
  corre en desarrollo, así que no afectaba a las builds de producción ni al E2E con `dist`. Era
  anterior a esta fase; se corrigió en ella quitando los `children` duplicados y añadiendo
  `pathMatch: "full"` a la redirección de `pages`.
- **`@types/googlemaps` → `@types/google.maps`** y **Node 24:** *cerrados en la fase 6*.
- **Comprobaciones manuales (*cerradas en la fase 6*):** las gráficas de línea borrosas se
  resolvieron con `devicePixelRatio: 2` (`enrolled-schools-chart`, `sponsor-status-chart`); el
  volteo del datepicker lo fija `datepicker-flip.spec.ts`; los colores del PDF de PECA y las listas
  anidadas de Quill 2 en la web pública se comprobaron sin necesidad de cambios. Solo quedan las
  comprobaciones manuales de Fidel (`.superpowers/sdd/2026-12-07-angular-21-phase-6/manual-checks.md`).

## Cierre de la fase 6 (2026-12-07)

**Cerrado en la fase 6:** NG04014 con `ng serve` (rutas `children` duplicadas de `requests`,
`content` y `report` y `pathMatch: "full"` en la redirección de `pages`), `@types/google.maps`,
`module: preserve`, Node 24.23.0, scripts de build reescritos y ficheros de despliegue sin uso
eliminados (`build.sh`, `deploy.sh`, `prod.Dockerfile`, `deploy.Dockerfile`, `server/`), rollback
del README con `git restore --source` sobre `dist/browser`, prueba de humo de producción
(`npm run smoke:prod`, service worker y actualización desde Angular 11), prueba del volteo del
datepicker, gráficas de línea con `devicePixelRatio: 2` y comprobaciones de la web pública y del
PDF de PECA.

**Dependencias (`npm audit`):** `crypto-js` 4.1.1 → 4.2.0 (exacta; la clave y el IV son crudos, así que el
cambio de PBKDF2 no afecta). Avisos de runtime 10 → 9. **Propuestas abiertas para Fidel** (no
aplicadas):

- `jspdf` 2.5.1 → 4.2.1 (salto mayor, aviso crítico; limpia `dompurify`, `canvg` y `fflate`;
  exige revisar los PDF).
- `xlsx` 0.18.5: sin arreglo en npm (solo tarball de la CDN del autor o sustituir la librería).
- `katex` 0.15.6 → 0.19.1: fuera del rango declarado.
- `@nebular/theme` 17.0.0 sigue con avisos y bloquea la cdk.
- `cryptography.ts`: clave fija y ECB con `crypto-js` (deprecada); probablemente código muerto,
  confirmar y retirar.
- `es5-ext`/`word-wrap` (cadena de build de `pdfmake`, bajo/moderado): no tocados.

**Siguen pendientes:**

- `@angular/cdk` 21.0.6 fijada por Nebular 17.0.0 (ver «Acoplamientos»).
- Rotar las credenciales de los antiguos `build.sh`/`deploy.sh` (siguen en el historial de git):
  primero el token de Docker Hub de `devbinaural` (activo; permite publicar
  `devbinaural/nginx-angular:latest`, la etiqueta que ejecuta producción) y después la contraseña
  de GitLab de `gitlab.binauraldev.com` (solo en comentarios). Revisar también las alertas de
  Dependabot. Propuesta **no aplicada**: fijar la imagen por digest en `docker-compose.yml`
  (`devbinaural/nginx-angular@sha256:5edccf37fbdfb050cce3c0e259e303025274b4e94a14f84a087ce368e6ce398e`).
- `/manifest.webmanifest` se sirve como `application/octet-stream` (nginx 1.17.8): propuesta
  `location = /manifest.webmanifest { default_type application/manifest+json; }` en
  `vhost-template.conf`, **no aplicada** (Fidel decidió no tocar el vhost).
- Propuesta de vhost, **no aplicada**, pendiente de Fidel (mejor junto con la anterior):
  `location = /index.html { add_header Cache-Control "no-cache"; }`. Un cliente sin service worker
  puede reutilizar un `index.html` de Angular 11 de la caché HTTP y pedir un `main-es2015.*.js`
  que ya no existe (404): página en blanco hasta forzar la recarga.
- Comprobaciones manuales de Fidel: `.superpowers/sdd/2026-12-07-angular-21-phase-6/manual-checks.md`.
- Siguiente paso del despliegue: el bundle de producción (`npm run build:prod` → `dist/browser`),
  solo con el visto bueno de Fidel.

## Cierre de la fase 6b (2026-12-07)

**ESLint en 0:** `ng lint` pasa de 1630 problemas (1627 errores y 3 avisos) a 0 errores y 0
avisos. `@typescript-eslint/*` queda en 8.74.0. Las plantillas usan `===` en todas partes (cada
`==` se revisó contra el tipo y ninguno se mantuvo); en `yearbook-details` hay 24 `x != null ? x :
y` convertidos a `x ?? y`; se quitaron 34 métodos de ciclo de vida vacíos y el `ngOnInit` vacío del
`@Injectable` `PDFReport`; el `@Output() finish` de `ProgressComponent` pasa a `finished` (27
enlaces `(finished)` en los padres).

**Migración del control flow hecha:** 112 ficheros (99 `.html` y 13 plantillas inline) pasan a
`@if`/`@for` con el esquema de Angular; `admin-year.component.html` se migró a mano porque el
esquema generaba un `@for` inválido (`let i = index` sin `;` en el origen). `prefer-control-flow`
queda en 0. No hay `else`, `ngSwitch` ni `trackBy` en el repositorio.

**Reglas desactivadas en `.eslintrc.json` (decisión de Fidel, 2026-12-07):**

- `@angular-eslint/prefer-inject` (466 avisos al planificar) y
  `@angular-eslint/prefer-standalone` (180): son modernizaciones (`inject()` y componentes
  standalone) fuera del alcance de esta actualización. Se retoman, si se quiere, en un cambio
  aparte.

**Vigilar:** `track item` en listas de primitivos (`peca-report.html`, `peca-pdf-report-template.html`,
`login.html`, `request-password.html`) puede emitir el aviso NG0955 (solo en desarrollo) si la
lista trae duplicados; en ese caso, cambiar a `track $index`.

**Registro visual:** sin cambios visuales en la fase 6b (ninguna referencia regenerada).

**`npm run lint:ci` (lo ejecuta el script de npm `prepush`; no hay hook de git):** ESLint pasa, pero `stylelint` falla con «No configuration
provided» porque no hay configuración de stylelint en el repositorio (ya era así antes de la
actualización). Pendiente de decidir: añadir configuración o quitarlo de `lint:ci`.

### Registro de cambios de las fases 6 y 6b para Fidel

**Qué ha cambiado:**

- Fase 6: NG04014 corregido, `@types/google.maps` y `module: preserve`, Node 24.23.0, scripts de
  build reescritos y ficheros de despliegue sin uso eliminados, rollback del README, prueba de humo
  de producción (`npm run smoke:prod`), prueba del datepicker, gráficas con `devicePixelRatio: 2`
  (el PDF exportado sale a 2x), comprobaciones de la web pública y de la plantilla PECA,
  `crypto-js` 4.2.0 y avisos de runtime de `npm audit` de 10 a 9.
- Fase 6b: control flow integrado en todas las plantillas, ESLint de 1630 a 0, reglas
  `prefer-inject` y `prefer-standalone` desactivadas, `README.md` con la sección de lint.
- Comprobaciones al cerrar la fase 6b: `verify:dist` 107 pasados y 4 omitidos (dos veces seguidas),
  `verify:mutating:dist` 41/41, `smoke:prod` 3/3 (después, con la vuelta atrás 21 → 11, 4/4) y `ng lint` en 0.

**Lo que te queda por hacer:**

- Las comprobaciones manuales de `.superpowers/sdd/2026-12-07-angular-21-phase-6/manual-checks.md`.
- Decidir las propuestas abiertas de dependencias (`jspdf` 2.5.1 → 4.2.1, `xlsx` 0.18.5,
  `katex` 0.19.1, Nebular 17.0.0 que bloquea la cdk, `cryptography.ts` probablemente muerto,
  `es5-ext`/`word-wrap`).
- Rotar las credenciales de los antiguos `build.sh`/`deploy.sh` (siguen en el historial): primero
  el token de Docker Hub de `devbinaural` (activo) y después la contraseña de GitLab (comentada).
  Revisar las alertas de Dependabot y decidir si se fija la imagen nginx por digest en
  `docker-compose.yml` (propuesta, no aplicada).
- Decidir las propuestas de vhost: `/manifest.webmanifest`
  (`location = /manifest.webmanifest { default_type application/manifest+json; }`) y
  `location = /index.html { add_header Cache-Control "no-cache"; }`.
- Confirmar qué rama hace pull el servidor de producción antes de desplegar.
- Decidir qué hacer con stylelint en `lint:ci` (ver arriba).
- Generar el bundle de producción (`npm run build:prod` → `dist/browser`), hacer el push y
  desplegar, cuando des el visto bueno.

## Pendiente para después de esta actualización

- **Bootstrap 4 → 5** (Fidel, 2026-12-01: fuera de esta actualización, se retoma después).
  Bootstrap 4 no tiene mantenimiento desde 2023. Pasar a la 5 cambia los atributos
  `data-toggle`/`data-target`, quita la dependencia de jQuery y altera el aspecto.
