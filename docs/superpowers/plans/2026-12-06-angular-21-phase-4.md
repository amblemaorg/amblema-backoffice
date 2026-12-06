# Actualización a Angular 21 — Fase 4: Angular 15 → 17, Node 18, sin `ngcc` y builder `application`

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Dejar el backoffice en Angular 17.3 con Node 18, sin ninguna librería View Engine (`ngcc` desaparece en la 16), con el builder `application` (esbuild) sirviendo `dist/browser`, y el E2E completo en verde en la 17 con los cambios visuales y de payload anotados.

**Architecture:** Primero se quitan, aún en la 15, las piezas que bloquean la 16: `ngx-mask` 12 (View Engine) pasa a la 19.0.0 y la imagen pasa a Node 18. Después, un salto de Angular por tarea (16 y 17) con las librerías cuyo peer excluye la versión nueva, a versión exacta y con las migraciones oficiales. En la 16 entra `angular2-smart-table` 3.8.0, porque la 2.x arrastra `ng2-completer` y `angular2-multiselect-dropdown` (View Engine). El cambio de builder va en una tarea propia, ya en la 17, para que sus diffs no se mezclen con los del salto. Cierra el punto de control de la 17: E2E completo dos veces, `mutating` y builds de producción.

**Tech Stack:** Angular 15.2 → 16.2 → 17.3; Node 16.20.2 → 18.20.8 (npm 10); TypeScript 4.8 → 5.1 → 5.4; Nebular 11 → 12 → 13; Playwright 1.52 (`e2e-playwright/`); backend Flask + `seed_qa.py` (`amblema---backend`, rama `actualizacion-stack`).

**Spec:** `docs/superpowers/specs/2026-12-01-angular-21-upgrade-design.md` (inventario: `docs/superpowers/specs/2026-12-01-angular-21-dependency-inventory.md`; registro visual: `docs/superpowers/specs/2026-12-01-angular-21-visual-changes.md`).

## Global Constraints

- Rama `actualizacion-stack` en `amblema-backoffice` (y en `amblema---backend` solo para la seed; si un salto obliga a tocar lógica del backend, se para y se consulta).
- Backend siempre con `docker compose -f docker-compose.yml -f docker-compose.e2e.yml up -d` (correo bloqueado, BD `amblema_qa`). Nunca llamar a `/cron/*`.
- Build de E2E: `npm run build:dist` (configuración por defecto, API local). Nunca `--configuration=production` para el E2E.
- `maxDiffPixels: 50` no se toca. Las referencias se regeneran solo a propósito y con doble verificación antes del commit.
- Política de diffs (spec): diff visual legítimo de una librería → se acepta sin parar, se regenera con doble verificación y se anota en el registro visual. Regresión → se corrige. **Diff en un payload de escritura (`mutating`) → se para y se consulta a Fidel.**
- Versiones exactas (tabla de «Decisiones»), nunca `@latest`. Nunca `--force` ni `--legacy-peer-deps`.
- Método de salto (planes 2 y 3): poner las versiones exactas en `package.json`, quitar de `package-lock.json` solo las entradas de los paquetes que cambian, `npm install`, y después `NG_DISABLE_VERSION_CHECK=1 ./node_modules/.bin/ng update <pkg> --migrate-only --from=<old> --to=<new> --allow-dirty` para `@angular/core`, `@angular/cli`, `@angular/cdk`, `@nebular/theme` y `@angular-eslint/schematics`. Las migraciones que reescriban rangos con `^` se vuelven a fijar a la versión instalada.
- `npm install` y `ng` se ejecutan como root en el contenedor `amblema-backoffice-dev-qa`, en `/app`, con `./node_modules/.bin/ng` (no `npx`: corre como uid 1000 y falla por permisos).
- Cada paso largo (install, build, suites) va en segundo plano con un monitor que informa a Fidel cada 2 minutos.
- No se moderniza el estilo del código ni se corrigen bugs conocidos del frontal. Las migraciones automáticas se aceptan tal cual. Los errores de ESLint no se corrigen (fase 6b).
- Sin TDD (preferencia de Fidel): primero el cambio y después la prueba que lo fija.
- Ramas locales por versión: `angular16` al cerrar la tarea 3 y `angular17` al cerrar la tarea 6. Push solo cuando Fidel lo pida.
- Ledger de la ejecución: `.superpowers/sdd/2026-12-06-angular-21-phase-4/progress.md`.

## Decisiones tomadas al planificar (rulings del plan)

Comprobado el 2026-12-06 en el registro de npm (peers) y en los paquetes publicados (`minVersion` Ivy).

| Paquete | Hoy (15.2) | 16 | 17 |
|---|---|---|---|
| `@angular/*` | 15.2.10 | 16.2.12 | 17.3.12 |
| `@angular/cli`, `@angular-devkit/build-angular` | 15.2.11 | 16.2.16 | 17.3.17 |
| `@angular/cdk`, `@angular/google-maps` | 15.2.9 | 16.2.14 | 17.3.10 |
| `@nebular/theme`, `auth`, `eva-icons` | 11.0.1 | 12.0.0 | 13.0.0 (peer `^17.1.0`) |
| `ngx-bootstrap` | 10.3.0 | 11.0.2 | 12.0.0 |
| `@ng-select/ng-select` | 10.0.4 | 11.2.0 | 12.0.7 |
| `ngx-owl-carousel-o` | 15.0.2 | 16.0.1 | 17.0.1 |
| `ngx-quill` (Quill 1.3.7) | 20.0.1 | 23.0.3 | 24.0.5 |
| `angular2-smart-table` | 2.10.1 | 3.8.0 | 3.8.0 |
| `ngx-mask` | 12.0.0 | 19.0.0 (desde la tarea 1, en la 15) | 19.0.0 |
| `@angular-eslint/*` | 15.2.1 | 16.3.1 | 17.5.3 |
| `typescript` | 4.8.4 | 5.1.6 | 5.4.5 |
| `zone.js` | ~0.11.4 | 0.13.3 | 0.14.10 |

- **Se quedan en su versión toda la fase:** `@ngxs/*` 3.8.2 (peer `>=12 <18`), `ng2-charts` 3.1.2 + `chart.js` 3.9.1 (peer `>=11`, `minVersion` 12), `ngx-image-compress` 15.1.5 (`minVersion` 12), `ng-multiselect-dropdown` 1.0.0, `rxjs` 7.8.1. Así esta fase no mueve gráficas ni el store: NGXS 18 y chart.js 4 van a la fase 5, donde Angular 18 los exige.
- **Quill 2 no entra en esta fase:** `ngx-quill` 24.0.5 admite Angular 17 con `quill ^1.3.7`. El diff de payload previsto en el HTML del editor (25+ exige Quill 2) se aplaza a la fase 5 (Angular 18 exige `ngx-quill` 26).
- **`ngx-mask` 19.0.0 y no 19.0.7:** la 19.0.7 lleva una declaración con `minVersion` 17.1.0; la 19.0.0 tiene todas en 12/14, así que vale desde la 15. Su API es standalone: `NgxMaskModule.forRoot()` pasa a `NgxMaskDirective` en `imports` y `provideNgxMask()` en `providers`.
- **Solo tres paquetes necesitan `ngcc` hoy** (carpetas `__ivy_ngcc__`): `ngx-mask`, `ng2-completer` y `angular2-multiselect-dropdown`. Los dos últimos son peers de `angular2-smart-table` 2.x y salen con la 3.x. El `postinstall` de `ngcc` se retira en la tarea 3.
- **`angular2-smart-table` 3.x rompe API** (changelog 3.0): `valuePrepareFunction(rawValue, cell: Cell)` (el segundo argumento ya no es la fila: `cell.getRow().getData()`), `onComponentInitFunction` → `componentInitFunction`, se quita `ViewCell` (el renderizador recibe `value` y `rowData` como propiedades), `setFilter` borra los filtros previos y los filtros dejan de ignorar cadenas vacías, se quitan el filtro de fecha y los ajustes obsoletos. Usos en `src/`: 56 `valuePrepareFunction` (2 leen la fila), 3 `onComponentInitFunction`, 4 `renderComponent`, 1 `ViewCell`, 3 editores `list`.
- **Node 18.20.8 en la 15**, antes del salto: Angular 15 admite `>=18.10`, la 16 `^16.14 || >=18.10` y la 17 exige `^18.13 || >=20.9`. `@types/node` pasa a la 18.19 con TypeScript 5.1 en la tarea 3 (con TS 4.8 se queda en 16.18.87).
- **Builder `application` (tarea 5):** `outputPath: "dist"` produce `dist/browser`, la ruta que sirve nginx (`vhost-template.conf`). `build-dist.sh` pasa a copiar `<output>/browser` y deja `--build-optimizer` (no existe en el builder nuevo). `build:support` (`--output-path=dist/support`) acaba en `dist/support/browser`: se mantiene y se anota en el README. Los imports con `~` que queden (`~@ng-select/...` en `src/styles.scss`) se quitan.

## Review Focus

- **Máscara `00:00` de `ngx-mask` 19 en la duración** (módulo de aprendizaje y niveles del proyecto ambiental): con `dropSpecialCharacters` por defecto el valor guardado debe seguir igual. Prueba: `learning: save module duration` en la tarea 1.
- **Renderizadores personalizados de `angular2-smart-table` 3** (interruptor de actividad especial, botones de borrar y ordenar del tablero de lapsos, ajustes de escuela): deben seguir pintándose y escribiendo lo mismo. Prueba: `admin lapses: toggle an activity` en la tarea 3.
- **Filtros de tabla con cadena vacía en `angular2-smart-table` 3:** escribir en un filtro y borrarlo debe devolver todas las filas, también en las tablas de solicitudes servidas por `RequestsServerDataSource`. Prueba: `table filter: clearing restores rows` en la tarea 3.
- **Scripts globales y service worker con el builder `application`** (jQuery antes de Bootstrap JS, KaTeX y Quill globales, `ngsw.json`): la app debe arrancar igual y producción debe generar el service worker. Prueba: `readonly` completo y builds de `production` y `staging` en las tareas 5 y 6.
- **Fechas de `ngx-bootstrap` 11/12:** los payloads con fecha (`birthdate`, olimpíadas) deben seguir idénticos. Prueba: `verify:mutating:dist` en las tareas 3, 4 y 6.

---

### Task 1: `ngx-mask` 12 → 19.0.0 (en Angular 15)

**Files:**
- Modify: `package.json`, `package-lock.json`
- Modify: `src/app/pages/main-content/learning/learning.module.ts:22,64`, `src/app/pages/main-content/peca-setting/environmental-project/environmental-project.module.ts:25,56`
- Create: `e2e-playwright/tests/mutating/learning.spec.ts` (+ su referencia JSON)
- Modify: `e2e-playwright/tests/mutating/README.md`

- [ ] **Step 1: Instalar `ngx-mask@19.0.0`** (exacta). Expected: sin ERESOLVE; `find node_modules -name __ivy_ngcc__` ya no lista `ngx-mask`.
- [ ] **Step 2: Sustituir `NgxMaskModule.forRoot()`** en los dos módulos por `NgxMaskDirective` en `imports` y `provideNgxMask()` en `providers`. Las plantillas (`mask="00:00"` en `general-form.component.html:41` y `levels-form.component.html:57`) no cambian.
- [ ] **Step 3: Prueba `learning: save module duration`** en `learning.spec.ts`: abre el módulo de aprendizaje sembrado de prioridad 1 (`duration=1800` en `seed_qa.py`), comprueba que el campo de duración muestra el valor con la máscara, lo cambia a `01:30`, guarda y fija las escrituras con `expectWrites(log, 'learning-module-duration')` y el toast de guardado. Patrón de `content.spec.ts` (`reseedAndLogin` en `beforeAll`, `recordWrites`, `expectStatuses`).
- [ ] **Step 4: Fijar la referencia contra el código antiguo.** Ejecutar la prueba nueva con `ngx-mask` 12 (stash del cambio o `git worktree`) para escribir la referencia, y después con la 19. Expected: la referencia escrita con la 12 pasa con la 19. Si no pasa → diff de payload: parar y consultar.
- [ ] **Step 5: Verificar.** `npm run build:dist && npm run verify:dist && npm run verify:mutating:dist`. Expected: `readonly` 104/104 sin regenerar (incluida `content-learning` y `peca-setting-environmental-project`), `mutating` 38/38.
- [ ] **Step 6: Commit** — `Move ngx-mask to 19 and cover the module duration payload`.

### Task 2: Node 18 (en Angular 15)

**Files:**
- Modify: `Dockerfile` (`FROM node:18.20.8`), `README.md` (Node de la rama), `package-lock.json` (si npm 10 lo reescribe)

- [ ] **Step 1: Cambiar `Dockerfile` a `node:18.20.8`** y reconstruir la imagen; recrear `amblema-backoffice-dev-qa`. Instalación limpia en un `docker run --rm` de la imagen nueva (como en la fase 3), no en el contenedor con el `node_modules` viejo.
- [ ] **Step 2: Verificar.** `ng build` y `npm run build:dist && npm run verify:dist`. Expected: `node -v` → v18.20.8; `readonly` 104/104 sin regenerar. Cualquier diff de píxeles es regresión de dependencia transitiva, no de Angular.
- [ ] **Step 3: Commit** — `Move the dev and build image to Node 18`.

### Task 3: Angular 15.2 → 16.2, `angular2-smart-table` 3 y fuera `ngcc`

**Files:**
- Modify: `package.json` (versiones de la columna 16; quitar `ng2-completer`, `angular2-multiselect-dropdown` y el script `postinstall`), `package-lock.json`, `angular.json`, `tsconfig*.json`, `src/polyfills.ts`
- Modify: los ficheros de tablas que use la API de la 3.x (ver «Decisiones»): `special-toggle.component.ts` (`ViewCell`), `activity-board.component.ts:117-150` (`componentInitFunction`), las 2 `valuePrepareFunction` que leen la fila, `src/assets/scss/angular2-smart-table.prebuilt.css` si cambian las clases
- Create: `e2e-playwright/tests/mutating/admin-lapses.spec.ts` (+ referencia JSON), `e2e-playwright/tests/table-filters.spec.ts`

- [ ] **Step 1: Instalar la columna 16** (incluidos `typescript` 5.1.6, `zone.js` 0.13.3, `@types/node` la última 18.19.x que declare `typeScriptVersion` ≤ 5.1, `angular2-smart-table` 3.8.0 (su peer `lodash-es` 4.17.21 ya está). Expected: sin ERESOLVE; `find node_modules -name __ivy_ngcc__` vacío.
- [ ] **Step 2: Migraciones oficiales** de `@angular/core` (15.2.10 → 16.2.12), `@angular/cli` (15.2.11 → 16.2.16), `@angular/cdk` (15.2.9 → 16.2.14), `@nebular/theme` (11.0.1 → 12.0.0), `@angular-eslint/schematics` (15.2.1 → 16.3.1).
- [ ] **Step 3: Adaptar a `angular2-smart-table` 3** según el changelog 3.0 (ver «Decisiones») y su guía de migración del README. Solo lo que no compile o cambie de comportamiento; sin rehacer tablas.
- [ ] **Step 4: Prueba `admin lapses: toggle an activity`** en `admin-lapses.spec.ts`: en `/pages/content/peca-setting/admin-lapses`, cambia el interruptor de una actividad estándar del lapso 2 (activas en `seed_qa.py`, `ACTIVE_LAPSE_ACTIVITIES`) y fija las escrituras (`admin-lapses-toggle`). La referencia se escribe con la 2.10.1 antes del Step 3 (como en la tarea 1, Step 4); con la 3.x debe pasar igual o se para y se consulta.
- [ ] **Step 5: Prueba `table filter: clearing restores rows`** en `table-filters.spec.ts` (proyecto `readonly`): en una tabla local (usuarios coordinadores) y en una de servidor (solicitudes de validación), escribe en el filtro de una columna, comprueba que bajan las filas, lo borra y comprueba que vuelve el número inicial de filas.
- [ ] **Step 6: Verificar.** `npm run build:dist && npm run verify:dist && npm run verify:mutating:dist`. Expected: `readonly` 106/106 (104 + 2 de filtros) y `mutating` 39/39 sin regenerar referencias; un diff visual de las tablas por clases nuevas de la 3.x se trata como diff legítimo de librería (se anota) solo si el tema portado no puede conservar el aspecto con un cambio de selectores.
- [ ] **Step 7: Commit** — `Upgrade to Angular 16.2, Nebular 12 and angular2-smart-table 3` — y rama local `angular16`.

### Task 4: Angular 16.2 → 17.3

**Files:**
- Modify: `package.json`, `package-lock.json`, `angular.json`, `tsconfig*.json`

- [ ] **Step 1: Instalar la columna 17** (incluidos `typescript` 5.4.5, `zone.js` 0.14.10, `ngx-quill` 24.0.5; `quill` sigue en 1.3.7).
- [ ] **Step 2: Migraciones oficiales** de `@angular/core` (16.2.12 → 17.3.12), `@angular/cli` (16.2.16 → 17.3.17), `@angular/cdk` (16.2.14 → 17.3.10), `@nebular/theme` (12.0.0 → 13.0.0), `@angular-eslint/schematics` (16.3.1 → 17.5.3). Sin la migración opcional de control flow (no objetivo) ni la del builder (tarea 5).
- [ ] **Step 3: Verificar.** `ng build` y `npm run build:dist && npm run verify:dist && npm run verify:mutating:dist`. Expected: `readonly` 106/106 y `mutating` 39/39 sin regenerar.
- [ ] **Step 4: Commit** — `Upgrade to Angular 17.3 and Nebular 13`.

### Task 5: Builder `application` (esbuild)

**Files:**
- Modify: `angular.json` (builder, `outputPath: "dist"`, opciones que el builder nuevo no admite), `src/styles.scss` (imports con `~`), `e2e-playwright/tools/build-dist.sh`, `README.md`, `e2e-playwright/README.md`

- [ ] **Step 1: Migración oficial** `NG_DISABLE_VERSION_CHECK=1 ./node_modules/.bin/ng update @angular/cli --name use-application-builder --allow-dirty`. Comprobar después que `outputPath` queda en `dist` (sale `dist/browser`) y que `serviceWorker` apunta a `ngsw-config.json` en `production` y `staging`.
- [ ] **Step 2: Quitar los `~` restantes** de los imports Sass y adaptar `build-dist.sh` (copiar `/tmp/e2e-dist/browser`, sin `--build-optimizer`).
- [ ] **Step 3: Verificar el servidor de desarrollo.** `docker compose -f docker-compose.dev.yml up` de Fidel: `ng serve` responde en `OUT_PORT` y la app arranca (login visible).
- [ ] **Step 4: Verificar.** `npm run build:dist && npm run verify:dist`, y `ng build --configuration production` y `staging` en `/tmp` del contenedor. Expected: `readonly` 106/106; producción y staging sin errores de presupuesto, con `index.html`, `ngsw.json` y `ngsw-worker.js` en `<output>/browser`.
- [ ] **Step 5: Commit** — `Move to the application builder`.

### Task 6: Punto de control de la fase 4

**Files:**
- Modify: inventario (bloque «Estado», librerías hechas, Node 18, builder), registro visual (entradas y resumen de la fase 4), READMEs si hace falta

- [ ] **Step 1: Integrar la rama principal.** `git fetch && git log --oneline actualizacion-stack..origin/master`. Si hay commits: merge, llevarlos a la 17 y, si añaden pantallas, proponer a Fidel cubrirlas en el E2E. Si no hay, anotarlo.
- [ ] **Step 2: Build limpio y suite completa dos veces.** `npm run build:dist && npm run verify:dist && npm run verify:dist && npm run verify:mutating:dist`, y builds de `production` y `staging`. Expected: 106/106 dos veces, 39/39, `amblema_qa` sin cambios, producción y staging con service worker.
- [ ] **Step 3: Inventario, registro visual y README al día**, con el número de errores de ESLint.
- [ ] **Step 4: Commit** — `Close phase 4 of the Angular upgrade` — rama local `angular17`, y presentar a Fidel el registro de cambios de la fase. Revisión final de la rama completa por un revisor nuevo antes de dar la fase por cerrada.
