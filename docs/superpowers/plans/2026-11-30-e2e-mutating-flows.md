# E2E de flujos que escriben (Fase 3) — Plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.
>
> **Sin TDD** (regla de Fidel): en cada tarea primero el código y después la ejecución que
> lo valida. Cada tarea indica el **modelo** que la implementa; la revisión de cada tarea y
> la revisión final de la rama las hace **Opus**.

**Goal:** suite Playwright `mutating` que ejecuta los flujos de escritura del backoffice y
compara, contra un JSON de referencia, las peticiones de escritura que envía el frontal.

**Architecture:** cada spec de `e2e-playwright/tests/mutating/` resiembra `amblema_qa` y
vuelve a iniciar sesión en su `beforeAll`, de modo que es independiente de las demás. Un
registrador escucha las respuestas del backend local a peticiones `POST/PUT/PATCH/DELETE`,
las normaliza (ids, campos volátiles, imágenes) y las compara con `toMatchSnapshot`. La
interfaz se comprueba solo con el toast y el efecto en la lista.

**Tech Stack:** Playwright 1.x (TypeScript), backoffice Angular 11 servido en modo `dist`
(:2006), backend Flask en `amblema_development_back` con `docker-compose.e2e.yml`, Mongo
`amblema_qa`, `scripts/seed_qa.py`.

**Spec:** `docs/superpowers/specs/2026-11-30-e2e-mutating-flows-design.md`

## Asignación de modelos

| Tarea | Modelo | Motivo |
|---|---|---|
| 1. Infraestructura (registrador, sesión, verify) | Opus | Todo lo demás depende de sus interfaces y de que la normalización sea determinista |
| 2. Administradores | Sonnet | Primer CRUD; fija el patrón que copian los demás |
| 3. Coordinadores | Sonnet | Datepicker y caso 419 |
| 4. Padrinos | Sonnet | Patrón de la tarea 2 con un formulario propio |
| 5. Escuelas | Opus | Mapa, geolocalización y campos dependientes |
| 6. Proyectos | Sonnet | ng-select y error de escuela duplicada |
| 7. Solicitudes: proyecto y creación | Opus | Crean usuarios y proyectos; bug NGXS conocido |
| 8. Solicitudes: validación y confirmación AmbLeMa | Sonnet | Mismo patrón, menos efectos |
| 9. Contenido: metas e inicio | Sonnet | Subida de imágenes y payload grande |
| 10. Documentación y verificación final | Haiku | Mecánica: README y comandos |
| Revisión por tarea y de la rama | Opus | — |

Las tareas 2-9 dependen solo de la 1; entre ellas son independientes (cada spec resiembra).
Se ejecutan **en serie** porque comparten la BD y el backend.

## Global Constraints

- Solo stack local: `BASE_URL`/`API_URL` en `localhost`; backend arrancado con
  `docker-compose.e2e.yml` (BD `amblema_qa`, credenciales de correo vacías). Comprobar antes
  de empezar: `curl -s -X POST localhost:10505/test-email -H 'Content-Type: application/json' -d '{"to":"nobody@example.invalid"}'` → `"SMTP credenciales no configuradas"`.
- Nunca llamar a `/cron/*`, nunca pulsar «Iniciar un nuevo año escolar», nunca «Circunscribir».
- No se toca `src/` del backoffice. Los cambios del seed van en la rama
  `actualizacion-stack` de `amblema---backend`.
- Datos nuevos: correos `qa-e2e-<algo>@example.invalid`, contraseñas de **exactamente 8
  caracteres** (`QaE2e26!`), documentos y códigos que no colisionen con el seed
  (cédulas `3xxxxxxx`, códigos de plantel `QAE..`).
- Las filas se localizan por texto (nombre, correo), nunca por índice.
- Ejecutar siempre en modo `dist`: `E2E_FRONTEND=dist`. La build `.dist` solo se regenera si
  cambia `src/` (`npm run build:dist`, ~10 min, nunca `--configuration=production`).
- La tolerancia de capturas existentes (`maxDiffPixels: 50`) no se toca; esta suite no añade
  capturas de pantalla.
- Funciones nuevas con tipos en todos los parámetros y docstring estilo `:param x:` en
  inglés, como `tests/fixtures.ts`. Comentarios en inglés.
- Commits en la rama `actualizacion-stack`, mensajes en inglés, terminando con
  `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- Al terminar cualquier tarea, la suite `readonly` debe seguir verde: `npm run verify:dist`.

## Review Focus

1. **Un 4xx guardado como referencia.** Si el flujo falla, el JSON lo grabaría como
   «esperado». Cada test afirma el estado esperado de cada escritura con
   `expectStatuses(log, [...])` *antes* de `expectWrites`, y el estado va en la referencia.
2. **Ids que cambian en cada seed** (usuarios, roles, estados, municipios, proyectos).
   Se reemplazan por `<id:N>` según el orden de aparición, de forma que la referencia
   conserve qué valores son iguales entre sí. El test del normalizador lo fija (tarea 1).
3. **La BD queda sucia para la suite `readonly`.** `verify-mutating.sh` resiembra al
   terminar y la tarea 10 ejecuta `verify:dist` después de `verify:mutating:dist`.
4. **Token caducado tras el reseed.** El JWT lleva el id del superadmin; después de
   `--reset` las escrituras devuelven 403. `reseedAndLogin` siempre vuelve a iniciar sesión;
   el test de la tarea 1 lo comprueba con una escritura real.
5. **Ficheros en disco del backend.** El guardado del inicio web escribe imágenes en
   `resources/images/webcontent/`. La tarea 9 comprueba `git -C ../../amblema---backend status --short`
   y, si aparecen ficheros sin ignorar, los añade a `.gitignore` del backend o los borra en `afterAll`.

---

## Mapa de ficheros

```
e2e-playwright/
  playwright.config.ts              # mod: storageState propio del proyecto mutating
  package.json                      # mod: scripts test:mutating:dist, verify:mutating(:dist)
  tools/verify-mutating.sh          # new: reseed → mutating → reseed
  tests/mutating/
    session.ts                      # new: reseedAndLogin()
    writes.ts                       # new: recordWrites(), normalizeWrites(), expectWrites(), expectStatuses()
    ui.ts                           # new: expectToast(), pickNgSelect(), confirmDeleteDialog()
    writes.spec.ts                  # new: self-test del normalizador + token tras reseed
    admin-users.spec.ts             # tarea 2
    coordinators-users.spec.ts      # tarea 3
    sponsors-users.spec.ts          # tarea 4
    schools-users.spec.ts           # tarea 5
    projects.spec.ts                # tarea 6
    requests-project-creation.spec.ts   # tarea 7
    requests-validation-confirmation.spec.ts  # tarea 8
    content.spec.ts                 # tarea 9
    assets/slide.png                # tarea 9 (PNG pequeño, fijo)
    *.spec.ts-snapshots/*.json      # referencias generadas
    README.md                       # tarea 10
README.md                           # tarea 10: sección «Flujos que escriben»
```

---

### Task 1: Infraestructura de la suite `mutating` — **Opus**

**Files:**
- Create: `e2e-playwright/tests/mutating/session.ts`, `writes.ts`, `ui.ts`, `writes.spec.ts`
- Create: `e2e-playwright/tools/verify-mutating.sh`
- Modify: `e2e-playwright/playwright.config.ts` (proyecto `mutating`)
- Modify: `e2e-playwright/package.json` (scripts)

**Interfaces:**
- Consumes: `API_URL`, `BASE_URL` de `playwright.config.ts`; `SUPERADMIN` de `tests/data.ts`;
  `test`, `expect` de `tests/fixtures.ts`; `openModal` de `tests/table.ts`.
- Produces:
  - `session.ts`: `export const MUTATING_STATE = '.auth/mutating.json'`;
    `export async function reseedAndLogin(browser: Browser): Promise<void>`.
  - `writes.ts`:
    - `export type RawWrite = { method: string; url: string; body: string | null; status: number }`
    - `export type NormalizedWrite = { method: string; path: string; status: number; body: unknown }`
    - `export type WriteLog = { readonly writes: RawWrite[] }`
    - `export function recordWrites(page: Page): WriteLog`
    - `export function normalizeWrites(raw: RawWrite[]): NormalizedWrite[]`
    - `export function expectStatuses(log: WriteLog, expected: number[]): void`
    - `export function expectWrites(log: WriteLog, name: string): void`
  - `ui.ts`:
    - `export async function expectToast(page: Page, title: string, message: string | RegExp): Promise<void>`
    - `export async function pickNgSelect(scope: Locator, label: string | RegExp, option: string | RegExp): Promise<void>`
    - `export async function confirmDeleteDialog(page: Page): Promise<void>`

- [ ] **Step 1: `session.ts`**
  `reseedAndLogin` ejecuta `docker exec -w /home amblema_development_back python scripts/seed_qa.py --reset`
  con `execFileSync` (timeout 120 s; lanza si el código ≠ 0). Después abre un contexto nuevo
  sin estado, inicia sesión por la interfaz igual que `tests/auth.setup.ts` y guarda
  `storageState` en `MUTATING_STATE`. Docstring: explica que el JWT lleva el id del
  superadmin y que el reseed lo invalida (403 en escrituras).

- [ ] **Step 2: `writes.ts`**
  - `recordWrites`: `page.on('response')` y guarda las respuestas cuya URL empieza por
    `API_URL` y cuyo método es `POST|PUT|PATCH|DELETE`, excepto `/auth/login`. `body` es
    `request.postData()`.
  - `normalizeWrites`, en este orden:
    1. `path` = `pathname + search` sin el prefijo de `API_URL`; `body` = `JSON.parse` o `null`.
    2. Cualquier cadena de 24 hex (`/\b[0-9a-f]{24}\b/g`), en el path o en valores de
       cualquier profundidad, se sustituye por `<id:N>`; `N` empieza en 1 y se asigna por
       orden de primera aparición recorriendo las escrituras en orden y, dentro de cada
       una, primero el path y luego el body en profundidad con las claves en orden de inserción.
    3. Claves `password`, `createdAt`, `updatedAt`, `coordinate` → `'<masked>'` (si existen).
    4. Cadenas que empiezan por `data:image/` → `'<image>'`; URLs que contienen
       `/resources/images/` → `'<image-url>'`.
  - `expectStatuses`: `expect(log.writes.map(w => w.status)).toEqual(expected)`.
  - `expectWrites`: `expect(JSON.stringify(normalizeWrites(log.writes), null, 2) + '\n').toMatchSnapshot(`${name}.json`)`.

- [ ] **Step 3: `ui.ts`**
  - `expectToast`: localiza `nb-toast` que contenga `title` y `message`, visible con
    timeout 10 s (algunos toasts llegan con 2500 ms de retraso).
  - `pickNgSelect`: dentro de `scope`, abre el `ng-select` asociado a la etiqueta, escribe
    el texto si es un `string` y pulsa la opción `.ng-option` que coincida.
  - `confirmDeleteDialog`: pulsa «Confirmar» en `openModal(page)` y espera a que no haya
    modales visibles.

- [ ] **Step 4: `playwright.config.ts` y `package.json`**
  - El proyecto `mutating` usa `{ ...browser, storageState: MUTATING_STATE }` y deja de
    depender de `setup` (la sesión la crea `reseedAndLogin`). Importa la constante de
    `tests/mutating/session.ts`.
  - Scripts: `"test:mutating:dist": "E2E_FRONTEND=dist playwright test --project=mutating --workers=1"`,
    `"verify:mutating": "bash tools/verify-mutating.sh"`,
    `"verify:mutating:dist": "E2E_FRONTEND=dist bash tools/verify-mutating.sh"`.
  - Mantener `test:mutating` con `--pass-with-no-tests`.

- [ ] **Step 5: `tools/verify-mutating.sh`**
  `set -euo pipefail`; ejecuta `npx playwright test --project=mutating --workers=1 "$@"`,
  guarda el estado y, pase lo que pase (`trap`), deja `amblema_qa` resembrada con
  `seed_qa.py --reset`. Imprime la duración. Sale con el estado de Playwright.

- [ ] **Step 6: `writes.spec.ts`**
  - `test('normalizeWrites numbers ids by first appearance')`: dos `RawWrite` sintéticas,
    la primera con path `/users/aaaaaaaaaaaaaaaaaaaaaaaa?userType=1` y body con
    `role: 'bbbbbbbbbbbbbbbbbbbbbbbb'`, la segunda con path `/projects/bbbbbbbbbbbbbbbbbbbbbbbb`.
    Espera paths `/users/<id:1>?userType=1` y `/projects/<id:2>` y `body.role === '<id:2>'`.
  - `test('normalizeWrites masks volatile values')`: body con `password`, `createdAt`,
    `image: 'data:image/png;base64,AAA'`, `photo: 'http://localhost:10505/resources/images/x.png'`
    → `'<masked>'`, `'<masked>'`, `'<image>'`, `'<image-url>'`.
  - `test('session after reseed is accepted for writes')`: `beforeAll` llama a
    `reseedAndLogin`; el test abre `/pages/admin-users`, comprueba que `waitForRows`
    encuentra filas y hace, con el token del localStorage,
    `page.request.post(`${API_URL}/users?userType=1`, { data: {} })`: espera **400**
    (validación), no 403. Con el token anterior al reseed devolvía 403. No crea nada.

- [ ] **Step 7: Ejecutar**
  Run: `cd e2e-playwright && E2E_FRONTEND=dist npx playwright test --project=mutating --workers=1 tests/mutating/writes.spec.ts`
  Expected: 3 passed. Luego `npm run verify:dist` → verde y «amblema_qa unchanged».

- [ ] **Step 8: Commit**
  ```bash
  git add e2e-playwright/tests/mutating e2e-playwright/tools/verify-mutating.sh e2e-playwright/playwright.config.ts e2e-playwright/package.json
  git commit -m "Add write-recording infrastructure for the mutating E2E suite"
  ```

---

### Task 2: Administradores — **Sonnet**

**Files:** Create `e2e-playwright/tests/mutating/admin-users.spec.ts`
**Interfaces:** Consumes todo `Produces` de la tarea 1 y `clickRowAction`, `waitForRows`,
`tableRows`, `openModal` de `tests/table.ts`.

Formulario: `src/app/pages/user/roles-and-permits/admin-users-layout/admin-user-form/` (un
mismo componente para alta y edición). El modal sigue abierto tras el alta: cerrarlo con
`closeModal`.

- [ ] **Step 1: Escribir el spec** con `test.describe.configure({ mode: 'serial' })`,
  `beforeAll(({ browser }) => reseedAndLogin(browser))` y tres tests encadenados:
  - `create`: «REGISTRAR»; datos: `firstName 'Elena'`, `lastName 'Pruebas'`,
    `function 'Analista'`, `phone '04140000001'`, `cardType 'V'`, `cardId '30000001'`,
    `email 'qa-e2e-admin@example.invalid'`, `password 'QaE2e26!'`, estado y municipio:
    la primera opción de cada `ng-select` por texto visible (anotar cuál en el spec),
    `address 'Calle QA 1'`. Toast `('Registro', 'Usuario registrado satisfactoriamente')`.
    `expectStatuses(log, [201])`, `expectWrites(log, 'admin-create')`, fila con el correo visible.
  - `edit`: acción editar en la fila del correo; `function` → `'Coordinadora'`; toast
    `('Actualización', 'Usuario actualizado satisfactoriamente')`; `[200]`; `'admin-edit'`.
  - `delete`: borrar esa fila, `confirmDeleteDialog`; toast
    `('Eliminación', 'Usuario administrador eliminado')`; `[200]`; `'admin-delete'`; la fila
    desaparece. No tocar `Ana Administradora` (marca de seed).

- [ ] **Step 2: Generar la referencia**
  Run: `E2E_FRONTEND=dist npx playwright test --project=mutating --workers=1 tests/mutating/admin-users.spec.ts --update-snapshots`
  Revisar a mano los 3 JSON: sin ids reales, sin fechas, `password` enmascarada, `cardType` codificado.

- [ ] **Step 3: Ejecutar dos veces sin actualizar** (mismo comando sin `--update-snapshots`)
  Expected: 3 passed en ambas.

- [ ] **Step 4: Commit** `Add mutating E2E for admin users`

---

### Task 3: Coordinadores — **Sonnet**

**Files:** Create `e2e-playwright/tests/mutating/coordinators-users.spec.ts`
**Interfaces:** como la tarea 2.

Formulario: `src/app/pages/user/sign-up/coordinators-users-layout/coordinators-users-form/`.
`birthdate` es un bsDatepicker (`DD MMM YYYY`, máximo hoy); se envía como ISO UTC y depende
de `timezoneId` (ya fijado a `America/Caracas`): **no se enmascara**, es justo lo que vigila.

- [ ] **Step 1: Spec** con el mismo esqueleto que la tarea 2:
  - `create`: datos personales como en la tarea 2 con `cardId '30000002'`,
    `email 'qa-e2e-coordinador@example.invalid'`, `birthdate` 15 de marzo de 1990 elegida
    en el calendario (no escribiendo), `gender` primera opción, `homePhone '02120000001'`,
    `addressCity 'Caracas'`, `addressHome 'Casa QA'`. Toast
    `('Registro', 'Usuario coordinador registrado')`; `[201]`; `'coordinator-create'`.
  - `edit`: `profession` → `'Docente'`; `[200]`; `'coordinator-edit'`.
  - `delete`: el creado; toast `('Eliminación', 'Usuario coordinador eliminado')`; `[200]`;
    `'coordinator-delete'`.
  - `delete blocked`: borrar «Carla Rojas» (en proyecto PECA) → `[419]`, toast de título
    `'Error'` con `/Error al eliminar\. El registro está relacionado con/`, la fila sigue;
    `'coordinator-delete-blocked'`.
  - No usar la acción de reenviar contraseña (genera una contraseña nueva y envía correo).

- [ ] **Step 2-4:** generar referencia, revisar los JSON, dos ejecuciones verdes, commit
  `Add mutating E2E for coordinator users`.

---

### Task 4: Padrinos — **Sonnet**

**Files:** Create `e2e-playwright/tests/mutating/sponsors-users.spec.ts`

Formulario propio (no hereda `BaseForm`):
`src/app/pages/user/sign-up/sponsors-users-layout/sponsors-users-form/`. Tras guardar, el
botón puede quedarse en «Guardando...» (`showProgress` no se resetea): cerrar el modal y
seguir; no esperar a que el botón vuelva.

- [ ] **Step 1: Spec**:
  - `create`: `name 'Padrino E2E C.A.'`, `email 'qa-e2e-padrino@example.invalid'`,
    `password 'QaE2e26!'`, `companyRif '300000031'`, `companyType` «Tienda» (`'2'`),
    `companyPhone '02120000002'`, contacto `'Luis' 'Contacto'`
    `'qa-e2e-contacto@example.invalid'` `'04140000002'`, estado/municipio primera opción,
    `addressCity 'Valencia'`, `address 'Av. QA 2'`. Toast
    `('Registro', 'Padrino registrado satisfactoriamente')`; `[201]`; `'sponsor-create'`.
  - `edit`: `companyType` → «Otro» (`'0'`) y `companyOtherType 'Cooperativa'` (pasa a
    obligatorio); `[200]`; `'sponsor-edit'`.
  - `delete`: toast `('Eliminación', 'Usuario padrino eliminado')`; `[200]`; `'sponsor-delete'`.

- [ ] **Step 2-4:** referencia, revisión, dos verdes, commit `Add mutating E2E for sponsor users`.

---

### Task 5: Escuelas — **Opus**

**Files:** Create `e2e-playwright/tests/mutating/schools-users.spec.ts`

Formulario: `src/app/pages/user/sign-up/schools-users-layout/schools-users-form/` y el mapa
`src/app/pages/_components/shared/map/geo-map/`. Google Maps está abortado en
`tests/fixtures.ts`, así que el geocodificador no emite; `coordinate` sale de
`navigator.geolocation` en el alta.

- [ ] **Step 1: Spec** con
  `test.use({ geolocation: { latitude: 10.4806, longitude: -66.9036 }, permissions: ['geolocation'] })`
  (`coordinate` igualmente enmascarada por el normalizador; el valor fijo evita el aviso
  «Las coordenadas son requeridas»):
  - `create`: `name 'U.E. E2E Prueba'`, `code 'QAE01'`, `email 'qa-e2e-escuela@example.invalid'`,
    `password 'QaE2e26!'`, `phone '02120000003'`, dirección (estado/municipio primera
    opción, `addressCity 'Maracay'`, `addressZoneType` «Sector», `addressZone 'Centro'`,
    `address 'Calle QA 3'`), director `'Rosa' 'Directora' 'qa-e2e-director@example.invalid' '04140000003'`,
    `nStudents '120'`. Toast `('Registro', 'Usuario escuela registrado')`; `[201]`; `'school-create'`.
    Comprobar en la referencia que los opcionales vacíos van como `null`
    (`sanitizeNoRequiredData`).
  - `create duplicate code`: repetir con `code 'QA004'` (de «U.E. Andrés Bello») → toast
    `('Error de datos', 'El código del plantel esta en uso')`; la referencia
    `'school-create-duplicate'` guarda el 4xx que devuelva (afirmarlo con `expectStatuses`).
  - `edit`: `nStudents` → `'150'`; `[200]`; `'school-edit'`.
  - `delete`: toast `('Eliminación', 'Usuario escuela eliminado')`; `[200]`; `'school-delete'`.
  - No editar ni borrar «U.E. Andrés Bello»: la usa la tarea 6.

- [ ] **Step 2:** si el formulario no llega a enviar por la falta de geocodificación,
  documentar en el spec el motivo exacto y resolverlo **sin** tocar `src/` (p. ej. con
  `page.route` sobre el geocodificador devolviendo una respuesta fija). Parar y avisar si
  no es posible.

- [ ] **Step 3-5:** referencia, revisión, dos verdes, commit `Add mutating E2E for school users`.

---

### Task 6: Proyectos — **Sonnet**

**Files:** Create `e2e-playwright/tests/mutating/projects.spec.ts`

Formulario: `src/app/pages/projects/project-form/`. Payload `{sponsor, school, coordinator, phase}`.

- [ ] **Step 1: Spec**:
  - `create`: solo escuela «U.E. Andrés Bello» con `pickNgSelect`, fase «En pasos». Toast
    `('Registro proyecto', 'Proyecto registrado correctamente')`; `[201]` (o el 2xx real:
    afirmarlo); `'project-create'`.
  - `create duplicate school`: escuela «U.E. Los Samanes» → toast `'Escuela dublicada'`
    (sic); 4xx afirmado; `'project-create-duplicate'`.
  - `create phase 2 incomplete`: fase «En PECA» con solo el coordinador «María Torres» →
    toast `('Error', 'Al crear un proyecto en fase PECA, se debe seleccionar las tres entidades.')`;
    4xx afirmado; `'project-create-peca-incomplete'`. Se usa María Torres porque su proyecto
    (`in_steps`) no es «en solitario»: aunque la creación prosperara por error,
    `removeEmptyProjects` no lo borraría.
  - `edit`: el proyecto creado, añadir padrino «Fundación Horizonte»; toast
    `('Actualización', 'Actualización de proyecto exitoso')`; `'project-edit'`.
  - `delete`: toast `('Eliminación', 'Se ha eliminado un proyecto')`; `'project-delete'`.

- [ ] **Step 2-4:** referencia, revisión, dos verdes, commit `Add mutating E2E for projects`.

---

### Task 7: Solicitudes de proyecto y de creación — **Opus**

**Files:** Create `e2e-playwright/tests/mutating/requests-project-creation.spec.ts`

Patrón común: icono ojo de la fila → modal → `<select>` «Acciones para la solicitud»
(`'2'` Aceptar, `'3'` Rechazar) → «Proceder» → «Confirmar». **Nunca** el icono de papelera.
Las aprobaciones crean usuarios y envían correo: con el override, `send_email` devuelve 400
pero el endpoint responde 200 y persiste.

- [ ] **Step 1: Spec**, un `describe` por bandeja, ambos con `reseedAndLogin` en el
  `beforeAll` del fichero:
  - `/pages/requests/project-requests`:
    - aprobar «U.E. Contacto Escuela» → `PUT schoolscontacts/<id>` `{"status":"2"}`; toast
      `('Solicitud', 'Se ha cambiado de estatus la solicitud')`; `[200]`;
      `'project-request-approve-school'`. Después, en `/pages/schools-users`, la fila
      `qa-contacto-escuela@example.invalid` existe.
    - rechazar «Comercial Contacto C.A.» → `sponsorscontacts`, `{"status":"3"}`;
      `'project-request-reject-sponsor'`.
    - aprobar «Rosa Contacto» → `coordinatorscontacts`; `'project-request-approve-coordinator'`.
  - `/pages/requests/creation-requests`:
    - aprobar «U.E. Buscada por Coordinador» → `requestsfindschool`; toast
      `('Solicitud', 'Se ha cambiado de estatus la solicitud')`; `'creation-request-approve-school'`.
    - rechazar «Padrino Buscado C.A.» → `requestsfindsponsor` (sin toast: afirmar solo el
      estado de la fila «Rechazada»); `'creation-request-reject-sponsor'`.
    - aprobar «Coordinador Buscado» → `requestsfindcoordinator`. Bug conocido:
      `SetCoordinatorUser(undefined)` puede dar un error de consola NGXS; el test **no**
      falla por él, pero lo anota con `test.info().annotations` si aparece.
      `'creation-request-approve-coordinator'`.
  - En todos: la columna de estado de la fila pasa a «Aceptada» o «Rechazada».

- [ ] **Step 2:** comprobar tras la ejecución, en los logs del backend
  (`docker logs --since 5m amblema_development_back`), que aparecen los errores de correo
  («SMTP credenciales no configuradas») y ningún envío. Anotar el resultado en el commit.

- [ ] **Step 3-5:** referencia, revisión, dos verdes, commit
  `Add mutating E2E for project and creation requests`.

---

### Task 8: Validación de información y confirmación AmbLeMa — **Sonnet**

**Files:** Create `e2e-playwright/tests/mutating/requests-validation-confirmation.spec.ts`

- [ ] **Step 1: Spec**:
  - `/pages/requests/requests-validate-information` (tabla de servidor, modal ngx-bootstrap):
    - aprobar la solicitud `coordinatorSendCurriculum` (coordinador «María Torres») →
      `PUT requestscontentapproval/<id>` `{"status":"2"}`; toast (2500 ms de retraso)
      `('Estatus actualizado', 'Se ha cambiado el estatus de la solicitud')`;
      `'validate-info-approve'`.
    - rechazar `sponsorAgreementSchool` con comentario `'Documento ilegible (QA)'` en el
      textarea «Comentario» → `{"status":"3","comments":"Documento ilegible (QA)"}`;
      `'validate-info-reject'`.
  - `/pages/requests/amblema-confirmation-request` (NbDialog):
    - aprobar la primera solicitud por nombre de proyecto/escuela «U.E. Los Samanes» →
      `PUT requestsprojectapproval/<id>`; toast `'Solicitud de confirmación'`;
      `'amblema-confirmation-approve'`.
    - rechazar la de «U.E. Simón Rodríguez» → toast
      `('Solicitud de confirmación', 'Se ha rechazado la solicitud')`; `'amblema-confirmation-reject'`.
  - La referencia incluye las peticiones de refresco solo si son escrituras (no lo son:
    `GetGeneralEnrolled` es GET).

- [ ] **Step 2-4:** referencia, revisión, dos verdes, commit
  `Add mutating E2E for information validation and AmbLeMa confirmation`.

---

### Task 9: Contenido: metas PECA e inicio web — **Sonnet**

**Files:**
- Create `e2e-playwright/tests/mutating/content.spec.ts`
- Create `e2e-playwright/tests/mutating/assets/slide.png` (PNG fijo de 64×64, generado
  una vez y versionado)

- [ ] **Step 1: Metas** (`/pages/content/peca-setting/goals`, ng2-smart-table con
  `i.nb-edit` / `i.nb-checkmark`): editar la fila «Cuarto grado» (sin secciones sembradas,
  así no reescribe las PECA), «Meta de Lectura» → `45`, guardar con el check. Toast
  `('Actualización', 'Metas configuradas')`; `POST pecasetting/goalsetting`; `[200]`;
  `'goals-save'`. La referencia debe mostrar `grade4.wordsPerMin` como `"45"` (cadena) y el
  resto como números: no normalizar ese tipo, es el contrato actual.

- [ ] **Step 2: Inicio web** (`/pages/content/web/home`). El seed no crea `WebContent` y el
  backend exige `slider` y `testimonials` no vacíos y los 4 textos:
  - rellenar `aboutUsText 'Sobre nosotros QA'`, `environmentText 'Ambiente QA'`,
    `readingText 'Lectura QA'`, `mathText 'Matemáticas QA'`, `aulaActivaText 'Aula Activa QA'`;
  - «Diapositiva»: `setInputFiles` con `assets/slide.png`, descripción `'Diapositiva QA'`, «Registrar»;
  - «Testimonio de los Fundadores»: misma imagen, `'Ana' 'Fundadora' 'Directora'`,
    descripción `'Testimonio QA'`, «Registrar»;
  - «GUARDAR CAMBIOS» → `POST webcontent?page=homePage`; toast
    `('Actualizacion', 'Contenido de la página de inicio guardado.')` (sin tilde); `[200]`;
    `'web-home-save'`. Las imágenes salen como `'<image>'`.
  - `afterAll`: `git -C ../../amblema---backend status --short` (ruta relativa a
    `e2e-playwright`, resolver con `path.resolve`); si hay ficheros nuevos en
    `resources/images/webcontent/`, borrarlos solo si no están versionados y dejar un
    comentario. Si el directorio no está ignorado, proponer en el commit del backend
    añadirlo a `.gitignore` (rama `actualizacion-stack`).

- [ ] **Step 3-5:** referencia, revisión, dos verdes, commit
  `Add mutating E2E for PECA goals and web home content`.

---

### Task 10: Documentación y verificación final — **Haiku**

**Files:**
- Modify: `e2e-playwright/README.md` (secciones «Proyectos», «Uso», «Contenido»)
- Modify: `e2e-playwright/tests/mutating/README.md`

- [ ] **Step 1: README** (en español, mismo estilo que el actual):
  - En «Proyectos», `mutating`: cada spec resiembra y vuelve a iniciar sesión (~21 s por
    fichero); oráculo = JSON de escrituras normalizadas; tabla de normalización (ids `<id:N>`,
    `password`/`createdAt`/`updatedAt`/`coordinate`, imágenes).
  - En «Uso»: `npm run verify:mutating:dist`, regenerar una referencia con
    `--update-snapshots -g "<test>"` y revisar el JSON antes de commitear.
  - En «Contenido»: una línea por spec de `tests/mutating/`.
  - Aviso: las aprobaciones de solicitudes y las altas de usuarios **intentan enviar correo**;
    solo con `docker-compose.e2e.yml`.
- [ ] **Step 2: `tests/mutating/README.md`**: tabla spec → flujos → referencias JSON.
- [ ] **Step 3: Verificación**
  Run: `cd e2e-playwright && npm run verify:mutating:dist && npm run verify:mutating:dist && npm run verify:dist`
  Expected: las dos ejecuciones de `mutating` en verde sin `--update-snapshots`, y
  `verify:dist` en verde con «amblema_qa unchanged». Pegar los tiempos en el README.
- [ ] **Step 4: Commit** `Document the mutating E2E suite`

---

## Revisión final de la rama — **Opus**

Revisión de todo `actualizacion-stack` desde `bebfa260`, con foco en la sección «Review
Focus», en que ninguna referencia JSON contenga ids reales, fechas o un 4xx no afirmado, y
en que `src/` no haya cambiado (`git diff bebfa260 -- src` vacío).
