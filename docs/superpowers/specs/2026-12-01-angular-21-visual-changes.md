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

Ninguna todavía (referencia tomada en Angular 11.2 al cerrar las fases 0 y 0b).
