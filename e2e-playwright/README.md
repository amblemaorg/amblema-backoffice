# E2E del backoffice (actualización del stack)

Suite de Playwright que fija el comportamiento y el aspecto del backoffice en Angular 11
antes de actualizarlo. Es un proyecto independiente de Angular (con su propio
`package.json`) para que sobreviva a cada salto de versión.

## Entorno (solo local)

1. **BD:** en `amblema---db`, `docker compose up -d`.
2. **Backend** (rama `actualizacion-stack` de `amblema---backend`), con el override que
   apunta a `amblema_qa` y deja sin credenciales Gmail y SMTP, **para que no se envíe ningún
   correo**:
   ```bash
   docker compose -f docker-compose.yml -f docker-compose.e2e.yml up -d --build
   docker exec -w /home amblema_development_back python scripts/seed_qa.py --reset
   ```
3. **Frontend**, uno de los dos:
   - `serve` (por defecto): `docker-compose -f docker-compose.dev.yml up` (`ng serve` en
     http://localhost:2004).
   - `dist` (recomendado para ejecutar la suite): la build compilada de la configuración
     **por defecto** (`environment.ts`, API local), servida en http://localhost:2006 por
     `tools/serve-dist.js`, que Playwright arranca solo. Se genera con
     `npm run build:dist` (~1 min con el builder `application`; repetir solo si cambia `src/`). **Nunca** con
     `--configuration=production`: `environment.prod.ts` apunta a la API real de
     amblema.org.

## Protecciones

- `playwright.config.ts` se niega a correr contra hosts que no sean `localhost`.
- `global-setup.ts` aborta si:
  - el bundle servido contiene la API de producción o no usa `localhost:10505`;
  - el login del superadmin de QA falla, lo que significa que el backend no está usando
    `amblema_qa`.
- Cada prueba que abre una página (de los dos proyectos) falla si esta llama a un host
  fuera de la lista permitida (fixture `page` de `tests/fixtures.ts`). Las respuestas 5xx
  del backend quedan anotadas como `api-5xx`, y las pruebas que piden `apiServerErrors`
  exigen que no haya ninguna (los 4xx no se anotan: algunos flujos de `mutating` los
  esperan). Google Maps se aborta localmente: retrasaba `networkidle` y gastaba cuota de la
  clave real. El mapa sale oculto en las capturas.
- `tools/build-dist.sh` borra la build si contiene la API de producción.
- `tools/verify.sh` compara el recuento de documentos de `amblema_qa` antes y después de la
  suite de solo lectura, y falla si cambia.

## Proyectos

- **`readonly`:** navegación, modales que se cierran sin guardar y borrado siempre
  cancelado. Se ejecuta en paralelo (`E2E_WORKERS`, 4 por defecto).
- **`mutating`:** flujos de la Fase 3 que escriben en la BD (`tests/mutating/`). Se ejecuta
  en serie (`workers: 1` en el proyecto, aunque no se pase `--workers=1`) y **solo**: si la
  ejecución incluye otro proyecto (por ejemplo, `npx playwright test` sin `--project`), el
  `beforeAll` de cada spec falla antes de resembrar y `readonly` sigue sin tocarse. Lo
  detecta el reporter `tests/mutating/run-guard.ts`; si se cambia el reporter con
  `--reporter`, hay que añadirlo (`--reporter=list,./tests/mutating/run-guard.ts`) o las
  pruebas de `mutating` fallan sin resembrar. Cada spec resiembra `amblema_qa` y vuelve a iniciar sesión en su
  `beforeAll` (unos 21 s por fichero): el seed recrea al superadmin con otro id, y el token
  anterior daría 403 al escribir. El oráculo no son capturas, sino el JSON de las
  escrituras (POST, PUT, PATCH, DELETE) que el navegador envía a la API, normalizadas así:

  | Dato | Se guarda como |
  |---|---|
  | Ids de 24 hex (ruta y cuerpo) | `<id:N>`, por orden de primera aparición |
  | `password`, `createdAt`, `updatedAt`, `coordinate` | `<masked>` |
  | Imágenes en data URI / URLs de `/resources/images/` | `<image>` / `<image-url>` |

  **Aviso: correo.** Las aprobaciones de solicitudes y las altas de usuarios **intentan
  enviar correo**. Ejecuta este proyecto solo con `docker-compose.e2e.yml` (sin credenciales
  Gmail ni SMTP). La comprobación es automática: `tools/verify-mutating.sh` (antes de
  empezar) y `reseedAndLogin` (antes de cada reseed) abortan si
  `curl -s -X POST localhost:10505/test-email -H 'Content-Type: application/json' -d '{"to":"nobody@example.invalid"}'`
  no responde «SMTP credenciales no configuradas». Nunca llames a `/cron/*`.

## Uso

```bash
cd e2e-playwright
npm install
npx playwright install chromium   # solo la primera vez
npm run build:dist                # solo si cambia src/ y se va a usar el modo dist
```

**Iterar** (sin volver a sembrar, solo lo que interesa):

```bash
E2E_FRONTEND=dist npx playwright test --project=readonly -g "schools-users"
E2E_FRONTEND=dist npx playwright test --project=readonly --last-failed
```

**Verificar** (un seed `--reset` y una ejecución; falla si la BD cambia):

```bash
npm run verify:dist               # o `npm run verify` con ng serve
```

**Regenerar la referencia** (solo cuando cambian a propósito los datos del seed o una
pantalla). Después, revisa las capturas cambiadas y haz la verificación doble:

```bash
docker exec -w /home amblema_development_back python scripts/seed_qa.py --reset
E2E_FRONTEND=dist npm run test:update-baseline -- -g "<pantallas afectadas>"
npm run verify:dist && npm run verify:dist   # antes de cada commit de capturas
```

Las referencias JSON de las exportaciones (`tests/exports.spec.ts-snapshots/*.json`) se
regeneran igual (`-g "<informe>"`), y antes de aceptarlas se abre el diff del JSON: un
cambio de texto, de celda o de estilo es un cambio visible para quien descarga el informe
y va al registro de cambios visuales de la actualización.

**Verificar los flujos que escriben** (comprueba el bloqueo del correo, resiembra al
empezar cada spec y otra vez al terminar, pase o falle, para dejar `amblema_qa` en el
seed). `npm test` ejecuta `readonly` y después `verify:mutating`:

```bash
npm run verify:mutating:dist      # o `npm run verify:mutating` con ng serve
```

**Regenerar una referencia JSON** (solo si cambia a propósito lo que se escribe). Regenera
el **spec entero** (su ruta o `-g "<describe>"`), nunca una sola prueba: dentro de un spec
las pruebas están encadenadas (`edit` y `delete` actúan sobre lo que crea `create`), así
que `-g "<prueba>"` falla o graba un estado incompleto. Revisa el JSON resultante con
`git diff` (sin ids reales, sin fechas, con los estados esperados) antes de commitear, y
repite la verificación doble:

```bash
E2E_FRONTEND=dist npx playwright test --project=mutating \
  --update-snapshots=changed tests/mutating/<spec>.spec.ts
npm run verify:mutating:dist && npm run verify:mutating:dist
```

`npm run report` abre el informe HTML de la última ejecución.

## Estabilidad de las capturas

- La tolerancia es de **50 píxeles absolutos** (`maxDiffPixels`), suficiente para el
  suavizado de bordes del texto. No usar `maxDiffPixelRatio`: un 1 % de una página
  completa (unos 14 000 píxeles) dejaba pasar cambios de estado y badges.
- Chromium se lanza sin posicionamiento subpíxel de fuentes ni texto LCD, para que el
  renderizado del texto sea determinista.
- Google Fonts se sirve desde una caché local (`.cache/fonts/`, se crea en la primera
  ejecución).
- `settle()` espera a `networkidle` y a que no haya spinners, después a
  `document.fonts.ready`, y por último reconstruye el layout. Chromium a veces conservaba
  anchos de columna calculados con la fuente de reserva, y eso movía las tablas un píxel
  entre ejecuciones.
- El seed fija todas las fechas e inicializa los documentos que la API crea en su primer
  GET.
- Los modales se capturan solos (`locator.screenshot`). Las páginas se capturan completas
  solo si son más altas que la ventana.
- Las capturas de referencia son idénticas en los modos `serve` (JIT) y `dist` (AOT).

## Tiempos

Medidos en la máquina de desarrollo (4 núcleos, 7 GB de RAM), 78 pruebas:

| Configuración | Tiempo | Estabilidad |
|---|---|---|
| Antes: 1 worker, `ng serve` | 475 s (7,9 min) | 4 fallos intermitentes |
| 4 workers, `ng serve` | 247 s (4,1 min) | verificación en verde |
| 4 workers, `dist` | 170-180 s (2,8-3,0 min) | 2 verificaciones seguidas en verde |

Con `ng serve`, cada carga en frío baja unos 28 MB (21,6 MB son `vendor.js`, en modo JIT)
y compila las plantillas en el navegador: con 4 workers, la CPU es el cuello de botella.
La build `dist` baja unos 14 MB y no compila nada.

## Tiempos de `mutating`

35 pruebas (31 flujos y 4 de la autoprueba del normalizador), 8 specs con reseed, mismo
equipo y modo `dist`:

| Ejecución | Pruebas | Tiempo |
|---|---|---|
| `verify:mutating:dist` (1.ª) | 35 en verde | 527 s (8,8 min) |
| `verify:mutating:dist` (2.ª) | 35 en verde | 522 s (8,7 min) |
| `verify:dist` después (solo lectura) | 78 en verde, 4 omitidas | 216 s, «amblema_qa unchanged» |

Las 4 omitidas de `readonly` son condicionales de `details.spec.ts`: listas sin acción de
editar o borrar.

## Contenido

- `tests/datepicker-flip.spec.ts`: el calendario de `ngx-bootstrap` se abre encima del input de
  fecha de nacimiento (modal de registrar coordinador, 1366x800); no guarda nada.
- `tests/login.spec.ts`: formulario, error de credenciales, contraseña limitada a 8
  caracteres, login y redirección de rutas protegidas.
- `tests/navigation.spec.ts`: una captura por cada ruta del menú (`tests/data.ts`).
- `tests/details.spec.ts`: modales de registro, vista, edición y borrado (cancelado) de las
  listas, y los módulos de formación de los proyectos.
- `tests/lapses.spec.ts`: las actividades activas de cada lapso, navegando por el menú.
- `tests/map.spec.ts`: el formulario de escuela y las solicitudes de proyecto y de
  creación de escuela inicializan el mapa con las coordenadas del seed (`SEED_MAP` en
  `tests/data.ts`). Google Maps nunca se llama: `tests/maps-stub.ts` sirve en su lugar un
  `google.maps` mínimo que registra en `window.__mapsCalls` el centro, los marcadores y
  las peticiones al geocoder para `@angular/google-maps` (también servía para `@agm/core`). El
  contenedor del mapa sigue enmascarado en las capturas.
- `tests/exports.spec.ts`: exportaciones de informes (PDF y Excel de padrinos,
  coordinadores, escuelas y docentes; PECA; diagnósticos y pines; olimpiadas de
  matemáticas y de lectura) y las gráficas de escuelas inscritas y padrinos (captura tras
  «Consultar» + su PDF). La referencia es un JSON normalizado por `tests/exports.ts`:
  - PDF: líneas de texto por página (`pdfjs-dist`). Los PDF que se abren en pestaña se
    capturan desde `URL.createObjectURL`. Los PDF de gráficas son imagen: solo se comprueba
    que hay una página; la gráfica la cubre la captura.
  - Excel: celdas con valor, negrita, relleno y color, y celdas combinadas (`exceljs` para
    `.xlsx`; los `.xls` antiguos se leen con SheetJS y solo tienen valores y combinadas).
  - La fecha del día (`<HOY>`) y la hora de los nombres de fichero (`<HORA>`) se
    enmascaran. Cada exportación debe contener un dato del seed: una exportación vacía
    nunca llega a ser referencia.
  - `tests/exports-normalize.spec.ts`: autoprueba de los normalizadores (sin navegador).
  - `tests/yearbook.spec.ts`: las gráficas de barras del detalle de anuario
    (`graphic-bar`), sobre la solicitud de anuario del seed.
- `tests/table.ts`: los selectores de `angular2-smart-table` (`angular2-smart-table`,
  acciones de fila `a.angular2-smart-action` con `rowAction`, cabeceras) y de los modales,
  en un solo sitio; los specs de `mutating` también los usan.
- `tests/*-snapshots/`: la referencia tomada en Angular 11. Las que se han regenerado a
  propósito durante la actualización (gráficas con chart.js 3 y 4, datos nuevos del seed,
  hora con el locale `es-VE` de Angular 21)
  están en `docs/superpowers/specs/2026-12-01-angular-21-visual-changes.md`.
- `tests/mutating/`: ver su [README](tests/mutating/README.md) (flujos, referencias y
  bugs conocidos). Una línea por spec:
  - `admin-users.spec.ts`, `sponsors-users.spec.ts`: alta, edición y borrado.
  - `coordinators-users.spec.ts`: alta, edición, borrado y borrado bloqueado (419).
  - `schools-users.spec.ts`: alta, alta con código repetido (se acepta: 201), edición y
    borrado.
  - `projects.spec.ts`: alta, duplicado (400), fase PECA incompleta (400), edición y
    borrado.
  - `requests-project-creation.spec.ts`: aprobar y rechazar solicitudes de proyecto y de
    creación de usuario.
  - `requests-validation-confirmation.spec.ts`: validación de información y confirmación
    de AmbLeMa.
  - `content.spec.ts`: meta de lectura (PECA) y guardado de la home web (201: el seed no
    tiene `WebContent`).
  - `writes.spec.ts`: autoprueba del normalizador de escrituras.

**Usuarios de QA:** `qa-superadmin@example.invalid` / `QaAdm26!`. El resto de los
usuarios `qa-*@example.invalid` usan `QaUser26`.

## Prueba de humo de producción (`smoke`)

`npm run smoke:prod` (sin backend ni `.dist`; necesita el contenedor `amblema-backoffice-dev-qa`
y la imagen `devbinaural/nginx-angular:latest`) comprueba el despliegue real:

- Copia `/app` a `/tmp/smoke` **dentro del contenedor**, apunta allí el `fileReplacements` de
  `production` a un `environment.smoke.ts` (producción activada, API local) y construye con
  `--configuration production`. Falla si el bundle contiene `amblema.org/api`. El repo no se toca.
- Extrae de git el bundle de Angular 11 (`SMOKE_OLD_REF`, por defecto `3b1c3783`) como «viejo».
- Sirve ambos desde **un solo origen** (`SMOKE_PORT`, 2106 por defecto) con la imagen y
  `vhost-template.conf` de producción; `dist/browser` es un symlink que el test de actualización
  cambia de `old` a `new` (mismo origen, así se ejercita el service worker real).
- Ejecuta el proyecto `smoke` (`tests/smoke/prod-sw.spec.ts`): ficheros y tipos que sirve nginx,
  registro del service worker y actualización desde Angular 11 y vuelta atrás a Angular 11. Todo corta `amblema.org`
  (`page.route` más `--host-resolver-rules`, que cubre las peticiones del propio service worker).
- El proyecto solo existe con `SMOKE_PROD=1` (lo pone el script): no entra en `verify:dist`,
  `verify:mutating:dist` ni en un `playwright test` sin proyecto.
- Al salir (también si falla) borra el contenedor `amblema-smoke-prod-nginx`, `/tmp/smoke*` del
  contenedor y el directorio temporal del host. `SMOKE_KEEP=1` los conserva.
- `/manifest.webmanifest` se comprueba solo como 200 y «no `text/html`»: nginx 1.17.8 no tiene tipo
  para `.webmanifest` y lo sirve como `application/octet-stream`. La propuesta
  `location = /manifest.webmanifest { default_type application/manifest+json; }` en
  `vhost-template.conf` queda pendiente de Fidel (el vhost no se ha tocado).
- Un único origen y puerto (`SMOKE_PORT`) en vez de dos puertos nuevo/viejo: el test de
  actualización cambia el symlink servido, que es lo que ejercita el service worker.
- Límite: Playwright 1.52 no ve las peticiones que hace el propio service worker (solo con
  `PW_EXPERIMENTAL_SERVICE_WORKER_NETWORK_EVENTS`, que cambia cómo se maneja el worker y no se
  usa). Los tests comprueban que ninguna respuesta de amblema.org llegue al contexto, pero para
  el tráfico del worker la única barrera es `--host-resolver-rules` del proyecto `smoke`.
