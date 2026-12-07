# Flujos de la Fase 3 que escriben en amblema_qa (proyecto `mutating`, en serie)

Cada spec resiembra `amblema_qa` y vuelve a iniciar sesión en su `beforeAll`
(`session.ts`), así que no depende del orden de los ficheros. Antes de resembrar,
`reseedAndLogin` falla si la ejecución incluye otro proyecto (`run-guard.ts`) o si el
backend puede enviar correo (ver «Aviso: correo»). Dentro de un spec, las
pruebas se ejecutan en serie y cada una parte del estado que dejó la anterior (por ejemplo,
`edit` y `delete` actúan sobre el registro que crea `create`).

**Oráculo:** no hay capturas. Cada flujo registra las escrituras que el navegador envía al
backend (POST, PUT, PATCH, DELETE, salvo el login), las normaliza (`writes.ts`) y las
compara con un JSON de referencia. Además se comprueban el toast y el estado final de la
pantalla; en las ediciones cuyo valor no sale en la lista (profesión, alumnos, tipo de
empresa, meta de lectura), se recarga y se comprueba el valor guardado.

## Specs

| Spec | Flujos | Referencias JSON (`<spec>.spec.ts-snapshots/*-linux.json`) |
|---|---|---|
| `admin-users.spec.ts` | alta, edición y borrado de un administrador | `admin-create`, `admin-edit`, `admin-delete` |
| `coordinators-users.spec.ts` | alta, edición y borrado de un coordinador; borrado bloqueado por relaciones (419) | `coordinator-create`, `coordinator-edit`, `coordinator-delete`, `coordinator-delete-blocked` |
| `sponsors-users.spec.ts` | alta (con contacto), edición y borrado de un padrino | `sponsor-create`, `sponsor-edit`, `sponsor-delete` |
| `schools-users.spec.ts` | alta, alta con código repetido (201), edición y borrado de una escuela | `school-create`, `school-create-duplicate`, `school-edit`, `school-delete` |
| `projects.spec.ts` | alta, alta con escuela repetida (400), alta en fase PECA incompleta (400), edición y borrado | `project-create`, `project-create-duplicate`, `project-create-peca-incomplete`, `project-edit`, `project-delete` |
| `requests-project-creation.spec.ts` | solicitudes de proyecto y de creación de usuario: aprobar escuela, rechazar padrino, aprobar coordinador | `project-request-{approve-school,reject-sponsor,approve-coordinator}`, `creation-request-{approve-school,reject-sponsor,approve-coordinator}` |
| `requests-validation-confirmation.spec.ts` | validación de información (aprobar coordinador, rechazar padrino) y confirmación de AmbLeMa (aprobar, rechazar) | `validate-info-{approve,reject}`, `amblema-confirmation-{approve,reject}` |
| `content.spec.ts` | meta de lectura de cuarto grado (PECA); guardado de la home web (textos, diapositiva con imagen y testimonio); alta de una entrada de blog con texto formateado en Quill (negrita, cursiva, subrayado, doble espacio, línea vacía, cita); texto formateado (negrita, enlace, cita) y contador de `app-textarea-editor` en un paso (`form-simple-step`, límite 1183) | `goals-save`, `web-home-save`, `blog-create-formatted`, `web-content-formatted` |
| `peca-activities.spec.ts` | fecha de las olimpíadas matemáticas del lapso 1 (cuerpo `multipart/form-data`) | `math-olympics-date` |
| `learning.spec.ts` | duración (máscara `00:00` de `ngx-mask`) del módulo de aprendizaje de prioridad 1, pasando por el stepper con un vídeo; fija los dos PUT que envía hoy el frontal (bug conocido de `onSaveAll`) | `learning-module-duration` |

Soporte: `session.ts` (comprobaciones previas, resiembra e inicio de sesión),
`run-guard.ts` (reporter que detecta si el proyecto comparte la ejecución con otros),
`writes.ts` (registro y normalización), `ui.ts` (toasts, ng-select, errores de consola),
`../table.ts` (selectores de `angular2-smart-table`), `writes.spec.ts` (autoprueba del normalizador, sin
tocar la BD) y `assets/slide.png` (imagen que sube la home web).

## Normalización de las escrituras

| Dato | Se guarda como |
|---|---|
| Ruta | relativa a la API, con su query string |
| Ids de 24 hex (en la ruta o el cuerpo) | `<id:N>`, numerados por primera aparición |
| `password`, `createdAt`, `updatedAt`, `coordinate` | `<masked>` |
| Cuerpo `multipart/form-data` | objeto con sus campos en orden de envío; los ficheros, `<file>` |
| Imágenes en data URI | `<image>` |
| URLs de imágenes subidas (`/resources/images/`) | `<image-url>` |

## Hechos de comportamiento que fijan las pruebas

- **El código de plantel no es único** (a propósito): «create duplicate code» afirma 201.
- **La home web responde 201** al guardar: el seed no tiene `WebContent` y el primer guardado
  lo crea. El guardado escribe las imágenes en el árbol del backend
  (`resources/images/webcontent`); `content.spec.ts` borra al final solo las no versionadas
  que creó.
- **HTML del editor (Quill 1.3.7):** `blog-create-formatted` y `web-content-formatted` fijan el
  HTML tal como lo guarda hoy el editor (espacios dobles literales, `<p><br></p>` para la línea
  vacía, `<blockquote>`, enlaces con `rel`/`target`). Se escribieron con Angular 17 y Quill 1 y
  sirven para detectar cualquier cambio de marcado al subir de versión de Quill. El enlace se
  prueba solo en el paso (la barra del blog no tiene botón de enlace). El paso elegido es el
  primero con editor y sin vídeo, porque con vídeo el formulario envía un nombre `Math.random()`.
  Desde Angular 18 (Quill 2, fase 5) siguen pasando sin regenerarse gracias al `valueGetter`
  común `quillHtmlValueGetter` (`src/app/_helpers/quill-value.helper.ts`), que convierte el HTML
  semántico de Quill 2 al de Quill 1.
- **Correos y contraseñas:** los usuarios que se crean por formulario usan `@example.test`
  (el `EMAIL_PATTERN` del frontend limita el TLD a 6 letras, así que `.invalid` no pasa);
  los del seed usan `@example.invalid`. Las contraseñas tienen exactamente 8 caracteres.

## Bugs conocidos del frontend

Las pruebas los esquivan (comprueban el estado persistido tras recargar) y los dejan
documentados, sin fijarlos como comportamiento correcto. Los flujos que vigilan la consola
(aprobar coordinador en las dos pantallas de solicitudes y la confirmación de AmbLeMa)
fallan ante cualquier error de consola que no sea el bug conocido de su caso:

- **Solicitud de proyecto, aprobar coordinador:** el store sustituye la fila por
  `response.record`, que no trae `name` ni `type`; la fila queda «Aceptada» con el
  solicitante vacío hasta recargar.
- **Solicitud de creación, rechazar:** no hay toast, y el refresco de la lista se despacha
  antes de que responda el PUT, así que la fila sigue «Pendiente» hasta recargar.
- **Solicitud de creación, aprobar coordinador:** el componente despacha
  `SetCoordinatorUser(resq.body)` con `undefined` y NGXS registra
  «TypeError: Cannot read properties of undefined (reading 'cardType')». La prueba anota
  como `known-console-error` solo los errores que contienen `reading 'cardType'`; cualquier
  otro la hace fallar.
- **Alta de padrino:** en el formulario recién abierto, el RIF conserva un `maxlength` de 8
  hasta el primer envío, así que con un RIF válido de 9 dígitos el primer «Guardar» no
  envía nada. La prueba solo pulsa otra vez si no se ha registrado ninguna escritura en
  1,5 s (y lo anota como `known-bug`): cuando la actualización lo corrija, el segundo clic
  desaparece solo.

## Aviso: correo

Las aprobaciones de solicitudes y las altas de usuarios **intentan enviar correo**. Ejecuta
la suite solo con el backend levantado con `docker-compose.e2e.yml` (sin credenciales Gmail
ni SMTP). `tools/verify-mutating.sh` y `reseedAndLogin` hacen esta comprobación solos y
abortan, sin resembrar, si la respuesta no es la esperada:

```bash
curl -s -X POST localhost:10505/test-email -H 'Content-Type: application/json' \
  -d '{"to":"nobody@example.invalid"}'   # debe responder "SMTP credenciales no configuradas"
```

Nunca llames a los endpoints `/cron/*`.
