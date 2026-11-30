# Diseño: flujos E2E que escriben en la BD (Fase 3, proyecto `mutating`)

## Intención

Fijar, antes de subir el backoffice de Angular 11 a 21, qué envía el frontal al backend en
los flujos que escriben. La suite `readonly` ya cubre el aspecto; esta cubre el contrato
de escritura, que es lo que más se rompe en un salto de Angular (formularios reactivos,
pipes de fecha y número, campos que dejan de enviarse).

## Objetivos

- Un spec por grupo de flujos en `e2e-playwright/tests/mutating/`, ejecutado en serie tras
  un `seed_qa.py --reset`.
- Oráculo principal: las peticiones de escritura (`POST`/`PUT`/`PATCH`/`DELETE`) que el
  frontal envía a `localhost:10505` se capturan, se normalizan y se comparan con un JSON de
  referencia versionado junto al spec.
- Oráculo secundario, ligero: el aviso de éxito del frontal y el efecto visible en la lista
  (fila nueva, fila editada, fila borrada). Sin capturas de pantalla nuevas.

## No objetivos

- No se compara el estado de la BD (mezcla la lógica del backend con la del frontal).
- No se prueban todos los servicios de escritura en esta fase: solo los grupos de la
  sección «Alcance».
- No se cambia el código de `src/` del backoffice.

## Anti-objetivos (fracaso aunque funcione)

- Que se envíe un correo real o se llame a un host que no sea local.
- Que la suite `readonly` deje de ser verificable (`verify:dist` debe seguir en verde y con
  la BD intacta).
- Referencias JSON con valores no deterministas (ids, fechas de creación, tokens) sin
  normalizar: la suite sería intermitente.
- Aflojar la tolerancia de las capturas existentes.

## Restricciones

- Backend con `docker-compose.e2e.yml` (BD `amblema_qa`, sin credenciales de correo). Los
  flujos que envían correo reciben un 400 de `send_email`; hay que verificar flujo a flujo
  qué devuelve el endpoint y documentarlo en la referencia, no ocultarlo.
- Datos creados por la suite con correos `@example.invalid` y contraseñas de 8 caracteres.
- Nunca llamar a `/cron/*`.
- Cada spec debe poder ejecutarse sola tras un `--reset` (sin depender del orden de otros
  specs).

## Enfoques considerados

- **A. Snapshot del payload (elegido).** Determinista, barato y apunta justo a lo que rompe
  el salto. Requiere normalizar campos variables.
- **B. Captura de pantalla tras guardar.** Reutiliza la infraestructura, pero no ve los
  campos que se envían y no se pintan.
- **C. Diff de la BD.** El más completo, pero acopla la suite al backend y a sus efectos
  colaterales (correos fallidos, contadores).

Fidel eligió A con la comprobación ligera de la interfaz.

## Alcance, por orden

1. **Usuarios:** alta, edición y borrado confirmado en `admin-users`, `coordinators-users`,
   `sponsors-users` y `schools-users`.
2. **Proyectos:** alta, edición y borrado confirmado.
3. **Solicitudes:** aprobación y rechazo en las 4 bandejas (`project-requests`,
   `creation-requests`, `requests-validate-information`, `amblema-confirmation-request`).
   El seed debe tener una solicitud pendiente por bandeja y acción.
4. **Muestra de contenido y configuración:** un guardado en contenido web (inicio) y en
   configuración PECA (metas).

Fuera de alcance: `admin-year`. No tiene formulario; sus tres acciones son «Iniciar un
nuevo año escolar» (irreversible, cierra el año y desengancha las PECA), «Inscribir» (el
seed no tiene escuelas libres) y «Circunscribir» (borra la PECA sembrada). Se reconsidera
cuando el seed tenga un proyecto de repuesto.

## Decisiones del constructor

- Forma de la normalización (lista de claves volátiles, reemplazo por marcadores).
- Si hace falta ampliar `seed_qa.py` para tener solicitudes suficientes; los cambios van en
  la rama `actualizacion-stack` de `amblema---backend`.
- Helpers nuevos en `tests/` (captura de peticiones, formularios), manteniendo los
  selectores en un único sitio como hace `table.ts`.
