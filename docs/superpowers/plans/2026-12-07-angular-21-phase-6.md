# Actualización a Angular 21 — Fases 6 y 6b: cierre del stack, despliegue y ESLint

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Cerrar la actualización en Angular 21.2: resolver todos los pendientes de la fase 5, dejar Node 24, los scripts de build y el despliegue con nginx probados (service worker incluido) y documentados con su vuelta atrás, y dejar ESLint sin errores sin cambiar el comportamiento, con el E2E completo en verde dos veces seguidas al cerrar la 6 y al cerrar la 6b.

**Architecture:** Primero los pendientes de código y configuración que no dependen del despliegue (ruta duplicada de `requests`, `tsconfig`, tipos de Google Maps, Node 24, dependencias), cada uno con su verificación. Después el despliegue: scripts, limpieza de ficheros sin uso y una prueba de humo del build de producción servido con el mismo nginx y vhost de producción, contra la API local, incluida la actualización del service worker desde el bundle de Angular 11. Los pendientes visuales se fijan con tests o se corrigen, y la web pública se revisa en su repo. La fase 6 cierra con su punto de control; el bundle de producción para desplegar (`dist/browser`, versionado en el repo) se genera solo con el visto bueno de Fidel. La 6b aplica la migración oficial a control flow, desactiva `prefer-inject` y `prefer-standalone` y corrige los errores restantes.

**Tech Stack:** Angular 21.2.27; Node 22.23.5 → 24.23.0; TypeScript 5.9.3; ESLint 8.57.1 con `@angular-eslint` 21.4.0 y `@typescript-eslint` 7.18.0 → 8.74.0; nginx `devbinaural/nginx-angular:latest` con `vhost-template.conf`; Playwright 1.52 (`e2e-playwright/`); backend Flask + `seed_qa.py` (`amblema---backend`, rama `actualizacion-stack`).

**Ejecución:** subagentes (`superpowers:subagent-driven-development`), como la fase 5. Plan revisado por Fidel el 2026-12-07.

**Spec:** `docs/superpowers/specs/2026-12-01-angular-21-upgrade-design.md` (fases 6 y 6b; «Docker y despliegue»; «Seguridad detectada»). Inventario: `docs/superpowers/specs/2026-12-01-angular-21-dependency-inventory.md` (sección «Pendiente para la fase 6»). Registro visual: `docs/superpowers/specs/2026-12-01-angular-21-visual-changes.md`.

## Global Constraints

- Rama `actualizacion-stack` en `amblema-backoffice` (y en `amblema---backend` solo para la seed). Push solo cuando Fidel lo pida, con refspec explícito.
- Backend siempre con `docker compose -f docker-compose.yml -f docker-compose.e2e.yml up -d` (correo bloqueado, BD `amblema_qa`). Nunca llamar a `/cron/*`. **Nunca la API real** (`amblema.org/api`): ni en el E2E ni en la prueba de humo.
- Build de E2E: `npm run build:dist` (configuración por defecto, API local). Los builds de `production`, `staging` y `support` de verificación van a `/tmp` del contenedor, nunca sobre `dist/` ni sobre `e2e-playwright/.dist`.
- `dist/browser` está versionado y es lo que sirve producción (`docker-compose.yml` monta el repo y `vhost-template.conf` sirve `/home/amblema/dist/browser`). No se toca hasta la tarea 9, y solo con el visto bueno de Fidel.
- `maxDiffPixels: 50` no se toca. Referencias: solo a propósito y con doble verificación. Política de diffs (spec): diff visual legítimo → se acepta y se anota en el registro visual; regresión → se corrige; **diff en un payload de escritura (`mutating`) → se para y se consulta a Fidel.**
- Versiones exactas, nunca `@latest`, nunca `--force` ni `--legacy-peer-deps`. `@angular/cdk` se queda en 21.0.6 mientras Nebular no publique una versión posterior a la 17.0.0 (comprobado el 2026-12-07: la última es la 17.0.0).
- `npm install` y `ng` como root en el contenedor `amblema-backoffice-dev-qa`, en `/app`, con `./node_modules/.bin/ng`. Nunca dos de {`npm install`, `ng build`, una suite de Playwright, `ng lint`} a la vez (7,8 GB de RAM).
- Sin TDD (preferencia de Fidel): primero el cambio y después la prueba que lo fija.
- Fase 6: sin modernizar estilo ni migraciones opcionales; ESLint no se corrige, solo se anota el recuento. Fase 6b: solo la migración a control flow (decisión de Fidel del 2026-12-07); `prefer-inject` y `prefer-standalone` se desactivan; el resto de errores se corrige sin cambiar el comportamiento.
- Verificación por tarea que toca código: `npm run build:dist && npm run verify:dist && npm run verify:mutating:dist` (106 y 41 tests). Punto de control: `verify:dist` dos veces seguidas más `verify:mutating:dist`.
- Cualquier cambio en `docker-compose.yml` o `vhost-template.conf` se propone a Fidel antes de hacerlo (spec).
- Ledger de la ejecución: `.superpowers/sdd/2026-12-07-angular-21-phase-6/progress.md`.

## Decisiones tomadas al planificar (rulings del plan)

Comprobado el 2026-12-07 (registro de npm, `nodejs.org/dist/index.json`, Docker Hub, `ng lint` en la 21).

- **NG04014:** `src/app/pages/pages-routing.module.ts:51-80` declara `requests` con `loadChildren` (`RequestModule`) **y** un `children` con las mismas cuatro rutas que ya define `src/app/pages/request/request-routing.module.ts`. Se quita el `children`; las rutas siguen saliendo de `RequestRoutingModule`.
- **`tsconfig.json`:** `module: commonjs` → `"preserve"` (lo que generan las apps nuevas de Angular 20+ con `moduleResolution: bundler`). El build usa esbuild y no lee `module`; el cambio quita el TS5095 de `tsc` y del IDE.
- **`@types/googlemaps` → `@types/google.maps` 3.67.1:** `src/` solo usa el espacio de nombres `google.maps` (`geo-map.component.ts`) y `@angular/google-maps` 21 trae sus tipos de `@types/google.maps`. Quitar `"googlemaps"` de `types`/`typings.d.ts` si aparece.
- **Node 24.23.0** (LTS «Krypton», 2026-11-30; Angular 21.2 admite `>=24.0.0`). `@types/node` 24.19.4. La imagen de Node 22 se etiqueta `amblema-backoffice-node22`.
- **Dependencias:** `npm audit --omit=dev` se tría; se aplican solo actualizaciones de parche/menor sin cambio de Angular ni de API, y el resto se anota para Fidel. Las alertas de Dependabot de GitHub las mira Fidel (no hay `gh` en la máquina).
- **Ficheros sin uso que se borran** (spec: «se eliminan en la fase 6»): `prod.Dockerfile`, `build.sh`, `deploy.sh`, `deploy.Dockerfile`. Además, sin referencias en el repo: `container.sh`, `vhost-template copy.conf`, `server/` (confs de nginx que no monta ningún compose) y `performance/index.html`. Si una búsqueda encuentra una referencia, ese fichero se queda y se anota. **Las credenciales de `build.sh` y `deploy.sh` siguen en el historial: la rotación la pide Fidel**; el plan no la cubre.
- **Scripts:** `build:prod` → `ng build --configuration production`, `build:staging` → `ng build --configuration staging`, `build:support` → `ng build --configuration support --output-path=dist/support` (`--aot` y `--optimization` sobran: ya los fija cada configuración).
- **Prueba de humo del service worker:** el build de producción apunta a la API real, así que se hace en una copia del repo en `/tmp/smoke` del contenedor con `fileReplacements` de `production` apuntando al `environment` local, y Playwright corta cualquier petición a `amblema.org` (`page.route('**/*amblema.org/**', r => r.abort())`). Se sirve con la imagen y el vhost de producción en un puerto local libre. Bundle viejo: el `dist/browser` versionado (Angular 11), servido igual y con el mismo corte.
- **Pendientes visuales:** el volteo del datepicker se fija con un test `readonly`; la borrosidad de las dos gráficas de línea se investiga (tamaño fraccionario del canvas) y se corrige si hay opción de chart.js, regenerando las dos referencias; los colores del PDF de PECA y la web pública quedan como comprobación con apoyo (tarea 8).
- **Web pública:** `amblema-front` (`git@github.com:amblemaorg/amblema-front.git`, clonado en `~/Projects/ROIBACK/amblema-front`, rama `master`). Se revisa cómo pinta el HTML de los posts (listas anidadas de Quill 2 y títulos vacíos sin `<br>`); si hace falta, ajuste de CSS en una rama propia de ese repo, sin push.
- **ESLint 6b** (recuento en la 21: 1630): 867 `template/prefer-control-flow` (los quita la migración), 466 `prefer-inject` y 180 `prefer-standalone` (se desactivan), y 117 a corregir: 78 `template/eqeqeq` (19 con arreglo automático), 34 `no-empty-lifecycle-method`, 3 `use-lifecycle-interface` (automáticos), 1 `no-output-native` (`@Output() finish`) y 1 `contextual-lifecycle`. `@typescript-eslint/*` 7.18.0 → 8.74.0 (peer `typescript <6.1`, ESLint `^8.57`), con `.eslintrc.json` igual.
- **`template/eqeqeq`:** cambiar `==` por `===` en plantillas puede cambiar el comportamiento si se comparan número y cadena. Cada caso no automático se resuelve mirando los tipos; si un lado puede ser número o cadena, se convierte explícitamente o se deja `==` con un `eslint-disable-next-line` justificado.

## Review Focus

- **Navegación por las cuatro pantallas de `requests` tras quitar el `children` duplicado** (entrar directo por URL, recargar y volver atrás): deben cargar igual que antes. Prueba: `verify:dist` completo y, en la tarea 1, abrir las cuatro URLs directas con `ng serve` sin NG04014.
- **Usuario con el backoffice de Angular 11 en caché** que entra tras el despliegue: tras recargar, debe acabar en el bundle nuevo sin quedarse en blanco ni mezclar ficheros. Prueba: el escenario de actualización de la tarea 6.
- **Rutas profundas servidas por nginx** (`/pages/...` al recargar) y los ficheros que genera el builder `application` (`chunk-*.js`, `ngsw.json`, `ngsw-worker.js`, `safety-worker.js`, `manifest.webmanifest`): deben servirse con el tipo correcto y sin caer en el `try_files` a `index.html`. Prueba: la prueba de humo de la tarea 6 pide cada uno y una ruta profunda.
- **Condiciones de plantilla con `==` entre número y cadena** al pasar a `===`: el comportamiento no debe cambiar. Prueba: E2E completo de la tarea 11 y revisión por tipos de cada caso manual.
- **`*ngIf … else` y `*ngFor` con `trackBy`/índices tras la migración a control flow**: mismas pantallas y mismos payloads. Prueba: `verify:dist` dos veces y `verify:mutating:dist` en la tarea 10.

---

## Fase 6

### Task 1: Ruta `requests` sin `children` duplicado (NG04014)

**Files:**
- Modify: `src/app/pages/pages-routing.module.ts:51-80`

- [ ] **Step 1: Quitar el `children`** de la ruta `requests`, dejando `path` y `loadChildren` a `RequestModule`.
- [ ] **Step 2: Verificar en `ng serve`** (`:2004`): login y las cuatro URLs directas (`/pages/requests/creation-requests`, `project-requests`, `requests-validate-information`, `amblema-confirmation-request`) cargan sin NG04014 ni otros errores de consola (script Playwright de un solo uso, borrado después; resultado en el informe).
- [ ] **Step 3: Verificar** `npm run build:dist && npm run verify:dist && npm run verify:mutating:dist`. Expected: 106/106 y 41/41 sin regenerar.
- [ ] **Step 4: Commit** — `Remove the duplicated requests child routes`.

### Task 2: `tsconfig` y tipos de Google Maps

**Files:**
- Modify: `tsconfig.json` (`module`), `package.json`, `package-lock.json`, `typings.d.ts` y `tsconfig*.json` (`types`) si mencionan `googlemaps`

- [ ] **Step 1: `module: "preserve"`** en `tsconfig.json`. Comprobar `./node_modules/.bin/tsc -p tsconfig.app.json --noEmit`: sin TS5095 (anotar cualquier otro error preexistente sin corregirlo).
- [ ] **Step 2: Sustituir `@types/googlemaps` por `@types/google.maps` 3.67.1** (exacta) y quitar las referencias a `googlemaps`.
- [ ] **Step 3: Verificar** `ng build` sin errores nuevos; `npm run build:dist && npm run verify:dist` (los mapas están en `readonly`). Expected: 106/106.
- [ ] **Step 4: Commit** — `Align the TypeScript module setting and move to @types/google.maps`.

### Task 3: Node 24

**Files:**
- Modify: `Dockerfile` (`FROM node:24.23.0`), `package.json` (`@types/node` 24.19.4), `package-lock.json`, `README.md` (Node de la rama)

- [ ] **Step 1: Etiquetar la imagen actual** como `amblema-backoffice-node22`, cambiar el `Dockerfile`, reconstruir y recrear `amblema-backoffice-dev-qa` con el mismo nombre, montajes, puertos, red y comando (`docker inspect` antes de borrarlo). Instalación limpia en un `docker run --rm` de la imagen nueva.
- [ ] **Step 2: Verificar** `node -v` → v24.23.0; `npm run build:dist && npm run verify:dist && npm run verify:mutating:dist`. Expected: 106/106 y 41/41 sin regenerar.
- [ ] **Step 3: Commit** — `Move the dev and build image to Node 24`.

### Task 4: Dependencias con avisos de seguridad

**Files:**
- Modify: `package.json`, `package-lock.json` (solo si hay arreglos dentro de la política)

- [ ] **Step 1: `npm audit --omit=dev --json`** en el contenedor; tabla en el informe: paquete, severidad, ruta de dependencia, arreglo disponible.
- [ ] **Step 2: Aplicar** solo los arreglos de parche o menor que no muevan Angular, Nebular ni librerías con API usada en `src/`, a versión exacta. El resto queda en el informe como propuesta para Fidel.
- [ ] **Step 3: Comprobar `@nebular/theme`:** si hay versión posterior a la 17.0.0 que ya no importe `_VIEW_REPEATER_STRATEGY`, anotarlo para Fidel (no se sube en esta tarea).
- [ ] **Step 4: Verificar** (si hubo cambios) `npm run build:dist && npm run verify:dist && npm run verify:mutating:dist`.
- [ ] **Step 5: Commit** — `Apply the in-range security fixes` (si no hubo cambios, sin commit y anotado en el ledger).

### Task 5: Scripts de build y ficheros sin uso

**Files:**
- Modify: `package.json` (`build:prod`, `build:staging`, `build:support`), `README.md`
- Delete: `prod.Dockerfile`, `build.sh`, `deploy.sh`, `deploy.Dockerfile`, `container.sh`, `vhost-template copy.conf`, `server/`, `performance/`

- [ ] **Step 1: Buscar referencias** de cada fichero a borrar (`git grep`, `angular.json`, los dos `docker-compose*.yml`, `ngsw-config.json`). Los que tengan alguna se quedan y se anotan.
- [ ] **Step 2: Reescribir los tres scripts** como en «Decisiones» y borrar los ficheros sin referencias.
- [ ] **Step 3: Verificar** los tres builds en `/tmp` del contenedor (`--output-path=/tmp/b-<conf>`): cada uno con `browser/index.html`, `ngsw.json` y `ngsw-worker.js` (`support` también si su configuración activa el SW; anotar lo que haya).
- [ ] **Step 4: README:** sección de despliegue (cómo se construye y qué sirve nginx), sección de vuelta atrás (restaurar el `dist/browser` anterior desde git o desde la copia del servidor) y la nota de que las credenciales de los scripts borrados siguen en el historial y hay que rotarlas.
- [ ] **Step 5: Commit** — `Rewrite the build scripts and remove the unused deploy files`.

### Task 6: Prueba de humo del despliegue con nginx y service worker

**Files:**
- Create: `e2e-playwright/tools/smoke-prod.sh` (build de producción con API local en `/tmp/smoke` y arranque del nginx de producción), `e2e-playwright/tests/smoke/prod-sw.spec.ts`
- Modify: `e2e-playwright/README.md`, `e2e-playwright/playwright.config.ts` (proyecto `smoke`, fuera de `verify:dist`)

**Interfaces:**
- Produces: `npm run smoke:prod` en `e2e-playwright/package.json`, que deja `dist` nuevo y viejo servidos en puertos locales (`SMOKE_NEW_PORT`, `SMOKE_OLD_PORT`) y ejecuta el proyecto `smoke`.

- [ ] **Step 1: `smoke-prod.sh`**: copia `/app` a `/tmp/smoke` en el contenedor, cambia allí (no en el repo) el `fileReplacements` de `production` al `environment` local, `ng build --configuration production --output-path=/tmp/smoke-dist`, copia el resultado fuera y levanta `devbinaural/nginx-angular:latest` con `vhost-template.conf` montado como en `docker-compose.yml` y la carpeta montada en `/home/amblema/dist/browser`. Falla si el bundle contiene `amblema.org/api`.
- [ ] **Step 2: `prod-sw.spec.ts`**, con `page.route('**/*amblema.org/**', r => r.abort())` en todos los tests:
  - `serves the new build`: `/` y una ruta profunda de las que cubre el E2E, pedida directamente → `index.html`; `ngsw.json`, `ngsw-worker.js`, `manifest.webmanifest` y un `chunk-*.js` → 200 con su tipo (`application/json`, `application/javascript`…), no `text/html`.
  - `registers the service worker`: tras cargar y esperar, `navigator.serviceWorker.controller` no es nulo y `ngsw/state` responde `NORMAL`.
  - `updates from the Angular 11 bundle`: mismo origen sirviendo primero el `dist/browser` versionado (Angular 11) hasta que su SW controla la página; se cambia la carpeta servida al build nuevo; tras como mucho dos recargas, el documento carga el `main-*.js` nuevo y la pantalla de login se pinta sin errores de consola.
- [ ] **Step 3: Ejecutar** `npm run smoke:prod`. Expected: 3/3. Si una cabecera o un tipo falla por el vhost, **parar y proponer a Fidel** el cambio en `vhost-template.conf` (spec).
- [ ] **Step 4: Commit** — `Smoke test the production build with nginx and the service worker`.

### Task 7: Datepicker y gráficas de línea

**Files:**
- Create: `e2e-playwright/tests/readonly/datepicker-flip.spec.ts`
- Modify (si hay opción): `src/app/pages/report/graphics-report/enrolled-schools-report/*`, `src/app/pages/report/graphics-report/sponsor-status/*` y sus referencias `*-chart-linux.png`

- [ ] **Step 1: Test `datepicker opens above the input near the bottom`**: en el modal de crear coordinador, con el input de fecha de nacimiento por debajo de y=650 en 1366x800, el contenedor del calendario tiene la clase `top` y su borde inferior queda por encima del input. Solo lectura (no guarda).
- [ ] **Step 2: Gráficas borrosas**: medir el tamaño del canvas de `enrolled-schools-chart` y `sponsor-status-chart` en la captura (CSS y atributos `width`/`height`). Si es fraccionario o el `devicePixelRatio` no cuadra, corregirlo con opciones de chart.js (`devicePixelRatio`, `maintainAspectRatio`/`aspectRatio`, alto entero del contenedor) y regenerar las dos referencias con doble verificación. Si no hay opción que lo corrija, anotarlo con las medidas en el registro visual.
- [ ] **Step 3: Verificar** `npm run build:dist && npm run verify:dist`. Expected: 107/107 (106 + el test nuevo).
- [ ] **Step 4: Commit** — `Pin the datepicker flip and fix the line chart sharpness` (o `Pin the datepicker flip` si las gráficas no cambian).

### Task 8: Web pública y PDF de PECA

**Files:**
- Repo `~/Projects/ROIBACK/amblema-front`: solo si hace falta, la hoja de estilos de los posts del blog, en una rama `angular-21-quill-2-html` sin push.
- Create: `.superpowers/sdd/2026-12-07-angular-21-phase-6/manual-checks.md` (guía de comprobación para Fidel)

- [ ] **Step 1: Web pública:** localizar cómo pinta el HTML de `blog`/contenido web; renderizar en un HTML estático con los estilos de la web tres muestras: lista anidada de Quill 2 (`<ul><li>a<ul><li>b</li></ul></li></ul>`), lista plana de Quill 1 con `ql-indent-1` y `<h2></h2>` / `<blockquote></blockquote>` vacíos. Captura de cada una en el informe.
- [ ] **Step 2: Si la lista anidada o los vacíos se ven mal** (sin sangría, títulos colapsados que pegan bloques), ajuste mínimo de CSS en `amblema-front` y nueva captura. Si se ven bien, sin cambios.
- [ ] **Step 3: PDF de PECA:** comprobar que los enlaces de color de las celdas de `peca-pdf-report-template.component.html` (clases y estilos) son los mismos que en `754d130b` (Angular 17) salvo el arreglo `cell: cell` de la 19; generar el PDF con la seed y pasar su primera página a imagen para el informe.
- [ ] **Step 4: `manual-checks.md`** para Fidel: qué mirar en el navegador (datepicker, gráficas, PDF, web), con las capturas de los pasos anteriores.
- [ ] **Step 5: Commit** en `amblema-front` solo si hubo ajuste — `Style the nested lists and empty blocks saved by Quill 2`.

### Task 9: Punto de control de la fase 6 y bundle de producción

**Files:**
- Modify: inventario, registro visual, `README.md`, `e2e-playwright/README.md`
- Modify (solo con el visto bueno de Fidel): `dist/browser/` (versionado)

- [ ] **Step 1: Integrar la rama principal:** `git fetch && git log --oneline actualizacion-stack..origin/master`; si hay commits, merge, llevarlos a la 21 y proponer E2E para pantallas nuevas.
- [ ] **Step 2: Suite completa:** `npm run build:dist && npm run verify:dist && npm run verify:dist && npm run verify:mutating:dist && npm run smoke:prod`, y builds de `production`, `staging` y `support` en `/tmp`. Expected: 107/107 dos veces, 41/41, 3/3, `amblema_qa` sin cambios.
- [ ] **Step 3: Documentación:** inventario (Node 24, `@types/google.maps`, dependencias, pendientes cerrados y los que quedan: cdk, rotación de credenciales), registro visual y README.
- [ ] **Step 4: Commit** — `Close phase 6 of the Angular upgrade` — y rama local `angular21-phase6`.
- [ ] **Step 5: Parar y preguntar a Fidel** si se genera ya el bundle de producción. Con su sí: `npm run build:prod` con salida en `dist` (sustituye `dist/browser`), comprobar `index.html`, `ngsw.json`, `ngsw-worker.js` y que el bundle apunta a la API de producción, y commit — `Production build of the Angular 21 backoffice`. Sin su sí, queda anotado como siguiente paso del despliegue.

## Fase 6b

### Task 10: Migración a control flow

**Files:**
- Modify: las plantillas que toque `ng generate @angular/core:control-flow` (unos 112 ficheros)

- [ ] **Step 1: Ejecutar** `./node_modules/.bin/ng generate @angular/core:control-flow` (sin opciones de formato) y revisar el diff: solo plantillas, sin cambios en `.ts` salvo imports de `CommonModule` que la migración quite. Comparar el número de ficheros con el diff guardado de la fase 5 (`.superpowers/sdd/2026-12-07-angular-21-phase-5/task-8-control-flow-migration.diff`).
- [ ] **Step 2: Verificar** `npm run build:dist && npm run verify:dist && npm run verify:dist && npm run verify:mutating:dist`. Expected: 107/107 dos veces y 41/41 sin regenerar. `ng lint`: los 867 `template/prefer-control-flow` desaparecen.
- [ ] **Step 3: Commit** — `Migrate the templates to the built-in control flow`.

### Task 11: ESLint sin errores

**Files:**
- Modify: `.eslintrc.json`, `package.json`, `package-lock.json`, y los ficheros con errores (unos 117)

- [ ] **Step 1: Configuración:** en el override de `*.ts` de `.eslintrc.json`, `"@angular-eslint/prefer-inject": "off"` y `"@angular-eslint/prefer-standalone": "off"`; `@typescript-eslint/eslint-plugin` y `parser` a 8.74.0. `ng lint`: sin el aviso de versión de TypeScript; anotar el recuento.
- [ ] **Step 2: Arreglos automáticos:** `ng lint --fix` (3 `use-lifecycle-interface` y 19 `template/eqeqeq`). Revisar cada `===` automático por tipos, como en «Decisiones».
- [ ] **Step 3: Arreglos manuales:** 34 `no-empty-lifecycle-method` (quitar el método vacío y su `implements` si queda sin uso), el resto de `template/eqeqeq`, `no-output-native` (`@Output() finish`: renombrar a `finished` y su uso en la plantilla del padre) y `contextual-lifecycle`. Si alguno no se puede corregir sin cambiar el comportamiento, `eslint-disable-next-line` con el motivo.
- [ ] **Step 4: Verificar** `ng lint` → 0 errores; `npm run build:dist && npm run verify:dist && npm run verify:mutating:dist`. Expected: 107/107 y 41/41 sin regenerar.
- [ ] **Step 5: Commit** — `Fix the ESLint errors without changing behaviour`.

### Task 12: Punto de control de la fase 6b

**Files:**
- Modify: inventario (ESLint en 0, reglas desactivadas y por qué), `README.md` (`npm run lint` vuelve a valer para `prepush`)

- [ ] **Step 1: Suite completa dos veces:** `npm run build:dist && npm run verify:dist && npm run verify:dist && npm run verify:mutating:dist && npm run smoke:prod`; `ng lint` → 0 errores. Expected: 107/107 dos veces, 41/41, 3/3.
- [ ] **Step 2: Documentación** al día y registro de cambios de las fases 6 y 6b para Fidel.
- [ ] **Step 3: Commit** — `Close phase 6b of the Angular upgrade` — y revisión final de las dos fases por un revisor nuevo. Push solo cuando Fidel lo pida.
