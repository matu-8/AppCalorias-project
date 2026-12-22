# @appcalorias/shared

Código que usan tanto `mobile` como `backend`: fórmulas nutricionales, esquemas zod del contrato de la API y tipos.

- Se importa como `@appcalorias/shared`.
- Se consume como TypeScript sin compilar: Metro lo transpila en la app y Node lo ejecuta en el backend quitando los tipos. Por eso solo se usa sintaxis que se puede borrar sin cambiar el comportamiento (nada de `enum` ni `namespace`; `erasableSyntaxOnly` lo controla) y los imports relativos llevan la extensión `.ts`.
- Las fórmulas son funciones puras y cada una tiene tests con los "Ejemplos para tests" de la documentación.
- El contrato de la API está en `src/contrato/`: un esquema zod de entrada y de respuesta por endpoint, el formato único de error y las rutas. Resumen en `docs/contrato-api-tramo1.md`.
- Tests: `pnpm --filter @appcalorias/shared test` (o `pnpm test` en la raíz). Usan Jest con Babel; la configuración está en `jest.config.json` y `babel.config.json`.
