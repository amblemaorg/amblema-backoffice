# Changelog

Histórico de releases de `amblema-backoffice` basado en los hitos fusionados en `master`.
Adopta versionado semántico (`vMAJOR.MINOR.PATCH`):
- **MAJOR:** cambios incompatibles de plataforma/arquitectura o contratos de API.
- **MINOR:** nuevos módulos o funcionalidades retrocompatibles.
- **PATCH:** correcciones de bugs, estilos o ajustes puntuales.

### Cómo publicar una nueva release

1. Actualizar este `CHANGELOG.md` con una nueva sección `## vX.Y.Z (AAAA-MM-DD)` y fusionar a `master` (con `dist/` compilado con `npm run build:prod` en Docker).
2. Crear y subir el tag anotado sobre `master`:
   ```bash
   git tag -a vX.Y.Z -m "Release vX.Y.Z - <resumen>"
   git push origin vX.Y.Z
   ```
3. Publicar la GitHub Release:
   ```bash
   gh release create vX.Y.Z --title "vX.Y.Z — <resumen>" --notes "<notas>" --latest
   ```

---

## v1.6.0 (2026-12-30)

- **Vademécum (R2):** integración completa del módulo de administración de Vademécum en backoffice (PR #86):
  - **BO-01:** menú, rutas y permiso de Vademécum.
  - **BO-02 a BO-05:** cargador de compendio PDF, separación de fichas en navegador, revisión de cortes/miniaturas, limpieza de datos privados de Illustrator, selector múltiple de áreas/grados, progreso/errores y carga en paralelo (hasta 4 fichas).
  - **BO-06:** gestión de fichas en ventana, miniaturas y vista previa PDF.
  - **BO-07:** tipos de ficha y áreas con tipos asociados.
  - **BO-08 / P1-4:** solicitudes de acceso con motivo de rechazo y campos completos en tabla y modal de detalle.
  - **BO-09:** moderación de opiniones.
  - **BO-10 / BO-11:** indicadores y exportación del listado de docentes a Excel y PDF.
  - **Docentes con acceso:** vista con filtros, corrección en `valueChange` de `nb-radio-group` y opción "Todos" al inicio en selector de grados.
- **Releases:** adopción de `CHANGELOG.md`, tags anotados y GitHub Releases.

## v1.5.0 (2026-12-29)

- **AmbLeMario:** columna **Descripción** con modal HTML y corrección de menú en AmbLeMario (PR #85).

## v1.4.0 (2026-12-12)

- **Coevaluación y Premios HQS:** reportes de coevaluación docente, Premios HQS e interruptor de descarga del AmbLeMario (PR #81).
- **Reportes:** título de promedio PPG y actualización de `dist/` de producción (PR #83).

## v1.3.0 (2026-11-13)

- **Performance:** mejoras de rendimiento en backoffice (PR #75, PR #79).
- **Nosotros / Aula Activa:** título propio en el formulario, guardado en Nosotros y galería de fotos de Aula Activa AmbLeMa (PR #76, PR #77).

## v1.2.0 (2026-10-23)

- **AmbLePensum y módulos:** visualización de resultados de módulos, tabla de resumen cuando falte 1 lapso y correcciones en diagnósticos/reporte de diagnósticos (PR #60–#69, PR #74).
- **Autenticación y coordinadores:** corrección de auth al vencer el token, patrón de profesión, fecha de nacimiento en edición de coordinador y permitir `/` en nombre y apellido (PR #70–#73).

## v1.1.0 (2026-08-30)

- **Diagnósticos de ambiente:** desarrollo de diagnósticos de ambiente y opción para quitar archivo adjunto en pasos (PR #56–#59).
- **Reportes:** formato de reporte de diagnósticos, fila de totalización por estado en reporte de pines, extensión `.xlsx` y retiro de clasificados/histórico en reportes de olimpiadas (PR #49–#55).

## v1.0.0 (2026-06-02)

- **Base 2026:** mejoras de históricos, carga del backoffice, búsqueda de usuarios/escuelas en proyectos, mejoras en notificaciones y solicitudes de aprobación (hasta PR #48).
