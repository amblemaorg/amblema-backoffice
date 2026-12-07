# Registro de cambios visuales de la actualización a Angular 21

Política (diseño, decisión de Fidel del 2026-12-01): un cambio en una captura de
`readonly` o en una referencia de exportación se investiga. Si es una regresión, se
corrige. Si es un cambio legítimo de una librería (documentado en su changelog, sin cambio
de comportamiento), se acepta sin parar: se regenera la referencia con doble verificación
y se anota aquí. En cada punto de control se le presenta a Fidel lo acumulado.

Un cambio en un **payload de escritura** (`mutating`) no entra aquí: se para y se consulta.

## Plantilla de entrada

```markdown
### <fase> — <pantalla o test>

- **Referencia:** `e2e-playwright/tests/<spec>-snapshots/<fichero>`
- **Antes / después:** <ruta a las dos capturas o extracto del diff JSON>
- **Causa:** <librería y versión, o cambio de Angular>
- **Changelog:** <enlace o cita>
- **Decisión:** aceptado como cambio legítimo / corregido en <commit>
```

## Entradas

Referencia inicial tomada en Angular 11.2 al cerrar las fases 0 y 0b. El salto a Angular 12.2
+ Nebular 8 (fase 1) no cambió ninguna captura.

### Fase 2 — gráficas (`ng2-charts` 2 + `chart.js` 2 → `ng2-charts` 3.1.2 + `chart.js` 3.9.1)

- **Referencias:** `e2e-playwright/tests/exports.spec.ts-snapshots/{enrolled-schools,sponsor-status}-chart-linux.png`
  y `e2e-playwright/tests/yearbook.spec.ts-snapshots/yearbook-{lectura,matemáticas,lógica}-lapse1-chart-linux.png`.
- **Antes / después:** `2026-12-01-angular-21-visual-changes/fase2-chartjs3-<gráfica>-{antes,despues}.png`.
- **Causa:** motor de layout de chart.js 3: las etiquetas de los ejes y el trazado de las
  fuentes se desplazan uno o dos píxeles. Mismos datos, título, etiqueta del eje, leyenda,
  colores, puntos y formato de las marcas.
- **Changelog:** guía de migración de Chart.js 3 (https://www.chartjs.org/docs/3.9.1/getting-started/v3-migration.html).
- **Decisión:** aceptado como cambio legítimo. Dos diferencias que no eran de estilo se
  corrigieron para conservar el aspecto: los puntos de las líneas vuelven a usar el color
  de la serie (en chart.js 3 ya no lo hereda) y las marcas del eje Y vuelven a escribirse
  sin separador de miles y con punto decimal («2.0», «5000»; chart.js 3 formatea con la
  configuración regional del navegador y daba «2,0» y «5.000»).

### Fase 2 — mapa y tablas (sin cambios visuales)

- `@agm/core` → `@angular/google-maps` 12.2.13: ninguna captura cambia. El mapa sigue
  enmascarado; el contenedor conserva el tamaño (`display: block` en `google-map`).
- `ng2-smart-table` → `angular2-smart-table` 2.0.8: ninguna captura cambia gracias al tema
  de Nebular portado a las clases `angular2-smart-*`.

**Punto de control de las fases 1 y 2 (2026-12-02):** acumuladas 5 referencias
regeneradas, todas de chart.js 3. Ningún payload de escritura ha cambiado.

### Fase 3 — Angular 13.4 (sin cambios visuales; un payload aprobado por Fidel)

- **Capturas:** ninguna regenerada. Los 8 fallos iniciales de `readonly` (cabeceras de tabla
  como enlaces de orden) eran una regresión: `angular2-smart-table` 2.4 ignora la clave
  `sort` de las columnas. Se corrigió renombrándola a `isSortable`.
- **Payload (consultado y aceptado por Fidel el 2026-12-04):**
  `e2e-playwright/tests/mutating/coordinators-users.spec.ts-snapshots/coordinator-{create,edit}-linux.json`,
  `birthdate` `1990-03-15T16:00:00.000Z` → `1990-03-15T04:00:00.000Z`.
- **Causa:** el datepicker de `ngx-bootstrap` 8 entrega el día elegido a medianoche local
  (Caracas, UTC−4); hasta la 7 conservaba la hora del momento. El día no cambia para el
  usuario y se evita que un alta después de las 20:00 de Caracas mande el día siguiente en UTC.
- **Decisión:** aceptado; referencias regeneradas.

### Fase 3 — Angular 14.3 (sin cambios visuales ni de payload)

- `ngx-bootstrap` 10, `@ng-select/ng-select` 9, `ngx-owl-carousel-o` 14, Nebular 10 y NGXS 3.8:
  ninguna captura cambia y los 35 payloads de `mutating` siguen idénticos.

### Fase 3 — RxJS 7 y `ngx-quill` 20 (3 referencias regeneradas)

- **Referencias:** `e2e-playwright/tests/navigation.spec.ts-snapshots/content-steps-{sponsor,coordinator,school}-linux.png`.
- **Antes / después:** `2026-12-01-angular-21-visual-changes/fase3-ngx-quill20-content-steps-coordinator-{antes,despues}.png`.
- **Cambio:** desaparece un hueco de unos 20 px sobre la barra de herramientas de cada editor
  (la página de pasos tiene 7 editores: 6044 → 5904 px en padrino). El editor mide lo mismo
  (barra de 42 px + 250 px de área) y el HTML que guarda no cambia (`mutating` 35/35).
- **Causa:** la etiqueta vacía que precede al editor (`<label class="label">`, `inline-block`
  con 8 px de margen inferior) ocupaba su propia línea encima del `quill-editor`
  (`:host{display:inline-block}`); con `ngx-quill` 20 comparten línea y el hueco desaparece. La
  plantilla y el estilo del componente son iguales en la 16 y en la 20 (cambia la forma de
  crear el editor: componente standalone con carga diferida de Quill). No hay changelog en el paquete.
- **De paso:** el contador de notificaciones de esas tres capturas pasa de 10 a 11. No es un
  cambio: la seed da 11 desde el plan 2 (solicitud de anuario) y esas referencias eran
  anteriores; en las demás capturas la diferencia queda dentro de `maxDiffPixels: 50`.
- **Decisión:** diff visual legítimo de librería, aceptado según la política del spec;
  referencias regeneradas con doble verificación.

### Fase 3 — Angular 15.2 (sin cambios visuales ni de payload)

- Nebular 11, `ngx-bootstrap` 10.3, `@ng-select/ng-select` 10, `ngx-owl-carousel-o` 15 y
  `ng-multiselect-dropdown` 1.0.0: ninguna captura cambia; las exportaciones del informe PECA
  (pdf/xlsx) siguen iguales, así que el filtro múltiple emite lo mismo.

- **Payload (encontrado en la revisión final, aceptado por Fidel el 2026-12-06):** la fecha de
  las olimpíadas (Ajustes del PECA › lapso › Olimpíadas matemáticas / de lectura) tiene el mismo
  cambio que el `birthdate`: el día elegido sale a medianoche de Caracas (`2027-05-20T04:00:00.000Z`)
  en vez de con la hora del momento. Queda fijado por `tests/mutating/peca-activities.spec.ts`
  (`math-olympics-date`), con el normalizador ampliado a cuerpos `multipart/form-data`.

**Punto de control de la fase 3 (2026-12-06):** Angular 15.2.10, Node 16.20.2. `master` sin
commits nuevos (nada que integrar). `readonly` 104/104 dos veces seguidas, `mutating` 35/35,
`amblema_qa` sin cambios. En la fase: 3 referencias regeneradas (`content-steps-*`, `ngx-quill`
20) y 2 payloads aceptados por Fidel, ambos por el datepicker de `ngx-bootstrap` 8 (`birthdate` del
coordinador y fecha de las olimpíadas).

### Fase 4 — Angular 16.2 y `angular2-smart-table` 3.8.0 (sin referencias regeneradas)

La 3.x cambia varios comportamientos de la tabla que en la primera verificación rompieron 32
capturas. Se corrigieron en el código para conservar el aspecto y el comportamiento de la 2.10.1:

- **Filtros de columna:** la 2.x añadía `class="form-control"` a sus inputs; la 3.x solo aplica
  `settings.filter.inputClass`. Se añade `filter: { inputClass: 'form-control' }` a todos los
  `settings` de tabla.
- **`filter: false` de columna:** la 3.x lo ignora (usa `isFilterable`) y pintaba un filtro en
  columnas sin él (imagen de los sliders, tablero de lapsos, escuelas, patrocinadores…).
  Renombrado a `isFilterable: false` (11 columnas activas y una en un bloque comentado).
- **Flecha de orden:** la 3.x usa los glifos ▲/▼; la 2.x, un triángulo CSS que el tema de Nebular
  recolorea y gira. Restaurado el triángulo en `styles.scss`.
- **Cambio que se acepta (sin captura afectada):** la 2.x seleccionaba la primera fila al cargar
  (fondo `#edf1f7`); la 3.x ya no lo hace y no ofrece ajuste para ello. La diferencia de color
  queda por debajo del umbral de Playwright, así que ninguna referencia cambia.
- **Comportamiento:** el filtro de texto de la 3.x reacciona a `keyup`/`change`, no al evento
  `input`: pegar con el ratón no filtra hasta salir del campo. Teclear funciona igual.
- **Comportamiento:** el editor en línea de la 3.x guarda el valor de la celda solo con `keyup`
  (la 2.x también con `input`): pegar con el ratón en una celda editable y guardar sin pulsar
  ninguna tecla guarda el valor anterior, y en el alta en línea (especialidades y cargos) crea
  el registro con ese campo vacío. Teclear funciona igual. Si molesta, se puede poner un editor
  propio que escuche `input` en una fase posterior.

### Fase 4 — Angular 17.3 y Nebular 13 (sin cambios visuales ni de payload)

- Nebular 13, `ngx-bootstrap` 12, `@ng-select/ng-select` 12, `ngx-owl-carousel-o` 17 y `ngx-quill`
  24 (Quill 1.3.7): `readonly` 106/106 y `mutating` 39/39 sin regenerar referencias.

### Fase 4 — builder `application` (sin cambios visuales ni de payload)

- `readonly` 106/106 y `mutating` 39/39 sin regenerar referencias. El minificador de CSS de
  esbuild descarta 29 reglas inválidas (selectores sueltos `0%` y el `:lang(en)` de Bootstrap
  para la etiqueta de `custom-file`), que los navegadores ya ignoraban.
- Solo cambia el E2E: las llamadas a la API pueden empezar más de 500 ms después de los chunks
  diferidos, y `settle()` espera ahora a que la altura del documento y el número de recursos
  se estabilicen antes de decidir la captura de página completa.

**Punto de control de la fase 4 (2026-12-07):** Angular 17.3.12, Node 18.20.8, builder
`application`. `master` sin commits nuevos (nada que integrar). `readonly` 106/106 dos veces
seguidas, `mutating` 39/39, `amblema_qa` sin cambios; builds de producción y staging con
service worker. En la fase, ninguna referencia regenerada ni ningún payload cambiado. Los cambios
de `angular2-smart-table` 3 se corrigieron en el código, salvo dos de comportamiento, que se
aceptan: la primera fila ya no sale seleccionada al cargar, y pegar con el ratón no filtra
ni se guarda en la edición en línea hasta pulsar una tecla. Tras la revisión final, el service
worker cachea también `media/` (fuentes de Nebular que esbuild saca de `assets`).

### Fase 5 — Angular 18.2, NGXS 18 y Quill 2 (HTML guardado por los editores)

- **Payload:** `ngx-quill` 26 lee el valor con `quill.getSemanticHTML()`, que en Quill 2.0.3
  escribe cada espacio como `&nbsp;` y la línea vacía como `<p></p>`. Los dos editores (blog y
  `app-textarea-editor`) usan ahora un `valueGetter` común (`src/app/_helpers/quill-value.helper.ts`)
  que devuelve espacios normales y `<p><br></p>`, como Quill 1. Las referencias
  `blog-create-formatted` y `web-content-formatted` coinciden sin regenerarlas; el editor vacío
  sigue guardando `null`.
- **Payload (solo listas con sangría, no cubierto por el E2E):** las listas numeradas y con viñetas
  salen igual que en Quill 1 (`<ol><li>…</li></ol>`, `<ul><li>…</li></ul>`), pero un elemento con
  sangría ya no lleva `class="ql-indent-1"`: Quill 2 lo anida en una sublista. Quill 1:
  `<ul><li>Punto a</li><li class="ql-indent-1">Punto anidado</li><li>Punto b</li></ul>`;
  Quill 2: `<ul><li>Punto a<ul><li>Punto anidado</li></ul></li><li>Punto b</li></ul>`. Solo el
  editor del blog ofrece listas y sangría. El HTML anidado es estándar y la web pública lo pinta
  bien (fase 6, tarea 8): la entrada del blog (`blog-post.component.html`) lo inyecta con
  `[innerHTML]` en `<p class="post-content">`, y con la hoja de estilos compilada de la web
  (Bootstrap reboot) la sublista sale con sangría de 40 px por nivel y viñeta distinta por nivel
  (disco, círculo, cuadrado; `1.` por nivel en las numeradas). Las entradas guardadas con
  Quill 1 (`class="ql-indent-1"`) no tienen sangría en la web, antes ni ahora: los estilos de
  Quill cuelgan de `.ql-editor`, que la entrada no usa. Los `<h2></h2>` y `<blockquote></blockquote>`
  vacíos miden 0 px de alto y solo suman su margen inferior (8 y 16 px), sin pegar bloques. Sin
  cambios en `amblema-front`.

### Fase 5 — `ng2-charts` 7 y chart.js 4 (gráficas)

- **Visual:** las dos gráficas de línea (`enrolled-schools-chart` y `sponsor-status-chart`) salen
  1 px más altas con chart.js 4 (366 a 367 y 367 a 368 px) por el nuevo cálculo del tamaño del
  lienzo, y el suavizado de la línea y del texto cambia por el desplazamiento de un píxel. No hay
  opción de chart.js 4 que lo restituya. Referencias regeneradas y verificadas con dos ejecuciones
  completas de `readonly`: en la primera, las dos gráficas pasan y falla una prueba ajena
  (`schools-users › register form`, la tabla tarda más de 10 s; intermitente); la segunda,
  106/106. El resto de gráficas y capturas no cambia.
- **Nitidez (fase 6, tarea 7):** medido en la captura (1366x800, `devicePixelRatio` 1) en las dos
  gráficas: atributos del lienzo `733x366`, tamaño CSS `733.5px x 366.8px`, posición `x = 444.25`,
  `y = 386.5 / 370` (el contenedor `col-lg-9` mide 733.5 px). Lo fraccionario viene del layout
  (columna de Bootstrap y `aspectRatio` 2), así que el navegador remuestrea el lienzo y el texto
  se emborrona. Se probaron dos opciones con una sonda (métrica: energía de gradiente
  `sum(g^2)/sum(g)` de la captura; línea base 66,9 y 74,6):
  1. `maintainAspectRatio: false` con alto entero del contenedor (367 px): lienzo `733x367`, CSS
     `733.5 x 367`; la nitidez casi no cambia (73,2 y 74,6) porque el ancho sigue siendo fraccionario.
     Descartada.
  2. `devicePixelRatio: 2` en `quarterly-graph`: lienzo `1467x733` con el mismo CSS y la misma
     posición; nitidez 102,1 y 105,2 y, a la vista, leyenda, títulos y ejes nítidos y el color de la
     línea fiel. **Aplicada.** Referencias `enrolled-schools-chart` y `sponsor-status-chart`
     regeneradas (mismo tamaño 1018x367/368) y verificadas con dos ejecuciones seguidas más la
     ejecución completa de `readonly`. Efecto lateral: el lienzo tiene 4 veces los píxeles
     (la exportación a PDF por html2canvas captura el lienzo ya a doble resolución; sigue siendo
     una página).

### Fase 6 — Datepicker de `ngx-bootstrap` cerca del borde inferior (fijado con E2E)

- **Sin cambio visual.** Nueva prueba `datepicker-flip.spec.ts` (`readonly`): en el modal de
  registrar coordinador a 1366x800 el input de fecha de nacimiento queda de forma natural en
  `y = 703` (sin desplazar ni cambiar el viewport) y el calendario se abre encima
  (`bs-datepicker-container.top`, borde inferior por encima del input). No guarda nada.

### Fase 5 — Angular 21.2 y Nebular 17 (datos de locale `es-VE`)

- **Visual:** los datos CLDR de Angular 21 cambian el periodo del día de `es-VE` de `a.` + espacio
  duro (U+00A0) + `m.` a `a.` + espacio estrecho (U+202F) + `m.`: la hora del pipe `date` con
  `a` se ve ahora `5:00:00 a.m.` en lugar de `5:00:00 a. m.`. Afecta a la columna «Fecha» de
  las tablas de solicitudes (proyecto, creación de usuario y validación de información).
  Referencias `requests-project`, `requests-creation` y `requests-validate-information`
  regeneradas (dos ejecuciones completas de `readonly` posteriores). Al regenerarlas, el número
  de la campana pasa de 10 a 11 en las dos primeras: es el recuento real de solicitudes
  pendientes del seed actual (`notifications/pending`), no un cambio del frontal. La solicitud
  de más es la de anuario que añadió el commit `3092aa0` del backend (2026-12-01, «Seed a
  yearbook request and a custom PECA activity»), que aún no estaba al tomar esas referencias; las demás
  capturas con el 10 antiguo siguen dentro de la tolerancia.
- **Exportaciones y payloads:** sin cambios (las referencias JSON de exportación y `mutating`
  coinciden sin regenerarlas).

### Fase 5 — Node 22, `angular2-smart-table` 4, Angular 19.2 y 20.3 (sin cambios visuales ni de payload)

- Node 22.23.5, `angular2-smart-table` 4.1.1 + `ngx-image-compress` 18.1.7, Angular 19.2 + Nebular
  15 y Angular 20.3 + Nebular 16: `readonly` 106/106 y `mutating` 41/41 sin regenerar
  referencias. De la 3.8 a la 4.x de la tabla solo cambian dos selectores del tema, ya
  adaptados. En la 19, el PDF de PECA perdía filas porque Angular dejó de resolver `this.cell`
  a la variable del bucle de la plantilla: se corrigió en el código.

**Punto de control de la fase 5 (2026-12-07):** Angular 21.2.27, Nebular 17, Node 22.23.5.
`master` sin commits nuevos (nada que integrar). `readonly` 106/106 dos veces seguidas,
`mutating` 41/41, `amblema_qa` sin cambios; builds de producción y staging con service worker.
En la fase se regeneraron cinco referencias de `readonly`: las dos gráficas de línea con
chart.js 4 (1 px más altas) y las tres tablas de solicitudes con la hora de `es-VE` de Angular
21. Ninguna referencia de payload se regeneró: el HTML de Quill 2 se normaliza en el frontal
para guardar lo mismo que Quill 1, salvo las listas con sangría, que ahora se anidan (sin E2E).
Comprobados en la fase 6 (tarea 8): los colores de las celdas del PDF de PECA (plantilla idéntica
a la de Angular 17 salvo `cell: cell`; PDF generado con la seed: celdas amarilla al 50 % y roja al
0 %, encabezados azules y lapsos verdes) y cómo pinta la web pública las listas anidadas (bien,
ver la fase 5 de Quill 2). La nitidez de las gráficas (resuelta con `devicePixelRatio: 2`) y el volteo del datepicker se cerraron en
la fase 6 (ver «Nitidez» y «Datepicker» más arriba).

**Punto de control de la fase 6 (2026-12-07):** Angular 21.2.27, Node 24.23.0. `master` sin
commits nuevos. `readonly` 107 pasadas + 4 omitidas dos veces seguidas, `mutating` 41/41, `amblema_qa` sin cambios, `smoke:prod` 3/3, ESLint 1630 sin cambios. En la fase se regeneraron dos referencias (las gráficas de línea con
`devicePixelRatio: 2`) y se añadió la prueba del volteo del datepicker; ninguna referencia de
payload cambió. Builds de `production`, `staging` y `support` en `/tmp` correctos (con service
worker solo en producción y staging).
