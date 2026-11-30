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
     `npm run build:dist` (unos 10 min; repetir solo si cambia `src/`). **Nunca** con
     `--configuration=production`: `environment.prod.ts` apunta a la API real de
     amblema.org.

## Protecciones

- `playwright.config.ts` se niega a correr contra hosts que no sean `localhost`.
- `global-setup.ts` aborta si:
  - el bundle servido contiene la API de producción o no usa `localhost:10505`;
  - el login del superadmin de QA falla, lo que significa que el backend no está usando
    `amblema_qa`.
- Cada prueba falla si la página llama a un host fuera de la lista permitida
  (`tests/fixtures.ts`). Google Maps se aborta localmente: retrasaba `networkidle` y
  gastaba cuota de la clave real. El mapa sale oculto en las capturas.
- `tools/build-dist.sh` borra la build si contiene la API de producción.
- `tools/verify.sh` compara el recuento de documentos de `amblema_qa` antes y después de la
  suite de solo lectura, y falla si cambia.

## Proyectos

- **`readonly`:** navegación, modales que se cierran sin guardar y borrado siempre
  cancelado. Se ejecuta en paralelo (`E2E_WORKERS`, 4 por defecto).
- **`mutating`:** flujos de la Fase 3 que escriben en la BD (`tests/mutating/`). Se ejecuta
  en serie (`--workers=1`), después de un seed limpio.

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

## Contenido

- `tests/login.spec.ts`: formulario, error de credenciales, contraseña limitada a 8
  caracteres, login y redirección de rutas protegidas.
- `tests/navigation.spec.ts`: una captura por cada ruta del menú (`tests/data.ts`).
- `tests/details.spec.ts`: modales de registro, vista, edición y borrado (cancelado) de las
  listas, y los módulos de formación de los proyectos.
- `tests/lapses.spec.ts`: las actividades activas de cada lapso, navegando por el menú.
- `tests/table.ts`: los selectores de `ng2-smart-table` y de los modales, en un solo sitio.
- `tests/*-snapshots/`: la referencia tomada en Angular 11.

**Usuarios de QA:** `qa-superadmin@example.invalid` / `QaAdm26!`. El resto de los
usuarios `qa-*@example.invalid` usan `QaUser26`.
