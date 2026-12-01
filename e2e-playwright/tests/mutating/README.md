# Flujos de la Fase 3 que escriben en amblema_qa (proyecto `mutating`, en serie)

Cada spec resiembra `amblema_qa` y vuelve a iniciar sesión en su `beforeAll`
(`session.ts`), así que no depende del orden de los ficheros. Dentro de un spec, las
pruebas se ejecutan en serie y cada una parte del estado que dejó la anterior (por ejemplo,
`edit` y `delete` actúan sobre el registro que crea `create`).

**Oráculo:** no hay capturas. Cada flujo registra las escrituras que el navegador envía al
backend (POST, PUT, PATCH, DELETE, salvo el login), las normaliza (`writes.ts`) y las
compara con un JSON de referencia. Además se comprueban el toast y el estado final de la
pantalla.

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
| `content.spec.ts` | meta de lectura de cuarto grado (PECA); guardado de la home web (textos, diapositiva con imagen y testimonio) | `goals-save`, `web-home-save` |

Soporte: `session.ts` (resiembra e inicio de sesión), `writes.ts` (registro y
normalización), `ui.ts` (toasts), `writes.spec.ts` (autoprueba del normalizador, sin
tocar la BD) y `assets/slide.png` (imagen que sube la home web).

## Normalización de las escrituras

| Dato | Se guarda como |
|---|---|
| Ruta | relativa a la API, con su query string |
| Ids de 24 hex (en la ruta o el cuerpo) | `<id:N>`, numerados por primera aparición |
| `password`, `createdAt`, `updatedAt`, `coordinate` | `<masked>` |
| Imágenes en data URI | `<image>` |
| URLs de imágenes subidas (`/resources/images/`) | `<image-url>` |

## Hechos de comportamiento que fijan las pruebas

- **El código de plantel no es único** (a propósito): «create duplicate code» afirma 201.
- **La home web responde 201** al guardar: el seed no tiene `WebContent` y el primer guardado
  lo crea. El guardado escribe las imágenes en el árbol del backend
  (`resources/images/webcontent`); `content.spec.ts` borra al final solo las no versionadas
  que creó.
- **Correos y contraseñas:** los usuarios que se crean por formulario usan `@example.test`
  (el `EMAIL_PATTERN` del frontend limita el TLD a 6 letras, así que `.invalid` no pasa);
  los del seed usan `@example.invalid`. Las contraseñas tienen exactamente 8 caracteres.

## Bugs conocidos del frontend

Las pruebas los esquivan (comprueban el estado persistido tras recargar) y los dejan
documentados, sin fijarlos como comportamiento correcto:

- **Solicitud de proyecto, aprobar coordinador:** el store sustituye la fila por
  `response.record`, que no trae `name` ni `type`; la fila queda «Aceptada» con el
  solicitante vacío hasta recargar.
- **Solicitud de creación, rechazar:** no hay toast, y el refresco de la lista se despacha
  antes de que responda el PUT, así que la fila sigue «Pendiente» hasta recargar.
- **Solicitud de creación, aprobar coordinador:** el componente despacha
  `SetCoordinatorUser(resq.body)` con `undefined` y NGXS registra
  «TypeError: Cannot read properties of undefined (reading 'cardType')». La prueba lo anota
  como `known-console-error` en lugar de fallar.

## Aviso: correo

Las aprobaciones de solicitudes y las altas de usuarios **intentan enviar correo**. Ejecuta
la suite solo con el backend levantado con `docker-compose.e2e.yml` (sin credenciales Gmail
ni SMTP). Comprobación previa:

```bash
curl -s -X POST localhost:10505/test-email -H 'Content-Type: application/json' \
  -d '{"to":"nobody@example.invalid"}'   # debe responder "SMTP credenciales no configuradas"
```

Nunca llames a los endpoints `/cron/*`.
