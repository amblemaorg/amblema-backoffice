# Diseño: actualización del backoffice de Angular 11 a Angular 21

## Intención

El backoffice (`amblema-backoffice`) sigue en Angular 11.2, TypeScript 4.0 y Node 14, y
arrastra librerías abandonadas que compilan con View Engine (`ngcc`). El objetivo es
dejarlo en un stack actual y mantenido (Angular 21, TypeScript y Node soportados, librerías
vivas) para poder mantener el producto con normalidad a partir de ahora.

No es una reescritura: todos los flujos tienen que funcionar exactamente igual que hoy y no
se cambia el contrato con el backend.

## Objetivos

- Angular 21 (CLI, core, CDK) con TypeScript y RxJS en las versiones que exige.
- Librerías de terceros en versiones mantenidas y compatibles con Angular 21. Las que no
  tienen versión compatible se sustituyen por una alternativa mantenida.
- Toolchain moderno: sin `ngcc` ni `postinstall` asociado, builder `application`
  (esbuild), ESLint en lugar de TSLint y sin Protractor.
- Imágenes Docker y scripts de build y despliegue acordes a las versiones nuevas: Node
  soportado por Angular 21 en desarrollo y build, y la ruta de salida nueva del build en
  la imagen de nginx.
- Las suites E2E `readonly` y `mutating` en verde en Angular 21, con los mismos oráculos.

## No objetivos

- Modernizar el estilo del código (componentes standalone, signals, control flow nuevo,
  `inject()`), salvo lo que una migración automática de `ng update` aplique sin cambiar el
  comportamiento.
- Corregir los bugs de frontal ya conocidos (fila de aprobación de contacto de
  coordinador, fila de rechazo obsoleta, `cardType` en NGXS, primer clic del formulario de
  padrino). Se mantienen tal cual y se documentan; arreglarlos es otro trabajo.
- Cambiar el backend. Si un salto de Angular obliga a tocar algo del backend, se para y se
  consulta.
- Desplegar las versiones intermedias.

## Anti-objetivos (fracaso aunque compile)

- Que cambie un payload de escritura (oráculo `mutating`) sin que sea una decisión
  revisada.
- Que cambie el aspecto de una pantalla más allá de la tolerancia de la suite `readonly`
  (`maxDiffPixels: 50`) sin revisión explícita. La tolerancia no se relaja.
- Que un build de E2E apunte a la API de producción o que se envíe un correo real (las
  reglas del entorno E2E siguen vigentes).
- Quedarse con una librería abandonada parcheada para que compile en Angular 21.

## Restricciones

- Rama única: `actualizacion-stack` en `amblema-backoffice`; si hiciera falta algo en el
  backend, también en `actualizacion-stack` de `amblema---backend`.
- Solo se despliega la versión final (Angular 21). Las versiones intermedias tienen que
  compilar y pasar las comprobaciones de su punto de control, nada más.
- `ng update` solo sube una versión mayor cada vez.
- Las librerías que dependen de View Engine dejan de funcionar cuando desaparece `ngcc`
  (Angular 16); hay que sustituirlas antes.
- Cada versión de Angular exige un rango de Node: el contenedor de desarrollo y el de build
  de E2E (`e2e-playwright/tools/build-dist.sh`, hoy `node:14.15.3`) suben de Node a la vez
  que Angular.
- El entorno E2E es el de la memoria del proyecto: `amblema_qa`, override de correo en el
  backend, build AOT de la configuración por defecto (nunca la de producción).

## Enfoques considerados

1. **Actualización en el propio proyecto, versión a versión (elegido).** `ng update` en
   cada salto mayor, un commit (o grupo de commits) por versión, librerías abandonadas
   sustituidas al principio y E2E completo en puntos de control. Siempre hay una versión
   funcionando y, si un flujo se rompe, se sabe en qué salto. Coste: unos 10 saltos, y las
   librerías grandes (Nebular, NGXS, ngx-bootstrap) arrastran cambios en varias fases.
2. **Proyecto nuevo en Angular 21 y portar `src/`.** Configuración limpia desde el primer
   día, pero el E2E no puede correr hasta que compilen los 507 ficheros: semanas sin nada
   verificable y sin forma de saber qué cambio rompió un flujo. Descartado.
3. **Como el 1, con E2E completo en cada versión.** Lo más seguro, pero son unos 20 minutos
   por pasada (`verify:dist` + `verify:mutating:dist`) multiplicados por versión e
   iteración. No compensa frente a los puntos de control. Descartado.

Fidel eligió el enfoque 1 el 2026-12-01.

## Diseño

### Fases

| Fase | Salto | Contenido principal | Punto de control |
|------|-------|---------------------|------------------|
| 0 | — | Inventario: uso real de cada librería en `src/`, quitar dependencias muertas (`i`, `npm`, `uninstall`, `express`/SSR si no se usa, `@types/jquery` si no hay jQuery real…). | Compila; `readonly` en verde |
| 0b | 11 | Ampliar el E2E en Angular 11 (ver «Ampliación del E2E») y tomar sus referencias. | Referencias nuevas verificadas dos veces |
| 1 | 11 → 12 | `ng update` de Angular, CDK y Nebular (8). Node 14 sigue valiendo. | Compila; `readonly` |
| 2 | 12 (librerías) | Sustituir las librerías View Engine abandonadas (ver tabla). | **E2E completo** |
| 3 | 12 → 13 → 14 → 15 | Saltos de Angular con sus librerías. Node 16 y luego 18. TSLint → ESLint en este tramo. | **E2E completo en 15** |
| 4 | 15 → 16 → 17 | Desaparece `ngcc`; builder `application` (esbuild) en la 17. | **E2E completo en 17** |
| 5 | 17 → … → 21 | Saltos restantes. Node 20 o 22 LTS. | Compila; `readonly` por salto |
| 6 | 21 (cierre) | Docker, scripts de build y despliegue, limpieza de config, README. | **E2E completo, dos veces seguidas** |
| 6b | 21 (lint) | Corregir los errores de ESLint (113 al cerrar la fase 3; configuración recomendada de `@angular-eslint`) sin cambiar el comportamiento. Aprobada por Fidel el 2026-12-06. Durante los saltos (fases 3 a 5) no se corrigen. | **E2E completo, dos veces seguidas** |

En los saltos sin punto de control completo, como mínimo: `ng build` sin errores y
`readonly` contra `ng serve`.

### Librerías

Sustituciones (fase 2), propuestas para validarlas con context7 antes de tocar:

| Actual | Uso | Propuesta |
|--------|-----|-----------|
| `ng2-smart-table` 1.7 | 33 ficheros | `angular2-smart-table` (fork mantenido, API casi idéntica) |
| `@agm/core` | 5 ficheros | `@angular/google-maps` |
| `ng2-completer` | pocos | `@ng-select/ng-select` (ya está en el proyecto) |
| `ng-multiselect-dropdown` 0.3 | pocos | `@ng-select/ng-select` en modo múltiple, o la versión mantenida si existe |
| `ng2-search-filter` | pocos | pipe propio de filtrado (trivial) |
| `ng2-charts` 2 + `chart.js` 2 | 5 + 3 ficheros | `ng2-charts` actual + `chart.js` 4 (cambia la API de opciones) |

Se actualizan sin cambiar de librería, cada una en el salto de Angular que le corresponde:
`@nebular/*` (7 → 17), `@ngxs/*` (3 → actual), `ngx-bootstrap`, `@ng-select/ng-select`,
`ngx-mask`, `ngx-quill` + `quill`, `ngx-owl-carousel-o`, `ngx-image-compress`, `rxjs`
(6 → 7), `zone.js`, `typescript`.

Nebular 17 es la última versión y es la que fija el techo en Angular 21 (comprobado al
planificar el proyecto). Si otra librería de esta lista (p. ej. `ngx-owl-carousel-o`) no
tiene versión compatible con el salto que toca, se sustituye por una alternativa mantenida
en ese salto, igual que las de la fase 2; nunca se fuerzan peer dependencies (decisión del
builder). `ngx-quill` al día exige Quill 2, que cambia el HTML que se guarda en blog y
contenidos: es un diff de payload previsto y pasa por la revisión de diffs.

Librerías sin dependencia de Angular (`pdfmake`, `jspdf`, `xlsx`, `html2canvas`,
`date-fns`, `katex`, `crypto-js`…): se actualizan solo si bloquean el build o tienen
vulnerabilidades conocidas, y siempre con el E2E de exportación delante.

### Ampliación del E2E (fase 0b, antes de tocar ninguna librería)

Decidido por Fidel el 2026-12-01: se amplía el E2E en Angular 11 para cubrir lo que las
sustituciones ponen en riesgo y hoy no se verifica:

- **Gráficas** (`/pages/report/*`, `ng2-charts`/`chart.js`): capturas de los informes con
  gráficas, con datos del seed suficientes para que las gráficas tengan contenido.
- **Exportaciones** (PDF con `pdfmake`/`jspdf`, XLSX con `xlsx`/`xlsx-js-style`): descargar
  el fichero y comparar su contenido normalizado (texto del PDF, celdas y estilos relevantes
  del XLSX), no el binario.
- **Mapa** (`@agm/core` → `@angular/google-maps`): comprobar que el mapa se inicializa y
  recibe las coordenadas esperadas, sin capturar los tiles (que dependen de red y de Google).

Si el seed de `amblema_qa` necesita más datos para esto, se amplía en la rama
`actualizacion-stack` del backend.

### Verificación

- Oráculos de siempre: capturas de `readonly` (`maxDiffPixels: 50`) y payloads de
  `mutating`.
- Política de diffs (Fidel, 2026-12-01): ante un diff visual o de payload, se investiga si
  es un cambio legítimo de la librería (documentado en su changelog, sin cambio de
  comportamiento) o una regresión. Las regresiones se corrigen. Los cambios legítimos se
  aceptan sin parar, regenerando la referencia con doble verificación, y se anotan en un
  registro de cambios visuales (`docs/superpowers/specs/2026-12-01-angular-21-visual-changes.md`)
  con captura antes/después y causa. En cada punto de control se le presenta a Fidel lo
  acumulado en ese registro. Un cambio en un payload de escritura sí se para y se consulta
  antes de aceptarlo (es contrato con el backend).
- `build-dist.sh` se adapta en cada cambio de Node y de ruta de salida, manteniendo sus
  guardas (sin API de producción, solo `localhost:10505`).

### Docker y despliegue (fase 6, y Node en las fases 3 a 5)

Cómo se despliega hoy (Fidel, 2026-12-01): en el servidor se ejecuta
`docker-compose up -d` con `docker-compose.yml` (nginx `devbinaural/nginx-angular:latest`
que monta el repo y sirve `/home/amblema/dist/browser` según `vhost-template.conf`). El
equipo sube el resultado de `npm run build:prod` y el servidor lo sirve.

- **La ruta servida no cambia:** con el builder `application`, `outputPath: "dist"` produce
  `dist/browser`, la misma que espera `vhost-template.conf`. Si por alguna razón cambia, se
  indica y se ajusta el vhost.
- **`npm run build:prod`** se reescribe con la sintaxis actual (`ng build
  --configuration production`; `--prod` ya no existe) y lo mismo `build:staging` y
  `build:support`.
- **`docker-compose.yml`:** la imagen nginx no depende de Angular; se revisa que siga siendo
  válida y que el vhost cubra lo que genera el build nuevo (p. ej. ficheros `.mjs` si
  aparecen, `ngsw-worker.js` y `ngsw.json`). Cualquier cambio se indica antes de hacerlo.
- **`Dockerfile` + `docker-compose.dev.yml`** (desarrollo y build de E2E): de
  `node:14.15.3` a la imagen de Node que pida cada tramo; al final, Node LTS soportado por
  Angular 21. Sin `npm install -g @angular/cli`: se usa el CLI local.
- **`prod.Dockerfile`, `build.sh`, `deploy.sh`, `deploy.Dockerfile`:** no se usan en el
  despliegue real. Decisión del builder: se eliminan en la fase 6 (y con ellos las
  credenciales en claro), dejando constancia en el README.
- **Service worker:** producción lo activa (`serviceWorker: true`) y el E2E no. En la fase
  6 se hace una prueba de humo de `build:prod` servido con el mismo nginx y vhost en local
  (API local por sustitución de entorno, nunca la real), comprobando que el SW se registra
  y que un navegador con el bundle de Angular 11 en caché pasa al nuevo al recargar.
- **Vuelta atrás:** conservar el `dist/browser` anterior en el servidor antes de subir el
  nuevo; volver es restaurar esa carpeta. Se documenta en el README.

### Cambios en la rama principal durante la actualización

Fidel, 2026-12-01: pueden entrar cambios en la rama principal, sobre todo módulos nuevos
más que modificaciones de los existentes. Se integran en `actualizacion-stack` en cada
punto de control (merge de la rama principal), se llevan a la versión de Angular del
momento y, si añaden pantallas, se valora añadirlas al E2E. Las referencias del E2E se
regeneran solo si el cambio entrante altera pantallas ya cubiertas.

### Seguridad detectada

`build.sh` y `deploy.sh` tienen en claro un token de Docker Hub y, en comentarios, una
contraseña de GitLab, ya publicados en el historial. No forma parte de la actualización,
pero conviene rotarlos; al tocar estos scripts en la fase 6, las credenciales se sacan a
variables de entorno.

## Lo que queda en manos del plan

- El orden exacto de librerías dentro de cada salto y qué versión de cada una corresponde
  a cada versión de Angular (a contrastar con context7 y los changelogs).
- Si el build de SSR (`server.ts`, `main.server.ts`, target `server`) se usa en algún
  sitio. El despliegue actual solo copia `dist/browser`; si se confirma que no se usa, se
  elimina en la fase 0.
- Qué hacer con los tests unitarios de Karma existentes (si hay pocos y están rotos,
  retirarlos; si aportan, migrarlos).
