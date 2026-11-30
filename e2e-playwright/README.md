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
3. **Backoffice:** `docker-compose -f docker-compose.dev.yml up` (http://localhost:2004).

La configuración se niega a correr contra hosts que no sean `localhost`. El
`global-setup` aborta si el login del superadmin de QA falla, porque eso significa
que el backend no está usando `amblema_qa`. Cada prueba falla si la página llama a
un host fuera de la lista permitida, que está en `tests/fixtures.ts`.

## Uso

```bash
cd e2e-playwright
npm install
npx playwright install chromium   # solo la primera vez
npm test                          # compara con la referencia
npm run test:update-baseline      # regenera las capturas (solo a propósito)
npm run report
```

Antes de cada ejecución, restaura la BD con `seed_qa.py --reset`: las capturas dependen
de esos datos.

## Contenido

- `tests/login.spec.ts`: formulario, error de credenciales, contraseña limitada a 8
  caracteres, login y redirección de rutas protegidas.
- `tests/navigation.spec.ts`: una captura de página completa por cada ruta del menú
  (`tests/data.ts`), sin errores 5xx del backend.
- `tests/*-snapshots/`: la referencia tomada en Angular 11.

**Usuarios de QA:** `qa-superadmin@example.invalid` / `QaAdm26!`. El resto de los
usuarios `qa-*@example.invalid` usan `QaUser26`.
