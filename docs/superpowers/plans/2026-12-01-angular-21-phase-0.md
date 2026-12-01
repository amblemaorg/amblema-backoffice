# Actualización a Angular 21 — Fases 0 y 0b: limpieza, inventario y ampliación del E2E

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Dejar el backoffice en Angular 11 sin peso muerto, con un inventario de dependencias que guíe los saltos, y con el E2E cubriendo gráficas, exportaciones y mapa antes de tocar ninguna librería.

**Architecture:** Este plan cubre solo las fases 0 y 0b del diseño. Las fases 1 a 6 se planifican cada una al empezarla (ver «Hoja de ruta»), porque lo que rompe cada `ng update` solo se conoce al ejecutarlo; el inventario de la tarea 2 es la entrada de esos planes. El E2E nuevo se toma en Angular 11 y se convierte en referencia: a partir de aquí, cualquier cambio en un PDF, un XLSX, una gráfica o el mapa salta en el E2E.

**Tech Stack:** Angular 11.2 / Node 14 (contenedor `amblema-backoffice-dev-qa`), Playwright 1.52 (`e2e-playwright/`, Node del host), `pdfjs-dist` y `exceljs` (solo en `e2e-playwright`), backend Flask + `seed_qa.py` en `amblema---backend`.

**Spec:** `docs/superpowers/specs/2026-12-01-angular-21-upgrade-design.md`

## Global Constraints

- Rama `actualizacion-stack` en `amblema-backoffice` y, si se toca el seed, en `amblema---backend`.
- Backend siempre con `docker compose -f docker-compose.yml -f docker-compose.e2e.yml up -d` (correo bloqueado, BD `amblema_qa`). Nunca llamar a `/cron/*`.
- Build de E2E: `npm run build:dist` (configuración por defecto, API local). Nunca `--configuration=production`.
- `maxDiffPixels: 50` no se toca. Las referencias se regeneran solo a propósito y con doble verificación antes del commit.
- Usuarios del seed con email `@example.invalid` y contraseña de 8 caracteres; usuarios creados por formulario con `@example.test`.
- `src/` no cambia su comportamiento en este plan: solo se eliminan dependencias y ficheros sin uso.
- Dependencias de `e2e-playwright` con versión exacta (sin `^`).
- Sin TDD (preferencia de Fidel): primero el cambio y después la prueba que lo fija.

## Review Focus

- **Fechas en exportaciones:** los PDF y XLSX suelen llevar la fecha de generación o el año escolar; el normalizador debe enmascarar la fecha del día para que la referencia no caduque mañana (prueba: ejecutar con `page.clock` fijado a dos días distintos da el mismo snapshot → tarea 4).
- **Formato numérico y de fecha local (`es-VE`):** un cambio de `DatePipe`/`DecimalPipe` entre versiones de Angular cambia el texto exportado; el snapshot debe guardar el texto tal cual, sin normalizar números (tarea 4).
- **Exportación vacía:** si el seed no tiene datos para un informe, el fichero sale con cabeceras y nada más y la prueba no protege nada; cada snapshot debe tener al menos una fila de datos (aserción explícita en tarea 5).
- **Popup de jsPDF bloqueado:** `graph-pdf.service.ts` abre el PDF con `window.open(bloburl)`; si la prueba no captura el popup, la exportación de gráficas queda sin cubrir en silencio (tarea 5).
- **Stub de Google Maps cambia las capturas existentes:** al dejar de abortar el script, el contenedor del mapa puede cambiar de tamaño; `verify:dist` debe seguir en verde sin regenerar referencias de `readonly` (tarea 3).

---

## Hoja de ruta (planes siguientes)

| Plan | Fases del diseño | Se escribe cuando |
|------|------------------|-------------------|
| Este | 0, 0b | — |
| 2 | 1 (11→12) y 2 (sustitución de librerías View Engine) | Al cerrar este plan, con el inventario |
| 3 | 3 (12→15, Node 16/18, ESLint) | Al cerrar el plan 2 |
| 4 | 4 (15→17, fin de `ngcc`, builder `application`) | Al cerrar el plan 3 |
| 5 | 5 (17→21) | Al cerrar el plan 4 |
| 6 | 6 (Docker, scripts, SW, README, limpieza) | Al cerrar el plan 5 |

Cada plan termina en su punto de control del diseño y presenta a Fidel el registro de cambios visuales acumulado.

---

### Task 1: Retirar dependencias, SSR y tests unitarios sin uso

Decisión del plan: los 23 `*.spec.ts` de Karma son en su mayoría stubs generados (`should create`) y Protractor no existe en Angular moderno; el oráculo del proyecto es el E2E de Playwright. Se retiran ahora para no arrastrarlos por diez saltos.

**Files:**
- Modify: `package.json`, `package-lock.json`, `angular.json` (targets `server`, `test`, `e2e`; `styles`/`scripts` sin cambios)
- Delete: `server.ts`, `tsconfig.server.json`, `webpack.server.config.js`, `karma.conf.js`, `src/test.ts`, `tsconfig.spec.json`, `e2e/` (Protractor), `src/**/*.spec.ts`, `package-lock-res.json`, `yarn.lock`, `outdated-packages.txt`
- Modify: `tsconfig.app.json` / `src/tsconfig.app.json` (quitar exclusiones de `*.spec.ts` si quedan huérfanas)

**Interfaces:**
- Produces: `package.json` sin las dependencias retiradas; scripts `test`, `test:coverage`, `e2e`, `pree2e` eliminados.

- [ ] **Step 1: Confirmar que no se usan.** Para cada paquete de esta lista, `grep -rn` en `src/`, `angular.json` y `server/` debe dar 0 resultados (los conteos ya medidos dan 0): `i`, `npm`, `uninstall`, `express`, `@types/express`, `pdfkit`, `ng2-completer`, `date-fns`, `@nebular/date-fns`, `@nebular/moment`, `@angular/platform-server`, `lite-server`, `ts-loader`, `webpack-cli`, `@schematics/angular`. `src/main.server.ts` no existe: el target `server` está roto.
- [ ] **Step 2: Desinstalar dentro del contenedor** (Node 14, mismo `npm` que generó el lock), sin `npm install` en limpio para no mover versiones transitivas:

```bash
docker exec -w /app amblema-backoffice-dev-qa npm uninstall i npm uninstall express @types/express pdfkit ng2-completer date-fns @nebular/date-fns @nebular/moment @angular/platform-server lite-server ts-loader webpack-cli @schematics/angular protractor karma karma-chrome-launcher karma-cli karma-coverage-istanbul-reporter karma-jasmine karma-jasmine-html-reporter karma-spec-reporter jasmine-core jasmine-spec-reporter @types/jasmine @types/jasminewd2
```

- [ ] **Step 3: Borrar los ficheros listados y los targets `server`, `test` y `e2e` de `angular.json`; quitar los scripts `test`, `test:coverage`, `pree2e` y `e2e` de `package.json`.**
- [ ] **Step 4: Verificar que `git diff package-lock.json` solo elimina entradas** (ninguna versión de paquete restante cambia):

Run: `git diff package-lock.json | grep '^+' | grep '"version"'`
Expected: sin salida.

- [ ] **Step 5: Build y E2E de solo lectura.**

Run: `cd e2e-playwright && npm run build:dist && npm run verify:dist`
Expected: build sin errores; `readonly` en verde y recuentos de `amblema_qa` sin cambios.

- [ ] **Step 6: Commit** — `Remove unused dependencies, SSR target and Karma/Protractor tooling`.

### Task 2: Inventario de dependencias

**Files:**
- Create: `docs/superpowers/specs/2026-12-01-angular-21-dependency-inventory.md`

**Interfaces:**
- Produces: la tabla que consumen los planes 2 a 6: por paquete, `uso` (ficheros), `versión actual`, `versión por cada Angular 12…21` (la mínima que lo soporta según su `peerDependencies`), `acción` (`actualizar` / `sustituir por X en fase N` / `retirar`) y `riesgo` (qué API cambia).

- [ ] **Step 1: Listar los paquetes que quedan en `package.json`** y sus ficheros de uso (`grep -rl` en `src/` y `angular.json`, incluidos `styles`/`scripts`).
- [ ] **Step 2: Para cada paquete con peer dependency de Angular**, obtener con `npm view <pkg>@<ver> peerDependencies` la versión que corresponde a cada Angular de 12 a 21, y contrastar los cambios incompatibles con context7. Paquetes obligatorios: `@nebular/*`, `@ngxs/*`, `ngx-bootstrap`, `@ng-select/ng-select`, `ngx-mask`, `ngx-quill`, `ngx-owl-carousel-o`, `ngx-image-compress`, `ng-multiselect-dropdown`, `ng2-search-filter`, `ng2-smart-table`, `ng2-charts`, `@agm/core`.
- [ ] **Step 3: Fijar la acción de las sustituciones** con la tabla del diseño como punto de partida (`ng2-smart-table` → `angular2-smart-table`, `@agm/core` → `@angular/google-maps`, `ng-multiselect-dropdown` → `@ng-select/ng-select` o versión mantenida, `ng2-search-filter` → pipe propio, `ng2-charts` 2 + `chart.js` 2 → actuales). Para `ngx-owl-carousel-o`, decidir si llega a Angular 21 o en qué fase se sustituye.
- [ ] **Step 4: Registrar los acoplamientos globales:** `jquery`, `bootstrap.min.js` y `katex`/`quill` cargados en `angular.json > scripts`; `bootstrap` 4 frente a la versión que pida `ngx-bootstrap` al final; Quill 1 → 2 con `ngx-quill` (diff de payload previsto en blog y contenidos).
- [ ] **Step 5: Commit** — `Add the dependency inventory for the Angular 21 upgrade`.

### Task 3: Stub local de Google Maps y prueba del mapa

Hoy `fixtures.ts` aborta `maps.googleapis.com`, así que el mapa no se inicializa y no se prueba. Se sirve en su lugar un stub que implementa la parte mínima de `google.maps` y registra lo que el frontal le pide. Así, la prueba sirve igual con `@agm/core` que con `@angular/google-maps`, porque las dos acaban creando `google.maps.Map` y `google.maps.Marker`.

**Files:**
- Create: `e2e-playwright/tests/maps-stub.ts`
- Modify: `e2e-playwright/tests/fixtures.ts:92` (sustituir el `route.abort()` de Maps por el stub; `MAP_SELECTOR` sigue enmascarado)
- Create: `e2e-playwright/tests/map.spec.ts` (proyecto `readonly`)

**Interfaces:**
- Produces:
  - `MAPS_STUB_SCRIPT: string`: el JS servido para cualquier `https://maps.googleapis.com/maps/api/js*`. Define `google.maps.{Map, Marker, LatLng, LatLngBounds, Geocoder, event, MapTypeId, ControlPosition, Size, Point}` como stubs; invoca el callback de la query (`callback=`) si existe.
  - `window.__mapsCalls: { maps: {center: {lat:number,lng:number}, zoom:number}[]; markers: {lat:number,lng:number}[]; geocode: object[] }`.
  - `serveMapsStub(route: Route): Promise<void>`: atiende scripts con el stub y aborta tiles y estáticos de `maps.gstatic.com`.
  - `readMapsCalls(page: Page): Promise<MapsCalls>`.
  - El `Geocoder.geocode` del stub responde `OK` con un resultado fijo y registra la petición.

- [ ] **Step 1: Escribir `maps-stub.ts` y conectarlo en `fixtures.ts`.**
- [ ] **Step 2: Escribir `map.spec.ts`**, con un test por pantalla que monta mapa: el formulario de escuela (`geo-map`, alta o edición de escuela en Registro), el detalle de una solicitud de creación (`creation-requests`) y el de una solicitud de proyecto (`project-requests`), usando las del seed. Aserciones:

```ts
const calls = await readMapsCalls(page);
expect(calls.maps.length).toBeGreaterThan(0);
expect(calls.maps.at(-1)!.center).toEqual(SEED_SCHOOL_COORDS); // coordenadas del seed, desde tests/data.ts
expect(calls.markers).toContainEqual(SEED_SCHOOL_COORDS);
```

Si el seed no da coordenadas a esas entidades, se añaden en la tarea 6 y `SEED_SCHOOL_COORDS` va a `tests/data.ts`.

- [ ] **Step 3: Ejecutar la prueba nueva.**

Run: `cd e2e-playwright && npx playwright test tests/map.spec.ts --project=readonly`
Expected: PASS.

- [ ] **Step 4: Comprobar que el stub no cambia las capturas existentes.**

Run: `npm run verify:dist`
Expected: verde sin regenerar ninguna referencia de `readonly`. Si alguna cambia, se iguala el tamaño del contenedor que pinta el stub al del mapa abortado; nunca se regenera la referencia.

- [ ] **Step 5: Commit** — `Serve a recording Google Maps stub in E2E and cover the map screens`.

### Task 4: Normalizadores de PDF y XLSX

**Files:**
- Modify: `e2e-playwright/package.json` (devDependencies exactas: `pdfjs-dist`, `exceljs`; las versiones, las últimas estables compatibles con Node 22, se fijan al instalar)
- Create: `e2e-playwright/tests/exports.ts`
- Create: `e2e-playwright/tests/exports-normalize.spec.ts` (sin navegador; proyecto `readonly`)

**Interfaces:**
- Produces:
  - `pdfToText(buffer: Buffer): Promise<string[][]>`: líneas de texto por página, en orden de lectura (agrupadas por coordenada `y` de `pdfjs-dist`).
  - `xlsxToSnapshot(buffer: Buffer): Promise<SheetSnapshot[]>`, donde `SheetSnapshot = { name: string; merges: string[]; rows: { cells: { ref: string; value: string; bold?: true; fill?: string; color?: string }[] }[] }`. Solo celdas con valor o estilo no por defecto; valor como texto mostrado.
  - `maskVolatile(text: string): string`: sustituye la fecha y la hora de hoy (en `es-VE`, `dd/MM/yyyy`, `yyyy-MM-dd` y el texto largo) por `<HOY>`. No toca otras fechas ni los números.
  - `downloadOf(page: Page, trigger: () => Promise<void>): Promise<{ name: string; buffer: Buffer }>` (evento `download`).
  - `popupPdfOf(page: Page, trigger: () => Promise<void>): Promise<Buffer>` (evento `popup`; lee el `blob:` con `fetch` dentro del popup).
- Los snapshots se guardan como JSON con `expect(JSON.stringify(x, null, 2)).toMatchSnapshot('<nombre>.json')`.

- [ ] **Step 1: Instalar las dependencias con versión exacta y escribir `exports.ts`.**
- [ ] **Step 2: Escribir `exports-normalize.spec.ts`**, que genera en memoria con `exceljs` un XLSX con una celda en negrita y un relleno, y comprueba que `xlsxToSnapshot` lo devuelve con `bold: true` y `fill`. Además, que `maskVolatile('Generado el 01/12/2026')` produce `'Generado el <HOY>'` con el reloj del sistema fijado a ese día, y que con el reloj en otro día deja la fecha tal cual.
- [ ] **Step 3: Ejecutarla.**

Run: `npx playwright test tests/exports-normalize.spec.ts --project=readonly`
Expected: PASS.

- [ ] **Step 4: Commit** — `Add PDF and XLSX normalizers for export snapshots`.

### Task 5: Pruebas de exportación de informes

**Files:**
- Create: `e2e-playwright/tests/exports.spec.ts` (proyecto `readonly`; las exportaciones no escriben, y `verify:dist` lo garantiza con los recuentos)
- Create: `e2e-playwright/tests/exports.spec.ts-snapshots/*.json`

**Interfaces:**
- Consumes: `downloadOf`, `popupPdfOf`, `pdfToText`, `xlsxToSnapshot`, `maskVolatile` (tarea 4).

- [ ] **Step 1: Localizar en la UI el disparador de cada exportación** (la ruta ya está; seleccionar proyecto, año o filtros con los datos del seed) y escribir un test por cada una:

| Test | Ruta | Fichero | Origen en `src/` |
|------|------|---------|------------------|
| `diagnostic xlsx` | `/pages/report/diagnostic-report` | XLSX | `diagnostic-report.component.ts` (`table_to_book` + estilos) |
| `peca xlsx` y `peca pdf` | `/pages/report/peca-report` | XLSX, PDF | `peca-report.component.ts`, `pdf-peca-report.service.ts` |
| `sponsor xlsx` | `/pages/report/sponsor-report` | XLSX | `sponsor-report.component.ts` |
| `coordinator xlsx` | `/pages/report/coordinator-report` | XLSX | `coordinator-report.component.ts` |
| `school xlsx` | `/pages/report/school-report` | XLSX | `school-report.component.ts` |
| `teacher xlsx` | `/pages/report/teacher-report` | XLSX | `teacher-report.component.ts` |
| `math olympics pdf` | `/pages/report/math-olympics-report` | PDF | `pdf-report-math.service.ts` |
| `pdf-report` (las tres salidas de `pdf-report.service.ts:431,1500,1939`) | donde las dispare la UI | PDF | `pdf-report.service.ts` |
| `graph pdf` | informes gráficos que usan `graph-pdf.service.ts` | PDF (popup) | `graph-pdf.service.ts` |

Aserciones de cada test:

```ts
expect(name).toMatch(/\.xlsx$/);                 // o \.pdf$
const snap = await xlsxToSnapshot(buffer);       // o pdfToText
expect(dataRowCount(snap)).toBeGreaterThan(0);   // ninguna exportación vacía
expect(maskVolatile(JSON.stringify(snap, null, 2))).toMatchSnapshot('<test>.json');
```

El nombre del fichero también se snapshotea, con `maskVolatile` aplicado.

- [ ] **Step 2: Si una exportación sale vacía con el seed actual, anotarla para la tarea 6 y dejar su test con `test.fixme` hasta entonces.**
- [ ] **Step 3: Ejecutar y generar las referencias.**

Run: `npx playwright test tests/exports.spec.ts --project=readonly --update-snapshots`, y después dos veces sin `--update-snapshots`.
Expected: las dos pasadas siguientes en verde.

- [ ] **Step 4: Revisar a mano tres snapshots** (un XLSX con estilos, un PDF de `pdfmake`, el PDF del popup) frente al fichero abierto en un visor, para confirmar que el normalizador captura lo que se ve.
- [ ] **Step 5: Commit** — `Cover report exports with normalized PDF/XLSX snapshots`.

### Task 6: Datos del seed para gráficas, exportaciones y mapa

**Files:**
- Modify: `amblema---backend/scripts/seed_qa.py` (rama `actualizacion-stack`)
- Modify: `e2e-playwright/tests/data.ts` (constantes nuevas como `SEED_SCHOOL_COORDS`)

- [ ] **Step 1: Revisar las capturas actuales** de `report-enrolled-schools`, `report-sponsor-status` y de los informes con `quarterly-graph`, y la de `yearbook-details` (`graphic-bar`). Para cada gráfica, anotar si se pinta con datos o vacía.
- [ ] **Step 2: Ampliar el seed** con lo mínimo para que tengan datos:
  - cada gráfica vacía del paso 1;
  - cada exportación marcada como `fixme` en la tarea 5;
  - las coordenadas de la escuela y de las solicitudes de la tarea 3.

  Se mantienen las reglas del seed: emails `@example.invalid`, contraseñas de 8 caracteres y negativa a trabajar contra una BD que no termine en `_qa`.
- [ ] **Step 3: Si una gráfica no sale en ninguna pantalla capturada,** añadir su ruta a `tests/data.ts` (y al test de detalle que corresponda) para que `readonly` la capture.
- [ ] **Step 4: Reseed, quitar los `fixme` y regenerar a propósito** las referencias afectadas (las pantallas de gráficas y las exportaciones), con doble verificación.

Run: `docker exec -w /home amblema_development_back python scripts/seed_qa.py --reset`, después `npm run verify:dist` dos veces y `npm run verify:mutating:dist`.
Expected: todo en verde. Si los cambios del seed alteran un snapshot de `mutating` o de otras pantallas, se revisa el diff y se regenera solo la referencia que el dato nuevo explica.

- [ ] **Step 5: Commit en cada repo** — backend: `Seed data for report charts, exports and maps`; backoffice: `Capture report charts with seeded data`.

### Task 7: Punto de control de las fases 0 y 0b

**Files:**
- Modify: `e2e-playwright/README.md` (sección nueva: stub de Maps, exportaciones, normalizadores y cómo regenerar sus snapshots)
- Create: `docs/superpowers/specs/2026-12-01-angular-21-visual-changes.md` (registro de cambios visuales, vacío, con la plantilla de entrada: fase, pantalla/test, captura antes/después, causa, changelog)

- [ ] **Step 1: Build limpio y suite completa dos veces seguidas.**

Run: `npm run build:dist && npm run verify:dist && npm run verify:dist && npm run verify:mutating:dist`
Expected: todo en verde y recuentos de `amblema_qa` sin cambios.

- [ ] **Step 2: Escribir la sección del README y la plantilla del registro.**
- [ ] **Step 3: Commit** — `Document the extended E2E baseline and add the visual changes log` — y push de los dos repos tras el visto bueno de Fidel.
