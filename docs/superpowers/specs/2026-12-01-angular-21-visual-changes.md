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
