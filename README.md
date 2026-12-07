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

### Build docker images

1. Verificar que las variables en el archivo `src/environments/environmets.prod.ts` son las correctas para producción

2. Agregar credenciales de un usuario gitlab en el comando `docker login` en el archivo `build.sh` para poder subir imagenes al container registry del repositorio

3. Ejecutar el script `build.sh`

NOTA: El paso 2 se puede reimplementar a través de variables de CI/CD y un pipeline

### Deploy

1. Agregar credenciales de un usuario gitlab en el comando `docker login` en el archivo `build.sh` para poder subir imagenes al container registry del repositorio

2. Ejecutar el script `deploy.sh` en el servidor para recrear los contenedores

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
