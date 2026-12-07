# Actualización a Angular 21 — Fase 5: Angular 17 → 21, Node 22, NGXS 18+, chart.js 4 y Quill 2

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Dejar el backoffice en Angular 21.2 con Node 22, con todas las librerías con dependencia de Angular en su versión para la 21 (Nebular 17, NGXS 21, `ngx-quill` 30 con Quill 2, `ng2-charts` 10 con chart.js 4, `angular2-smart-table` 4), y el E2E completo en verde en la 21, con los cambios visuales y de payload anotados.

**Architecture:** Primero se fija, aún en la 17 con Quill 1, el HTML que guarda el editor, porque ningún `mutating` lo cubre hoy y el salto a la 18 obliga a pasar a Quill 2 (`ngx-quill` 24 solo admite la 17). Después, un salto de Angular por tarea (18, 19, 20 y 21), cada uno con las librerías cuyo peer excluye la versión nueva, a versión exacta y con las migraciones oficiales. Las librerías que la 18 no obliga a mover pero que hay que actualizar (chart.js 4, `angular2-smart-table` 4, `ngx-image-compress`) van en tareas propias justo después del salto a la 18, para que sus diffs no se mezclen con los del salto. Node 22 entra tras la 18, la primera que lo admite. Cierra el punto de control de la 21.

**Tech Stack:** Angular 17.3 → 18.2 → 19.2 → 20.3 → 21.2; Node 18.20.8 → 22.23.5; TypeScript 5.4 → 5.5 → 5.8 → 5.9; Nebular 13 → 14 → 15 → 16 → 17; NGXS 3.8 → 18 → 19 → 20 → 21; Quill 1.3.7 → 2.0.3; chart.js 3.9 → 4.6; Playwright 1.52 (`e2e-playwright/`); backend Flask + `seed_qa.py` (`amblema---backend`, rama `actualizacion-stack`).

**Ejecución:** subagentes (`superpowers:subagent-driven-development`): un implementador y un revisor nuevos por tarea, y revisión final de la fase completa por un revisor nuevo. Decisión de Fidel del 2026-12-07, con el plan revisado: Node 22.23.5, `ng-multiselect-dropdown` 1.0.0 se queda, y un diff del HTML de Quill 2 se para y se consulta.

**Spec:** `docs/superpowers/specs/2026-12-01-angular-21-upgrade-design.md` (inventario: `docs/superpowers/specs/2026-12-01-angular-21-dependency-inventory.md`; registro visual: `docs/superpowers/specs/2026-12-01-angular-21-visual-changes.md`).

## Global Constraints

- Rama `actualizacion-stack` en `amblema-backoffice` (y en `amblema---backend` solo para la seed; si un salto obliga a tocar lógica del backend, se para y se consulta).
- Backend siempre con `docker compose -f docker-compose.yml -f docker-compose.e2e.yml up -d` (correo bloqueado, BD `amblema_qa`). Nunca llamar a `/cron/*`.
- Build de E2E: `npm run build:dist` (configuración por defecto, API local). Nunca `--configuration=production` para el E2E.
- `maxDiffPixels: 50` no se toca. Las referencias se regeneran solo a propósito y con doble verificación antes del commit.
- Política de diffs (spec): diff visual legítimo de una librería → se acepta sin parar, se regenera con doble verificación y se anota en el registro visual. Regresión → se corrige. **Diff en un payload de escritura (`mutating`) → se para y se consulta a Fidel.**
- Versiones exactas (tabla de «Decisiones»), nunca `@latest`. Nunca `--force` ni `--legacy-peer-deps`.
- Método de salto (fases 2 a 4): poner las versiones exactas en `package.json`, quitar de `package-lock.json` solo las entradas de los paquetes que cambian, `npm install`, y después `NG_DISABLE_VERSION_CHECK=1 ./node_modules/.bin/ng update <pkg> --migrate-only --from=<old> --to=<new> --allow-dirty` para `@angular/core`, `@angular/cli`, `@angular/cdk`, `@nebular/theme`, `@angular-eslint/schematics` y, si publica migraciones, `@ngxs/store`. Las migraciones que reescriban rangos con `^` se vuelven a fijar a la versión instalada.
- `npm install` y `ng` se ejecutan como root en el contenedor `amblema-backoffice-dev-qa`, en `/app`, con `./node_modules/.bin/ng` (no `npx`).
- Cada paso largo (install, build, suites) va en segundo plano con un monitor que informa a Fidel cada 2 minutos, en una línea.
- No se moderniza el estilo del código ni se corrigen bugs conocidos del frontal. Las migraciones automáticas se aceptan tal cual; las opcionales (control flow, `inject()`, standalone, signals, zoneless) no se ejecutan. Los errores de ESLint no se corrigen (fase 6b): se anota el recuento en cada salto.
- Sin TDD (preferencia de Fidel): primero el cambio y después la prueba que lo fija. Excepción, como en la fase 4: las referencias de payload nuevas se escriben con el código antiguo.
- Verificación por salto (más estricta que el mínimo del spec, porque NGXS, Quill y los formularios cambian en todos los saltos): `npm run build:dist && npm run verify:dist && npm run verify:mutating:dist`.
- Ramas locales por versión: `angular18` … `angular21` al cerrar cada salto. Push solo cuando Fidel lo pida.
- Ledger de la ejecución: `.superpowers/sdd/2026-12-07-angular-21-phase-5/progress.md`.

## Decisiones tomadas al planificar (rulings del plan)

Comprobado el 2026-12-07 en el registro de npm (peers, `engines.node`) y en el tarball de `quill` 2.0.3.

| Paquete | Hoy (17.3) | 18 | 19 | 20 | 21 |
|---|---|---|---|---|---|
| `@angular/*` | 17.3.12 | 18.2.14 | 19.2.25 | 20.3.36 | 21.2.27 |
| `@angular/cli`, `@angular-devkit/build-angular` | 17.3.17 | 18.2.21 | 19.2.27 | 20.3.43 | 21.2.32 |
| `@angular/cdk`, `@angular/google-maps` | 17.3.10 | 18.2.14 | 19.2.19 | 20.2.14 | 21.2.14 |
| `@nebular/theme`, `auth`, `eva-icons` | 13.0.0 | 14.0.2 (peer `^18.1.2`) | 15.0.0 (peer `^19.1.6`) | 16.0.0 | 17.0.0 |
| `@ngxs/store` | 3.8.2 | 18.1.6 | 19.0.0 | 20.1.0 | 21.0.0 |
| `ngx-quill` / `quill` | 24.0.5 / 1.3.7 | 26.0.10 / 2.0.3 | 27.1.2 | 28.0.2 | 30.1.3 |
| `ngx-bootstrap` | 12.0.0 | 19.0.0 (peer `^18.0.1`) | 19.0.2 | 20.0.2 | 21.2.2 (peer `^21.2.0`) |
| `@ng-select/ng-select` | 12.0.7 | 13.9.1 | 14.9.0 | 20.7.0 (Node `^22.12`) | 21.8.2 |
| `ngx-owl-carousel-o` | 17.0.1 | 18.0.1 | 19.0.2 | 20.1.1 | 21.0.3 |
| `ng2-charts` / `chart.js` | 3.1.2 / 3.9.1 | 7.0.0 / 4.6.3 (tarea 4) | 8.0.0 | 9.0.0 | 10.0.0 |
| `angular2-smart-table` | 3.8.0 (peer `16 - 20`) | 4.2.0 (tarea 5; peer `18 - 22`) | 4.2.0 | 4.2.0 | 4.2.0 |
| `ngx-image-compress` | 15.1.5 | 18.1.7 (tarea 5) | 18.1.7 | 18.1.7 | 18.1.7 |
| `ngx-mask` | 19.0.0 | 19.0.0 | 19.0.0 | 19.0.0 | 21.1.0 (peer `^21`) |
| `@angular-eslint/*` | 17.5.3 | 18.4.3 | 19.8.1 | 20.7.0 | 21.4.0 |
| `typescript` | 5.4.5 | 5.5.4 (`>=5.4 <5.6`) | 5.8.3 (`>=5.5 <5.9`) | 5.9.3 (`>=5.8`) | 5.9.3 (`>=5.9`) |
| `zone.js` | 0.14.10 | 0.14.10 | 0.15.1 | 0.15.1 | 0.15.1 |
| Node (imagen) | 18.20.8 | 22.23.5 (tarea 3) | 22.23.5 | 22.23.5 | 22.23.5 |

- **El salto a la 18 arrastra tres cambios con riesgo de payload a la vez:** `ngx-quill` 24 tiene peer `^17` y la 26 exige Quill 2, y `@ngxs/store` 3.8.2 tiene peer `<18`. No se pueden separar sin forzar peers. Por eso la tarea 1 fija antes el HTML del editor, y la verificación `mutating` de la tarea 2 atribuye cualquier diff por spec: si es del editor, es Quill; si es de otro formulario, es NGXS o `ngx-bootstrap` 19.
- **Quill 2:** `dist/quill.min.js` ya no existe (el tarball trae `dist/quill.js` y `dist/quill.core.js`). El script global de `angular.json` pasa a `./node_modules/quill/dist/quill.js`; las tres hojas de estilo conservan su ruta. La barra del editor solo usa negrita, cursiva, subrayado, tachado, enlace y cita (`TEXTAREA_EDITOR_MODULES`; las listas están comentadas), así que no aplica el cambio de marcado de listas de Quill 2. Si el HTML guardado cambia, se para y se consulta. Opción a proponer: un `valueGetter` del componente que devuelva `quill.root.innerHTML`, como hacía Quill 1, en vez del HTML semántico.
- **NGXS:** `src/` solo usa `@ngxs/store` (127 imports, 63 ficheros con `@Select`, 4 `ofAction*`). `@ngxs/logger-plugin` no se importa y `@ngxs/storage-plugin` está comentado en `pages.module.ts:101`: los dos se desinstalan en la tarea 2 en vez de subirlos de versión. `@Select` está deprecado desde NGXS 18, pero sigue funcionando y no se reescribe (no objetivo). Si la 18 cambia valores por defecto de `selectorOptions` (`suppressErrors`, `injectContainerState`) respecto a la 3.8, se fijan explícitamente los de la 3.8 en `NgxsModule.forRoot` (`app.module.ts:54`) para no cambiar el comportamiento.
- **Node 22.23.5, no 20 ni 24:** el spec pide «Node 20 o 22 LTS»; la 20 ya está sin soporte (abril de 2026) y Angular 17 aún no admite la 22 (`^18.13 || ^20.9`). La 18 y la 19 admiten `>=22.0`, y la 20 y la 21, `^22.12`; `@ng-select/ng-select` 20.7.0 exige `^22.12`. Un solo cambio de imagen tras la 18 sirve hasta la 21. La 22 deja de tener soporte en abril de 2027: valorar Node 24 en la fase 6. `@types/node` pasa a la 22.20.7.
- **chart.js 4 en una tarea propia (tarea 4):** `ng2-charts` 3.1.2 tiene peer `>=11` y no obliga a moverse en la 18. Desde la 6, `NgChartsModule` desaparece: se importa `BaseChartDirective` en los dos módulos que usan gráficas (`graphic-report.module.ts`, `requests-validate-information.module.ts`) y se registra `provideCharts(withDefaultRegisterables())` en `AppModule`. La API de opciones de chart.js 4 se adapta solo donde no compile o cambie de aspecto (referencias `exports.spec.ts-snapshots/*-chart-linux.png` y capturas de los informes).
- **`angular2-smart-table` 4.2.0 en una tarea propia (tarea 5):** la 3.8.0 admite hasta la 20, pero la 21 exige la 4.x. Se mueve en la 18 para que sus diffs no se mezclen con los del último salto. Antes de tocar nada, leer su changelog de 3.8 a 4.2.0 (README y releases del repo `angular2-smart-table`). Lo que la fase 4 ajustó (`isFilterable`, `filter.inputClass`, `componentInitFunction`, el triángulo de orden en `styles.scss`, el `RequestsServerDataSource`) se revisa contra la 4.x.
- **`ngx-image-compress` 18.1.7** (peer `x.x.x`, `minVersion` 14) en la tarea 5: es la última y la versión que corresponde desde la 14. Un solo uso (`reactive-input-file.module.ts`).
- **`ngx-mask` se queda en 19.0.0 hasta la 21:** su peer `>=14` y su `minVersion` 14 valen de la 18 a la 20. En la 21 pasa a 21.1.0 (peer `^21`). Misma API standalone.
- **`ng-multiselect-dropdown` 1.0.0 se queda:** sin peers y con `minVersion` 14, compila con el linker de las versiones nuevas. Si en algún salto deja de compilar, se sustituye por `ng-select` en modo múltiple en ese salto (un uso: `peca-report`, cubierto por la captura `report-peca`).
- **`@types/googlemaps` → `@types/google.maps` 3.67.1** en la tarea 2, si `@angular/google-maps` 18 lo exige para compilar (acoplamiento anotado en el inventario). Si compila igual, se deja para la fase 6.
- **Migraciones con efecto conocido:** la 19 añade `standalone: false` a los componentes, directivas y pipes de `NgModule` (aceptado tal cual). La 21 hace explícita la detección de cambios con zone.js (`provideZoneChangeDetection`) para las apps que ya la usan: se acepta. Zoneless no entra (no objetivo).

## Review Focus

- **HTML del editor con espacios dobles, líneas vacías y formato combinado** (Quill 2 genera HTML semántico y puede convertir espacios en `&nbsp;` o quitar `<p><br></p>`): el texto guardado debe ser el mismo que con Quill 1. Prueba: `blog: create a post with formatted text` en la tarea 1.
- **Contador y límite de caracteres de `app-textarea-editor`** (`[maxLength]`, que se engancha a `elementRef` y `keypress`): debe seguir contando igual y bloquear la escritura al llegar al límite. Prueba: `web content: formatted text and character counter` en la tarea 1.
- **Selectores de NGXS 18 sobre estados registrados con `forFeature`** en módulos diferidos: las pantallas deben pintar los mismos datos y los formularios escribir lo mismo. Prueba: `verify:dist` y `verify:mutating:dist` completos en la tarea 2.
- **Gráficas de chart.js 4** (ejes, leyenda y colores por defecto): deben verse igual dentro de la tolerancia o anotarse como cambio legítimo. Prueba: `exports.spec.ts` (`enrolled-schools`, `sponsor-status`) y capturas de informes en la tarea 4.
- **Tablas con `angular2-smart-table` 4** (filtros vacíos, editores en línea, renderizadores): deben comportarse como con la 3.8. Prueba: `table-filters.spec.ts`, `admin-lapses.spec.ts` y `goals: edit fourth grade reading goal` en la tarea 5.

---

### Task 1: Fijar el HTML del editor (Angular 17, Quill 1)

**Files:**
- Modify: `e2e-playwright/tests/mutating/content.spec.ts` (+ dos referencias JSON nuevas en `content.spec.ts-snapshots/`), `e2e-playwright/tests/mutating/README.md`
- Modify (solo si hace falta): `amblema---backend` `seed_qa.py`, si el alta de entrada de blog necesita datos (categoría, etc.)

**Interfaces:**
- Produces: las referencias `blog-create-formatted` y `web-content-formatted`, que las tareas 2, 6, 7 y 8 deben pasar sin regenerar (o parar y consultar).

- [ ] **Step 1: Prueba `blog: create a post with formatted text`** en `content.spec.ts`: en `/pages/content/web/blog`, crea una entrada y escribe en el `quill-editor` del cuerpo con el teclado real (`pressSequentially`, atajos `Control+B/I/U`, botón de enlace y de cita de la barra): un párrafo con negrita, cursiva y subrayado, un tramo con dos espacios seguidos, una línea vacía entre párrafos, un enlace y una cita. Guarda y fija las escrituras con `expectWrites(log, 'blog-create-formatted')` y el toast. Patrón de las pruebas existentes del fichero (`reseedAndLogin`, `recordWrites`, `expectStatuses`).
- [ ] **Step 2: Prueba `web content: formatted text and character counter`** en `content.spec.ts`: en una pantalla de contenido web que use `app-textarea-editor` con `[maxLength]` (`form-simple-step`, límite 1183), sustituye el texto por uno con negrita y una cita, comprueba que el contador muestra `<longitud de texto sin etiquetas> / 1183`, guarda y fija las escrituras con `expectWrites(log, 'web-content-formatted')`.
- [ ] **Step 3: Verificar dos veces con Quill 1.** `npm run build:dist` y `npm run verify:mutating:dist -- tests/mutating/content.spec.ts` dos veces. Expected: las referencias nuevas se escriben en la primera pasada y la segunda pasa igual, con `amblema_qa` sin cambios.
- [ ] **Step 4: Verificar la suite.** `npm run verify:mutating:dist`. Expected: `mutating` 41/41.
- [ ] **Step 5: Commit** — `Cover the editor HTML in the mutating suite`.

### Task 2: Angular 17.3 → 18.2, NGXS 18 y Quill 2

**Files:**
- Modify: `package.json` (columna 18; desinstalar `@ngxs/logger-plugin` y `@ngxs/storage-plugin`), `package-lock.json`, `angular.json` (script de Quill), `tsconfig*.json`
- Modify (si hace falta): `src/app/app.module.ts:54` (`selectorOptions`), `src/app/pages/_components/form-components/textarea-editor/textarea-editor.component.ts` (si `elementRef` cambia en `ngx-quill` 26)

**Interfaces:**
- Consumes: las referencias de la tarea 1.
- Produces: Angular 18.2.14 instalado; las tareas 3 a 5 parten de aquí.

- [ ] **Step 1: Instalar la columna 18** (incluidos `typescript` 5.5.4, `quill` 2.0.3 y `ngx-quill` 26.0.10). Expected: sin ERESOLVE.
- [ ] **Step 2: Migraciones oficiales** de `@angular/core` (17.3.12 → 18.2.14), `@angular/cli` (17.3.17 → 18.2.21), `@angular/cdk` (17.3.10 → 18.2.14), `@nebular/theme` (13.0.0 → 14.0.2), `@angular-eslint/schematics` (17.5.3 → 18.4.3) y `@ngxs/store` (3.8.2 → 18.1.6) si publica migraciones. Sin migraciones opcionales.
- [ ] **Step 3: Adaptar lo que no compile:** script global de Quill (`dist/quill.js`), cambios de API de NGXS 18 y de `ngx-quill` 26 según sus changelogs, y tipos de Google Maps (ver «Decisiones»). `ng build` sin errores.
- [ ] **Step 4: Verificar.** `npm run build:dist && npm run verify:dist && npm run verify:mutating:dist`. Expected: `readonly` 106/106 y `mutating` 41/41 sin regenerar. Diff en `blog-create-formatted` o `web-content-formatted` → Quill 2: parar y consultar (ver «Decisiones»). Diff en otro payload → NGXS o `ngx-bootstrap`: parar y consultar.
- [ ] **Step 5: Commit** — `Upgrade to Angular 18.2, Nebular 14, NGXS 18 and Quill 2` — con el recuento de ESLint en el ledger.

### Task 3: Node 22 (en Angular 18)

**Files:**
- Modify: `Dockerfile` (`FROM node:22.23.5`), `package.json` (`@types/node` 22.20.7), `package-lock.json` (si npm lo reescribe), `README.md` (Node de la rama)

- [ ] **Step 1: Cambiar `Dockerfile` a `node:22.23.5`**, reconstruir la imagen y recrear `amblema-backoffice-dev-qa`. Instalación limpia en un `docker run --rm` de la imagen nueva (como en las fases 3 y 4). Etiquetar la imagen anterior como `amblema-backoffice-node18` y actualizar la sección «Build urgente de `master`» del README si cambia.
- [ ] **Step 2: Verificar.** `node -v` → v22.23.5; `ng build`; `npm run build:dist && npm run verify:dist`. Expected: `readonly` 106/106 sin regenerar. Cualquier diff de píxeles es regresión de una dependencia transitiva.
- [ ] **Step 3: Commit** — `Move the dev and build image to Node 22` — y rama local `angular18`.

### Task 4: `ng2-charts` 7 y chart.js 4 (en Angular 18)

**Files:**
- Modify: `package.json`, `package-lock.json`, `src/app/app.module.ts` (`provideCharts(withDefaultRegisterables())`), `src/app/pages/report/_shared/graphic-report/graphic-report.module.ts`, `src/app/pages/request/requests-validate-information/requests-validate-information.module.ts`
- Modify (solo si no compila o cambia el aspecto): `quarterly-graph.component.ts`, `graphic-bar.component.ts`, `yearbook-details.component.ts`

- [ ] **Step 1: Instalar `ng2-charts` 7.0.0 y `chart.js` 4.6.3.** Expected: sin ERESOLVE.
- [ ] **Step 2: Sustituir `NgChartsModule`** por `BaseChartDirective` en los dos módulos y registrar los elementos con `provideCharts(withDefaultRegisterables())` en los `providers` de `AppModule`. Adaptar las opciones solo donde chart.js 4 no compile (guía de migración 3 → 4 de chart.js).
- [ ] **Step 3: Verificar.** `npm run build:dist && npm run verify:dist`. Expected: `readonly` 106/106. Un diff en las gráficas por valores por defecto de chart.js 4 se corrige con opciones si las hay; si no, se acepta como cambio legítimo, se regenera con doble verificación y se anota en el registro visual.
- [ ] **Step 4: Commit** — `Move to ng2-charts 7 and chart.js 4`.

### Task 5: `angular2-smart-table` 4 y `ngx-image-compress` 18 (en Angular 18)

**Files:**
- Modify: `package.json`, `package-lock.json`
- Modify (según el changelog 3.8 → 4.2.0): ficheros de tablas, `src/styles.scss`, `src/assets/scss/angular2-smart-table.prebuilt.css`, `src/app/services/...requests-server-data-source...` si cambia `ServerDataSource`
- Modify (si cambia la API): `src/app/pages/_components/form-components/reactive-input-file/reactive-input-file.module.ts` y su componente

- [ ] **Step 1: Leer el changelog** de `angular2-smart-table` de 3.8.0 a 4.2.0 y anotar en el ledger los cambios que afectan a `src/` (con el número de usos de cada API afectada).
- [ ] **Step 2: Instalar `angular2-smart-table` 4.2.0 y `ngx-image-compress` 18.1.7** y adaptar lo que no compile o cambie de comportamiento. Sin rehacer tablas.
- [ ] **Step 3: Verificar.** `npm run build:dist && npm run verify:dist && npm run verify:mutating:dist`. Expected: `readonly` 106/106 y `mutating` 41/41 sin regenerar. Las fotos de las pruebas que suben imágenes (`requests-project-creation`, `content`) deben escribir el mismo payload con el compresor nuevo; si no, parar y consultar.
- [ ] **Step 4: Commit** — `Move to angular2-smart-table 4 and ngx-image-compress 18`.

### Task 6: Angular 18.2 → 19.2

**Files:**
- Modify: `package.json`, `package-lock.json`, `angular.json`, `tsconfig*.json`, y los ficheros que toque la migración `standalone: false`

- [ ] **Step 1: Instalar la columna 19** (incluidos `typescript` 5.8.3, `zone.js` 0.15.1, `ngx-quill` 27.1.2, `@ngxs/store` 19.0.0, `ng2-charts` 8.0.0).
- [ ] **Step 2: Migraciones oficiales** de `@angular/core` (18.2.14 → 19.2.25), `@angular/cli` (18.2.21 → 19.2.27), `@angular/cdk` (18.2.14 → 19.2.19), `@nebular/theme` (14.0.2 → 15.0.0), `@angular-eslint/schematics` (18.4.3 → 19.8.1) y `@ngxs/store` si publica migraciones.
- [ ] **Step 3: Verificar.** `ng build`; `npm run build:dist && npm run verify:dist && npm run verify:mutating:dist`. Expected: `readonly` 106/106 y `mutating` 41/41 sin regenerar.
- [ ] **Step 4: Commit** — `Upgrade to Angular 19.2 and Nebular 15` — y rama local `angular19`.

### Task 7: Angular 19.2 → 20.3

**Files:**
- Modify: `package.json`, `package-lock.json`, `angular.json`, `tsconfig*.json`

- [ ] **Step 1: Instalar la columna 20** (incluidos `typescript` 5.9.3, `ngx-quill` 28.0.2, `@ngxs/store` 20.1.0, `ng2-charts` 9.0.0, `@ng-select/ng-select` 20.7.0).
- [ ] **Step 2: Migraciones oficiales** de `@angular/core` (19.2.25 → 20.3.36), `@angular/cli` (19.2.27 → 20.3.43), `@angular/cdk` (19.2.19 → 20.2.14), `@nebular/theme` (15.0.0 → 16.0.0), `@angular-eslint/schematics` (19.8.1 → 20.7.0) y `@ngxs/store` si publica migraciones.
- [ ] **Step 3: Verificar.** `ng build`; `npm run build:dist && npm run verify:dist && npm run verify:mutating:dist`. Expected: `readonly` 106/106 y `mutating` 41/41 sin regenerar.
- [ ] **Step 4: Commit** — `Upgrade to Angular 20.3 and Nebular 16` — y rama local `angular20`.

### Task 8: Angular 20.3 → 21.2

**Files:**
- Modify: `package.json`, `package-lock.json`, `angular.json`, `tsconfig*.json`, `src/main.ts` o `src/app/app.module.ts` (si la migración añade `provideZoneChangeDetection`), módulos con `ngx-mask` si cambia su API en la 21

- [ ] **Step 1: Instalar la columna 21** (incluidos `ngx-quill` 30.1.3, `@ngxs/store` 21.0.0, `ng2-charts` 10.0.0, `ngx-mask` 21.1.0, `ngx-bootstrap` 21.2.2, `@ng-select/ng-select` 21.8.2).
- [ ] **Step 2: Migraciones oficiales** de `@angular/core` (20.3.36 → 21.2.27), `@angular/cli` (20.3.43 → 21.2.32), `@angular/cdk` (20.2.14 → 21.2.14), `@nebular/theme` (16.0.0 → 17.0.0), `@angular-eslint/schematics` (20.7.0 → 21.4.0) y `@ngxs/store` si publica migraciones.
- [ ] **Step 3: Verificar.** `ng build`; `npm run build:dist && npm run verify:dist && npm run verify:mutating:dist`; `ng serve` en `:2004` arranca y muestra el login sin errores de consola. Expected: `readonly` 106/106 y `mutating` 41/41 sin regenerar.
- [ ] **Step 4: Commit** — `Upgrade to Angular 21.2 and Nebular 17`.

### Task 9: Punto de control de la fase 5

**Files:**
- Modify: inventario (bloque «Estado», tabla de librerías, Node 22), registro visual (entradas y resumen de la fase 5), `README.md` y `e2e-playwright/README.md` si hace falta

- [ ] **Step 1: Integrar la rama principal.** `git fetch && git log --oneline actualizacion-stack..origin/master`. Si hay commits: merge, llevarlos a la 21 y, si añaden pantallas, proponer a Fidel cubrirlas en el E2E. Si no hay, anotarlo.
- [ ] **Step 2: Build limpio y suite completa dos veces.** `npm run build:dist && npm run verify:dist && npm run verify:dist && npm run verify:mutating:dist`, y builds de `production` y `staging` en `/tmp` del contenedor. Expected: 106/106 dos veces, 41/41, `amblema_qa` sin cambios, producción y staging con `index.html`, `ngsw.json` y `ngsw-worker.js`.
- [ ] **Step 3: Inventario, registro visual y README al día**, con el número de errores de ESLint de la 21.
- [ ] **Step 4: Commit** — `Close phase 5 of the Angular upgrade` — rama local `angular21`, y presentar a Fidel el registro de cambios de la fase. Revisión final de la fase completa por un revisor nuevo antes de darla por cerrada.

## Enmiendas durante la ejecución

Lo anterior es el plan tal como se aprobó. Estas enmiendas recogen lo que cambió al ejecutarlo y prevalecen sobre la tabla de «Decisiones» y sobre el ruling de Quill. Las versiones realmente instaladas están en `docs/superpowers/specs/2026-12-01-angular-21-dependency-inventory.md`, que es la fuente de verdad.

- **`@angular/cdk` 21.0.6, no 21.2.14** (tabla, columna 21): Nebular 17.0.0 importa `_VIEW_REPEATER_STRATEGY`, que la cdk 21.1.0 eliminó, y el build falla con "No matching export". No se sube hasta que Nebular lo corrija. `@angular/google-maps` sí quedó en 21.2.14.
- **`angular2-smart-table` 4.1.1 en Angular 18, 19 y 20** (tabla, fila de smart-table, que decía 4.2.0 desde la 18): la 4.2.0 usa `ChangeDetectionStrategy.Eager`, que solo enlaza con Angular ≥ 21.2. Pasa a 4.2.0, junto con `lodash-es` 4.18.1, en la 21.
- **Quill 2, HTML guardado** (ruling de Quill): la barra del blog sí tiene listas, sangrado, cabeceras, alineación y color; solo la de `TEXTAREA_EDITOR_MODULES` es la reducida. Por eso se descartó `quill.root.innerHTML`. Los dos editores usan `quillHtmlValueGetter` (`src/app/_helpers/quill-value.helper.ts`): `getSemanticHTML()` con `&nbsp;` → espacio y `<p></p>` → `<p><br></p>`, y `null` con el editor vacío.
- **Datepicker:** con `ngx-bootstrap` 19 hizo falta un arreglo en el wrapper `reactive-datepicker` para que se voltee cerca del borde inferior; desde la 20 lo hace de forma nativa y el wrapper se retiró en el salto a la 21.
- **Migración de control flow:** la que ejecuta la actualización de `@angular/core` en la 21 se revirtió (fuera de alcance, ver «Global Constraints»); queda para la fase 6b.
