# AmbLeMa BackOffice

Este proyecto fue generado con [Angular CLI](https://github.com/angular/angular-cli) versión 8.3.20.

## Correr local

1. correr el comando `docker-compose up run_amblema_backoffice`

## Build urgente de `master` durante la actualización a Angular 21

La rama `actualizacion-stack` usa Node 24 (24.23.0) en `Dockerfile`; `master` (Angular 11) necesita
Node 14. Mientras dure la actualización, las imágenes anteriores quedan etiquetadas como
`amblema-backoffice-node14`, `amblema-backoffice-node18` (fase 4, Angular 16–17) y
`amblema-backoffice-node22` (fase 5, Angular 18–21 con Node 22).
Para compilar `master` con la de Node 14, desde un checkout limpio de `master` (sus propios
`node_modules`):

```bash
docker run --rm -v "$PWD":/app -w /app amblema-backoffice-node14 \
  sh -c 'npm install && npm run build:prod'
```

## Despliegue a producción

### Cómo se construye y qué sirve nginx

El despliegue ya no usa imágenes Docker ni scripts (`build.sh`, `deploy.sh`, `prod.Dockerfile` y
`deploy.Dockerfile` se eliminaron). `dist/browser` está versionado en git y es lo que sirve producción:

1. Comprobar que `src/environments/environment.prod.ts` tiene los valores de producción.
2. Construir con `npm run build:prod` (en el contenedor de desarrollo, con Node 24).
3. Hacer commit de `dist/browser` y desplegar ese commit en el servidor.

`docker-compose.yml` monta el repo en `/home/amblema` y `vhost-template.conf` sirve
`/home/amblema/dist/browser` con nginx (`try_files` con caída a `index.html` para las rutas profundas).

### Vuelta atrás

Restaurar el `dist/browser` anterior de forma exacta. Localizar el commit con
`git log --oneline -- dist/browser` y restaurar sin superponer (también elimina los ficheros
rastreados que no existan en ese commit, como `chunk-*.js` o `safety-worker.js` nuevos, que de otro
modo quedarían junto al bundle viejo y el service worker podría mezclarlos):

```bash
git restore --source=<commit-anterior> --staged --worktree -- dist/browser
git commit -m "Roll back dist/browser to <commit-anterior>"
```

y desplegar ese commit. En el servidor, la copia previa es el `dist/browser` que tenía su checkout
antes del pull: basta aplicar en el servidor el mismo `git restore --source=<commit-anterior>
--staged --worktree -- dist/browser` (sin `git reset --hard`, que además descartaría cualquier edición
local del vhost o del compose en el servidor). El commit de vuelta atrás debe llegar a la rama que
el servidor hace pull; si no, el siguiente `git pull` normal vuelve a aplicar el commit malo.

La rama que hace pull el servidor de producción no está confirmada (`actualizacion-stack` o
`master`): Fidel debe confirmarla antes de desplegar, para no desplegar un commit que el servidor
nunca ve.

### Credenciales

Los scripts borrados (`build.sh`, `deploy.sh`) contenían credenciales que siguen en el historial de
git. Hay que rotarlas, en este orden:

1. **Token de Docker Hub de la cuenta `devbinaural` (activo, líneas sin comentar).** Rotar primero:
   con él se puede publicar `devbinaural/nginx-angular:latest`, la etiqueta mutable con la que
   producción ejecuta nginx (`restart: always`) y que usa la prueba de humo.
2. **Contraseña de GitLab (`gitlab.binauraldev.com`, solo en comentarios).** Rotarla también.

Los valores no se escriben en ningún documento. Propuesta, **no aplicada** (pendiente de Fidel):
fijar la imagen por digest en `docker-compose.yml`
(`devbinaural/nginx-angular@sha256:5edccf37fbdfb050cce3c0e259e303025274b4e94a14f84a087ce368e6ce398e`, la copia local, nginx 1.17.8; se obtiene con
`docker image inspect devbinaural/nginx-angular:latest --format '{{index .RepoDigests 0}}'`).

### Prueba de humo y siguiente paso

`npm run smoke:prod` (desde `e2e-playwright/`, ver su README) construye una copia en `/tmp`, la sirve
con el nginx y el vhost de producción y comprueba el service worker y la actualización desde el
bundle de Angular 11. El tipo de `/manifest.webmanifest` es `application/octet-stream` (propuesta de
vhost pendiente, sin aplicar). Segunda propuesta de vhost, también **sin aplicar** y pendiente de
Fidel: `location = /index.html { add_header Cache-Control "no-cache"; }`. Sin ella, un cliente que
el service worker no controla puede reutilizar un `index.html` de Angular 11 en la caché HTTP, cuyo
`main-es2015.*.js` ya no existe tras el despliegue (404): página en blanco hasta forzar la recarga.
Conviene cambiar el vhost una sola vez, junto con la del `manifest.webmanifest`. La prueba de humo
también cubre la vuelta atrás de Angular 21 a Angular 11. El bundle de producción de Angular 21 en `dist/browser` está
pendiente: se genera con `npm run build:prod` solo con el visto bueno de Fidel.

### Lint

`npm run lint` (`ng lint`) vuelve a funcionar: 0 errores y 0 avisos desde la fase 6b (era 1630).
Las reglas `prefer-inject` y `prefer-standalone` están desactivadas en `.eslintrc.json` a
propósito (ver el inventario de dependencias, «Cierre de la fase 6b»). El script `prepush` (un script
de npm; no hay husky ni hook de git, así que nada falla al hacer push) ejecuta `npm run lint:ci` (`npm run lint` y después `npm run lint:styles`): la parte de ESLint pasa, pero
`stylelint` falla con «No configuration provided» porque el repositorio no tiene configuración de
stylelint (ni `.stylelintrc` ni clave en `package.json`). Mientras no se añada, `lint:ci` sigue
fallando en ese paso y hay que decidir si se configura stylelint o se quita de `lint:ci`.

## Development server

Run `ng serve` for a dev server. Navigate to `http://localhost:4200/`. The app will automatically reload if you change any of the source files.

## Code scaffolding

Run `ng generate component component-name` to generate a new component. You can also use `ng generate directive|pipe|service|class|guard|interface|enum|module`.

## Build

El proyecto usa el builder `application` (esbuild) desde la fase 4 de la actualización (Angular 17).
`ng build` deja la app en `dist/browser/`, la ruta que sirve nginx (`vhost-template.conf`):

- Producción: `npm run build:prod` (`--configuration production`; `--prod` ya no existe).
- Staging: `npm run build:staging` → `dist/browser/`.
- Support: `npm run build:support` → `dist/support/browser/` (el builder añade `browser/` a
  `--output-path`).

El builder `application` vacía la carpeta base de salida (`dist/`) antes de compilar: un
`build:prod` o `build:staging` borra un `dist/support/` anterior del mismo checkout. Si hacen
falta las dos, compilar support al final o copiarla fuera antes.

Producción y staging generan el service worker (`ngsw.json`, `ngsw-worker.js`) en esa misma carpeta.
Las fuentes y las imágenes que referencia el CSS (Nebular, owl-carousel) salen en
`dist/browser/media/`; `ngsw-config.json` las cachea con `/media/**`.

## Running unit tests

Run `ng test` to execute the unit tests via [Karma](https://karma-runner.github.io).

## Running end-to-end tests

Run `ng e2e` to execute the end-to-end tests via [Protractor](http://www.protractortest.org/).

## Further help

To get more help on the Angular CLI use `ng help` or go check out the [Angular CLI README](https://github.com/angular/angular-cli/blob/master/README.md).

## Packages unable to update

No actualizables

- @ngxs/logger-plugin 3.7.3 => 3.7.4
- @ngxs/storage-plugin 3.7.3 => 3.7.4
- @ngxs/store 3.7.3 => 3.7.4
- ngx-quill@13.4.0
- chart.js: 2.9.4 => 3.8.0
- rxjs: 6.6.7 => 7.5.5
- xlsx: 0.17.5 => 0.18.5
