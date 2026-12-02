# Actualización a Angular 21 — Fase 3: Angular 12 → 15, Node 16 y ESLint

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Dejar el backoffice en Angular 15.2 con Node 16, ESLint en lugar de TSLint, RxJS 7 y sus librerías en versiones compatibles, con el E2E completo en verde en la 15 y los cambios visuales anotados.

**Architecture:** Un salto de Angular por tarea (13, 14, 15), cada uno con las librerías cuyo peer excluye la versión nueva, instaladas a versión exacta y con las migraciones oficiales de `ng update`. Entre medias, tres tareas que no cambian de Angular: ESLint (en la 13, antes de Node 16, porque `codelyzer` no admite Angular 13 y con npm 8 bloquearía el install), Node 16 (en la 13, requisito de la 15) y RxJS 7 con `ngx-quill` 20 (en la 14). Cada tarea cierra con `readonly` contra el build; el plan acaba en el punto de control de la 15: E2E completo dos veces y registro visual presentado a Fidel.

**Tech Stack:** Angular 12.2 → 13.4 → 14.3 → 15.2; Node 14.15.3 → 16.20.2 (npm 6 → 8); TypeScript 4.3 → 4.8; Nebular 8 → 11; Playwright 1.52 (`e2e-playwright/`); backend Flask + `seed_qa.py` (`amblema---backend`, rama `actualizacion-stack`).

**Spec:** `docs/superpowers/specs/2026-12-01-angular-21-upgrade-design.md` (inventario: `docs/superpowers/specs/2026-12-01-angular-21-dependency-inventory.md`; registro visual: `docs/superpowers/specs/2026-12-01-angular-21-visual-changes.md`).

## Global Constraints

- Rama `actualizacion-stack` en `amblema-backoffice` (y en `amblema---backend` solo si hiciera falta seed; si un salto obliga a tocar lógica del backend, se para y se consulta).
- Backend siempre con `docker compose -f docker-compose.yml -f docker-compose.e2e.yml up -d` (correo bloqueado, BD `amblema_qa`). Nunca llamar a `/cron/*`.
- Build de E2E: `npm run build:dist` (configuración por defecto, API local). Nunca `--configuration=production`.
- `maxDiffPixels: 50` no se toca. Las referencias se regeneran solo a propósito y con doble verificación antes del commit.
- Política de diffs (spec): diff visual legítimo de una librería → se acepta sin parar, se regenera con doble verificación y se anota en el registro visual (antes/después, causa, changelog). Regresión → se corrige. **Diff en un payload de escritura (`mutating`) → se para y se consulta a Fidel.**
- Versiones exactas (tabla de «Decisiones»), nunca `@latest`. Nunca `--force` ni `--legacy-peer-deps`.
- Método de salto probado en el plan 2 (`ng update` aborta por peers de terceros): instalar con npm las versiones exactas de Angular, CLI, CDK y librerías, y después aplicar las migraciones oficiales con `NG_DISABLE_VERSION_CHECK=1 npx ng update <pkg> --migrate-only --from=<old> --to=<new> --allow-dirty` para `@angular/core`, `@angular/cli`, `@angular/cdk` y `@nebular/theme`.
- `npm install`/`ng` se ejecutan en el contenedor `amblema-backoffice-dev-qa`, en `/app`.
- No se moderniza el estilo del código ni se corrigen bugs conocidos del frontal. Las migraciones automáticas de `ng update` se aceptan tal cual (p. ej. `UntypedFormGroup` en la 14).
- Sin TDD (preferencia de Fidel): primero el cambio y después la prueba que lo fija.
- Ledger de la ejecución: `.superpowers/sdd/2026-12-02-angular-21-phase-3/progress.md` (una línea `Task N: Ruling: …` por decisión no prevista, con el coste si es incorrecta).

## Decisiones tomadas al planificar (rulings del plan)

Comprobado el 2026-12-02 en el registro de npm (peers) y en los paquetes publicados (`minVersion` Ivy).

| Paquete | Hoy (12.2) | 13 | 14 | 15 |
|---|---|---|---|---|
| `@angular/*` (core, common, forms, router, animations, compiler, compiler-cli, platform-*, service-worker) | 12.2.17 | 13.4.0 | 14.3.0 | 15.2.10 |
| `@angular/cli`, `@angular-devkit/build-angular` | 12.2.18 | 13.3.11 | 14.2.13 | 15.2.11 |
| `@angular/cdk`, `@angular/google-maps` | 12.2.13 | 13.3.9 | 14.2.7 | 15.2.9 |
| `@nebular/theme`, `auth`, `eva-icons` | 8.0.0 | 9.0.3 | 10.0.0 | 11.0.1 |
| `ngx-bootstrap` | 7.1.2 | 8.0.0 | 10.0.0 | 10.3.0 |
| `@ng-select/ng-select` | 7.4.0 | 8.3.0 | 9.1.0 | 10.0.4 |
| `ngx-owl-carousel-o` | 6.0.3 | 7.0.5 | 14.0.2 | 15.0.2 |
| `angular2-smart-table` | 2.0.8 | 2.4.0 | 2.10.1 | 2.10.1 |
| `ngx-quill` (Quill 1.3.7) | 15.0.0 | 16.2.1 | 20.0.1 | 20.0.1 |
| `@ngxs/*` | 3.7.3 | 3.7.3 | 3.8.2 | 3.8.2 |
| `rxjs` | 6.6.7 | 6.6.7 | 7.8.1 | 7.8.1 |
| `ng-multiselect-dropdown` | 0.3.9 | 0.3.9 | 0.3.9 | 1.0.0 |
| `typescript` | 4.3.5 | 4.6.4 | 4.8.4 | 4.8.4 |

- **`ngx-quill` 17.0.0 no vale en la 13** aunque su peer diga `>=13`: lleva `minVersion` 14.0.0. En la 13 va la 16.2.1. Desde la 18 exige RxJS 7, por eso RxJS 7 entra en la 14 con `ngx-quill` 20.0.1, que admite 14 y 15.
- **Se quedan en su versión durante toda la fase** (peer abierto y `minVersion` 12, válidos hasta la 15): `ngx-mask` 12.0.0, `ngx-image-compress` 15.1.5, `ng2-charts` 3.1.2 + `chart.js` 3.9.1, `zone.js` 0.11 (la 15 admite `~0.11.4`). Sus saltos (`provideNgxMask`, chart.js 4) van a fases posteriores; así la fase 3 no mueve gráficas.
- **`ng-multiselect-dropdown` pasa a 1.0.0 en la 15** (es View Engine y `ngcc` desaparece en la 16; la 1.0.0 lleva `minVersion` 14). Queda verificado en el punto de control de esta fase. Si no compila o cambia el comportamiento del filtro del informe PECA, se sustituye por `ng-select` múltiple (spec).
- **`ng2-completer` 9.0.1 y `angular2-multiselect-dropdown` 5.0.4** siguen como peers de `angular2-smart-table` 2.x (View Engine, vía `ngcc`); salen con la 3.x en la fase 4.
- **Node 16.20.2 en la 13**, no en la 14: Angular 13 lo admite (`>=16.10`) y la 15 exige `^14.20 || ^16.13 || >=18.10`. Node 18 queda para la fase 4 (el inventario lo pone en 16–17).
- **Bloqueos de npm 8 resueltos antes del cambio de Node:** `codelyzer` (peer `<13`) sale con ESLint (tarea 2); `pdfmake-wrapper` 2.1.3 (peer `pdfmake ^0.1`, el proyecto usa 0.2.6) se retira: en `src/app/pages/report/pdf-report.service.ts` solo se crea una instancia y se llama a `pageSize("A4")` sin usarla nunca. `popper.js` (peer de Bootstrap 4) lo instala npm 8 solo como peer; no se carga en `angular.json`, así que no cambia nada en ejecución.
- **ESLint sin arreglar el código:** hoy `ng lint` da 888 errores de TSLint y no está en ningún CI. La tarea 2 convierte la configuración (`@angular-eslint` 13.5.0, esquema `convert-tslint-to-eslint`), retira TSLint/`codelyzer`/`tslint.json`, y anota el número de errores de ESLint. No es una puerta de la fase: corregirlos es modernizar estilo (no objetivo).
- **Pin de `@babel/plugin-transform-regenerator` 7.18.6:** venía del build diferencial ES5, que Angular 13 elimina (sin IE11). Se intenta quitar en la tarea 1; si el build falla, se deja y se anota.
- `patch-package` (sin carpeta `patches/`) se retira en la tarea 2; `@types/node` pasa a `16.18.x` en la tarea 3.

## Review Focus

- **Fechas de `ngx-bootstrap` 8/10 en los formularios:** el datepicker puede cambiar el formato o la zona del valor que se envía; los payloads `mutating` con fecha (proyectos, lapsos, PECA) deben seguir idénticos. Prueba: `verify:mutating:dist` en las tareas 1 y 4, no solo en el punto de control.
- **RxJS 7 con `toPromise` y observables vacíos:** los 3 `toPromise()` de `src/` resuelven `undefined` si el observable completa sin valor (igual que en 6), pero un `Subject<void>.next()` o un `subscribe(next, error)` puede dejar de compilar o cambiar tipos. Prueba: build + `readonly` + `mutating` en la tarea 5.
- **Filtro múltiple del informe PECA con `ng-multiselect-dropdown` 1.0.0:** si cambia la forma del evento de selección o del modelo, el informe exporta sin filtrar y nadie lo ve. Prueba: las referencias de exportación del informe PECA (`exports.spec.ts`, `peca-report` pdf/xlsx) siguen iguales en la tarea 6.
- **Lockfile de npm 8 tras el cambio de Node:** una reinstalación limpia puede subir dependencias transitivas (Babel, webpack, Sass) y mover píxeles o romper el build. Prueba: `readonly` sin regenerar referencias en la tarea 3; cualquier diff se investiga como regresión de dependencia, no de Angular.
- **Editor de contenidos con `ngx-quill` 16 y 20:** el plan 2 encontró que `forRoot(config)` se ignora en módulos lazy; con versiones nuevas puede volver la barra por defecto o cambiar el HTML guardado. Prueba: capturas `content-steps-*` y payloads `mutating` de contenidos en las tareas 1 y 5.

---

### Task 1: Angular 12.2 → 13.4

**Files:**
- Modify: `package.json`, `package-lock.json`, `angular.json`, `tsconfig*.json`, `src/polyfills.ts`, `.browserslistrc`/`browserslist` y lo que toquen las migraciones.
- Modify: `docs/superpowers/specs/2026-12-01-angular-21-visual-changes.md` (solo si hay diff legítimo).

- [ ] **Step 1: Instalar las versiones exactas de la columna 13** (Angular, CLI, build-angular, CDK, google-maps, Nebular ×3, `ngx-bootstrap` 8.0.0, `@ng-select/ng-select` 8.3.0, `ngx-owl-carousel-o` 7.0.5, `angular2-smart-table` 2.4.0, `ngx-quill` 16.2.1, `typescript` 4.6.4).
Expected: `npm ls` sin peers sin cumplir salvo `codelyzer` (sale en la tarea 2) y `pdfmake-wrapper` (tarea 3).

- [ ] **Step 2: Migraciones oficiales** `--migrate-only --from=12.2.17 --to=13.4.0` para `@angular/core`, `--from=12.2.18 --to=13.3.11` para `@angular/cli`, `--from=12.2.13 --to=13.3.9` para `@angular/cdk`, `--from=8.0.0 --to=9.0.3` para `@nebular/theme`. Revisar el diff de cada una antes de seguir (scripts `build:*` con `--configuration` intactos, como se corrigió en el plan 2).

- [ ] **Step 3: Quitar el pin `@babel/plugin-transform-regenerator`.** Si `npx ng build` falla por él, restaurarlo y anotar el ruling.

- [ ] **Step 4: Verificar.**
Run: `npx ng build` (contenedor) y en `e2e-playwright/`: `npm run build:dist && npm run verify:dist && npm run verify:mutating:dist`.
Expected: build sin errores; `readonly` 104/104 y `mutating` 35/35 sin regenerar referencias, `amblema_qa` sin cambios. Diff visual → política de diffs. Probar también el build sin `NODE_OPTIONS=--max-old-space-size=4096` (sin ES5 ya no debería hacer falta); si pasa, quitarlo de `build-dist.sh` y del pendiente de la fase 6.

- [ ] **Step 5: Commit** — `Upgrade to Angular 13.4 and Nebular 9`.

---

### Task 2: TSLint → ESLint

**Files:**
- Create: `.eslintrc.json` (lo genera el esquema)
- Modify: `angular.json` (target `lint` → `@angular-eslint/builder:lint`), `package.json` (`lint:fix` sin el proyecto `ngx-admin-demo`, que no existe), `package-lock.json`
- Delete: `tslint.json`; dependencias `tslint`, `codelyzer`, `patch-package`

- [ ] **Step 1: Instalar** `@angular-eslint/schematics@13.5.0` y ejecutar `npx ng g @angular-eslint/schematics:convert-tslint-to-eslint --remove-tslint-if-no-more-tslint-targets --ignore-existing-tslint-config=false` sobre el proyecto `Amblema-BackOffice`.
Expected: `.eslintrc.json` con las reglas equivalentes, `@angular-eslint/*` 13.5.0, `@typescript-eslint/*` y `eslint` 8 en `devDependencies`; `tslint` y `codelyzer` fuera.

- [ ] **Step 2: Retirar `patch-package`** y cualquier referencia en `scripts`.

- [ ] **Step 3: Verificar.**
Run: `npx ng lint 2>&1 | tail -3` y `npx ng build`.
Expected: ESLint se ejecuta de principio a fin (puede terminar con errores: se anota el número en el ledger y en el inventario, no se corrigen). Build sin errores. No hace falta E2E: no cambia el bundle (comprobar que `src/` no tiene cambios).

- [ ] **Step 4: Commit** — `Replace TSLint with ESLint`.

---

### Task 3: Node 16

**Files:**
- Modify: `Dockerfile` (`FROM node:16.20.2`; quitar `RUN npm install -g @angular/cli`: el `PATH` ya usa `/app/node_modules/.bin`)
- Modify: `src/app/pages/report/pdf-report.service.ts` (quitar `PdfMakeWrapper`, su import y la llamada a `pageSize`)
- Modify: `package.json` (fuera `pdfmake-wrapper`; `@types/node` `16.18.x`), `package-lock.json` (pasa a `lockfileVersion` 2)

**Contexto (Fidel, 2026-12-02):** el CI (`.gitlab-ci.yml`) ya no se usa. El `dist/` de producción se genera con `npm run build:prod` **dentro de este mismo contenedor**. Al pasarlo a Node 16, un build urgente de `master` (Angular 11, Node 14) ya no se puede hacer en él: antes de recrearlo, construir y etiquetar la imagen actual como `amblema-backoffice-node14` (`docker tag amblema-backoffice-run_amblema_backoffice:latest amblema-backoffice-node14`) y dejar anotado en el README cómo compilar `master` con ella mientras dure la actualización.

- [ ] **Step 1: Retirar `pdfmake-wrapper`** (código muerto, ver «Decisiones») y desinstalarlo con Node 14.

- [ ] **Step 2: Cambiar la imagen y recrear el contenedor.** Editar `Dockerfile`, después `docker-compose -f docker-compose.dev.yml up -d --build` (recrea `amblema-backoffice-dev-qa`, el contenedor de desarrollo de Fidel: avisarle antes). Dentro: `node -v` → `v16.20.2`, `npm -v` → 8.x.

- [ ] **Step 3: Reinstalación limpia con npm 8.** `rm -rf node_modules && npm install` (sin flags). Un `ERESOLVE` se resuelve con una versión compatible y un ruling; nunca con `--legacy-peer-deps`. Si un conflicto solo se puede resolver con `overrides`, parar y consultar.
Expected: install sin errores; `ngcc` del `postinstall` termina; `@types/node` 16.

- [ ] **Step 4: Verificar.**
Run: `npx ng build` y en `e2e-playwright/`: `npm run build:dist && npm run verify:dist`.
Expected: `readonly` 104/104 sin regenerar referencias. Además las exportaciones PDF del informe siguen iguales (las cubre `exports.spec.ts`, que confirma la retirada del wrapper).

- [ ] **Step 5: Commit** — `Move the dev and build image to Node 16`.

---

### Task 4: Angular 13.4 → 14.3

**Files:**
- Modify: `package.json`, `package-lock.json`, `angular.json`, `tsconfig*.json` y los ficheros de formularios que toque la migración de formularios tipados.

- [ ] **Step 1: Instalar las versiones exactas de la columna 14** (Angular, CLI, build-angular, CDK, google-maps, Nebular 10.0.0, `@ngxs/*` 3.8.2, `ngx-bootstrap` 10.0.0, `@ng-select/ng-select` 9.1.0, `ngx-owl-carousel-o` 14.0.2, `angular2-smart-table` 2.10.1, `@angular-eslint/*` 14.4.0, `typescript` 4.8.4). `ngx-quill` sigue en 16.2.1 hasta la tarea 5 (peer `>=13`, `minVersion` 12).

- [ ] **Step 2: Migraciones oficiales** de `@angular/core` (13.4.0 → 14.3.0), `@angular/cli` (13.3.11 → 14.2.13), `@angular/cdk` (13.3.9 → 14.2.7), `@nebular/theme` (9.0.3 → 10.0.0), `@angular-eslint/schematics` (13.5.0 → 14.4.0). La de formularios tipados cambia `FormGroup`/`FormControl`/`FormBuilder` por sus `Untyped*`: se acepta tal cual.

- [ ] **Step 3: `angular2-smart-table` 2.10.1.** Repasar su changelog de 2.4 a 2.10 por cambios en claves de `settings` (como `editable` → `isEditable` en el plan 2) y en los eventos `*Confirm`.

- [ ] **Step 4: Verificar.**
Run: `npx ng build` y en `e2e-playwright/`: `npm run build:dist && npm run verify:dist && npm run verify:mutating:dist`.
Expected: `readonly` 104/104 y `mutating` 35/35 sin regenerar referencias. `mutating` aquí por `ngx-bootstrap` 10 (datepicker) y la tabla 2.10.

- [ ] **Step 5: Commit** — `Upgrade to Angular 14.3 and Nebular 10`.

---

### Task 5: RxJS 7 y `ngx-quill` 20

**Files:**
- Modify: `package.json`, `package-lock.json`; los ficheros de `src/` que dejen de compilar con los tipos de RxJS 7.

- [ ] **Step 1: Instalar** `rxjs@7.8.1 ngx-quill@20.0.1` (Quill sigue en 1.3.7).

- [ ] **Step 2: Compilar y corregir solo lo que no compile** (`Subject<void>.next()`, firmas de `subscribe`, imports de `rxjs/internal`). Sin cambiar comportamiento; los `toPromise()` se quedan (deprecados, no eliminados en 7).

- [ ] **Step 3: Revisar el editor.** El fix del plan 2 (`[modules]` por editor con `TEXTAREA_EDITOR_MODULES`) debe seguir aplicando con `ngx-quill` 20.

- [ ] **Step 4: Verificar.**
Run: `npx ng build` y en `e2e-playwright/`: `npm run build:dist && npm run verify:dist && npm run verify:mutating:dist`.
Expected: `readonly` 104/104 (incluidas `content-steps-*`) y `mutating` 35/35 sin regenerar. Diff en el HTML guardado por el editor → parar y consultar.

- [ ] **Step 5: Commit** — `Move to RxJS 7 and ngx-quill 20`.

---

### Task 6: Angular 14.3 → 15.2

**Files:**
- Modify: `package.json`, `package-lock.json`, `angular.json` (la migración quita `defaultProject`; la ruta del CSS de `ng-multiselect-dropdown` en `styles` puede cambiar con la 1.0.0), `tsconfig*.json` (`target` ES2022 + `useDefineForClassFields: false` de la migración), `src/polyfills.ts`.
- Modify: `src/app/pages/report/peca-report/peca-report.module.ts` y su componente solo si la API de `ng-multiselect-dropdown` 1.0.0 lo exige.

- [ ] **Step 1: Instalar las versiones exactas de la columna 15** (Angular, CLI, build-angular, CDK, google-maps, Nebular 11.0.1, `ngx-bootstrap` 10.3.0, `@ng-select/ng-select` 10.0.4, `ngx-owl-carousel-o` 15.0.2, `ng-multiselect-dropdown` 1.0.0, `@angular-eslint/*` 15.2.1).

- [ ] **Step 2: Migraciones oficiales** de `@angular/core` (14.3.0 → 15.2.10), `@angular/cli` (14.2.13 → 15.2.11), `@angular/cdk` (14.2.7 → 15.2.9), `@nebular/theme` (10.0.0 → 11.0.1), `@angular-eslint/schematics` (14.4.0 → 15.2.1).

- [ ] **Step 3: `ng-multiselect-dropdown` 1.0.0.** Comprobar el `styles` de `angular.json` (que el CSS exista en la ruta) y que el filtro del informe PECA emite lo mismo. Si no compila o cambia el comportamiento: sustituir por `@ng-select/ng-select` múltiple (ya instalado) con el mismo modelo de datos, y anotarlo.

- [ ] **Step 4: Verificar.**
Run: `npx ng build` y en `e2e-playwright/`: `npm run build:dist && npm run verify:dist`.
Expected: `readonly` 104/104 sin regenerar referencias, incluidas las exportaciones del informe PECA. `mutating` lo cubre la tarea 7.

- [ ] **Step 5: Commit** — `Upgrade to Angular 15.2 and Nebular 11`.

---

### Task 7: Punto de control de la fase 3

**Files:**
- Modify: `docs/superpowers/specs/2026-12-01-angular-21-dependency-inventory.md` (bloque «Estado», librerías hechas, número de errores de ESLint, Node 16, heap de 4 GB si sigue hace falta)
- Modify: `docs/superpowers/specs/2026-12-01-angular-21-visual-changes.md` (entradas de la fase 3 y resumen del punto de control)
- Modify: `e2e-playwright/README.md` (Node del contenedor, si lo menciona)

- [ ] **Step 1: Integrar la rama principal.** `git fetch && git log --oneline actualizacion-stack..origin/master`. Si hay commits: merge, llevarlos a Angular 15 y, si añaden pantallas, proponer a Fidel cubrirlas en el E2E. Si no hay, anotarlo.

- [ ] **Step 2: Build limpio y suite completa dos veces seguidas.**
Run: `npm run build:dist && npm run verify:dist && npm run verify:dist && npm run verify:mutating:dist`
Expected: 104/104 dos veces, 35/35, `amblema_qa` sin cambios.

- [ ] **Step 3: Inventario, registro visual y README al día.**

- [ ] **Step 4: Commit** — `Close phase 3 of the Angular upgrade` — y presentar a Fidel el registro de cambios visuales de la fase. Push solo cuando Fidel lo pida.
