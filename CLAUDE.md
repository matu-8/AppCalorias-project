# AppCalorias (nombre provisorio: NutriTrack)

App móvil de seguimiento nutricional que conecta alumnos con su coach. El alumno registra lo que come y su peso; el coach arma planes, revisa el progreso y ajusta las calorías. Pilar del producto: transparencia entre alumno y coach.

Equipo de dos personas. Interfaz y documentación en español rioplatense (voseo: "Ingresá", "Registrate").

## Fuentes de verdad

- **Documentación funcional**: Google Doc "Nueva documentación" (https://docs.google.com/document/d/1Ffp76ap-NA5oJt9JydXH12w7KWIVpqCZVv8_O8Z2yUs). Pestañas:
  - *nuevas características*: funcionalidades por pantalla y versión futura.
  - *Nuevo Stack Tecnológico*: stack, decisiones técnicas y forma de trabajo.
  - *Relaciones*: entidades y cómo se conectan.
  - *Reglas de negocio y restricciones*: reglas RN-01… y restricciones técnicas RT-01…, cada una con la pestaña donde se detalla.
  - *Fórmulas de cálculo nutricional*: contexto energético, modos A/B, validaciones, TDEE adaptativo, reparto de macros, ejemplos para tests.
  - *algoritmo equivalencia*: reemplazo de alimentos.
  - *Registro de alimentos*: de cantidad a macros, medidas caseras, tarjetas, balance diario, comidas fuera del plan, sin conexión, días incompletos.
  - *Semáforo de seguimiento*: indicadores y color del alumno para el coach.
  - *Progreso hacia el objetivo*: peso de tendencia, ritmo real, fecha estimada.
  - *Recálculo del contexto energético*: disparadores, propuestas, flujos con y sin coach.
- **Esquema de la base**: `docs/AppCalorias_esquema_v1.dbml` (abrir en dbdiagram.io).
- **Diseño**: maqueta en Claude Design (pantallas del alumno, login, registro y animación) y archivo de Figma "AppCalorias - Login".

Claude Code no puede leer el Google Doc. Si una tarea depende de una regla, pedí que te peguen la sección o buscala en `docs/` si ya se exportó. **No inventes reglas de negocio ni números: si no están en la documentación, preguntá.**

## Stack

- **Mobile** (`mobile/`): React Native + Expo + TypeScript, Expo Router, Nativewind, React Query, Axios, Reanimated, expo-blur, expo-secure-store.
- **API** (`backend/`): Node + Express, JWT (access + refresh), bcrypt, Sequelize, PostgreSQL.
- **Compartido** (`shared/`): fórmulas nutricionales, esquemas zod y tipos que usan los dos lados.

## Estructura del monorepo

Workspace de pnpm (`pnpm-workspace.yaml` en la raíz, `nodeLinker: hoisted` por React Native).

```
mobile/          # app Expo (@appcalorias/mobile)
backend/         # servidor Express (@appcalorias/backend)
shared/          # fórmulas, zod y tipos (@appcalorias/shared)
docs/            # esquema DBML y exportes de la documentación
```

- Instalar todo: `pnpm install` en la raíz (un solo `pnpm-lock.yaml`).
- App: `pnpm mobile`. Tests de todos los paquetes: `pnpm test` (Jest).
- `shared` se consume como TypeScript sin compilar: solo sintaxis borrable (sin `enum` ni `namespace`) e imports relativos con extensión `.ts`. Ver `shared/README.md`.

## Forma de trabajo

- **Ramas principales**:
  - `develop`: integración. Cada issue entra acá por pull request aprobado por el otro integrante, y se revisa con más detalle antes de pasar a `main`.
  - `main`: versión revisada. Solo recibe pull requests desde `develop`, nunca directo desde una rama de issue.
  - Las dos protegidas. Sin CI por ahora.
- **Ramas de issue**: salen de `develop` y vuelven a `develop`. Nombre `tipo/numero-issue-descripcion`, por ejemplo `feat/12-login-api`, `fix/31-tendencia-peso`. Se borran después de mergear.
- **Commits**: Conventional Commits (`feat:`, `fix:`, `refactor:`, `test:`, `docs:`, `chore:`), en español.
- **Merge**: squash de la rama de issue a `develop`; merge commit de `develop` a `main`, para que `main` conserve un commit por issue.
- **Tablero**: Kanban en GitHub Projects, una tarjeta (issue) por funcionalidad. Cada PR lleva `Closes #N` en la descripción.
- **Orden**: primero el contrato de la API (zod en `shared/`), después backend y frontend en paralelo. Las fórmulas se programan primero y con tests.

## Base de datos

- PostgreSQL corriendo en una computadora del equipo. Sin hosting, entornos ni gestión de secretos por ahora (RT-08).
- **Migraciones de Sequelize (sequelize-cli)**: todo cambio de esquema es una migración versionada. Nunca `sync` ni cambios a mano (RT-09).
- Las restricciones CHECK y los índices únicos parciales se escriben en las migraciones. Los tres parciales que DBML no expresa:
  - `vinculos_coach_alumno (alumno_id) WHERE estado = 'activo'`
  - `contextos_energeticos (alumno_id) WHERE estado = 'vigente'`
  - `planes_alimenticios (alumno_id) WHERE estado = 'activo'`
- Convenciones: UUID como clave primaria, `timestamptz` en UTC, nombres en snake_case.
- Lo que se carga sin conexión (pesajes, comidas, ingestas) lleva un `client_sync_id` generado en el celular para no duplicarse al sincronizar.
- Historial: los contextos energéticos y los planes no se editan; cada cambio crea una versión nueva.

## API

- REST con prefijo `/api/v1`, un formato único de error y validación de entrada con zod.
- Contraseñas con bcrypt; tokens en expo-secure-store en el celular.
- Fechas en UTC; la zona horaria del alumno está en su ficha y se usa para "el día" del registro y el semáforo.

## Reglas de dominio que más se usan

Constantes: 7700 kcal por kg, 0.04 kcal por paso, MET por defecto 5, termogénesis 10 %, Atwater 4/4/9.

- **Metabolismo basal**: Mifflin-St Jeor. Sexo biológico obligatorio. Solo adultos.
- **Calorías objetivo** = TDEE + ajuste.
  - *Modo A*: ajuste predefinido (−500, −300, 0, +300, +500).
  - *Modo B*: peso objetivo + ritmo semanal. `cambio_semanal = ritmo_pct × peso_tendencia × signo`; `ajuste_diario = cambio_semanal × 7700 / 7`. La fecha **no se elige, se estima**.
  - Ritmos permitidos: bajar 0.5–1 % del peso por semana; subir 0.25–0.5 %.
  - Tope de déficit: `min(1000, 25 % del TDEE)`. Piso: `max(BMR, 1500 hombres / 1200 mujeres)`.
- **Macros**: 25 % proteínas, 15 % grasas, 60 % carbohidratos.
- **Peso de tendencia**: promedio móvil exponencial, α = 0.1, con α efectivo según los días entre pesajes. Todos los cálculos usan la tendencia, nunca un pesaje suelto.
- **Recálculo**: las calorías no cambian con cada pesaje. Se arma una propuesta ante un disparador (cambio de peso de 2 kg, TDEE adaptativo, cambio de perfil, ritmo desviado, meta alcanzada) o cada 28 días. Espera mínima de 14 días. Con coach, la decide el coach; sin coach, se aplica sola con un límite de ±10 % y 200 kcal por ajuste.
- **TDEE adaptativo**: opcional, solo para alumnos con coach; el coach lo activa o desactiva por alumno. Usa solo días completos de los últimos 28. Desactivado, w = 0.
- **Día completo**: todas las comidas del plan declaradas como comida, salteada o fuera del plan. Se puede completar cualquier día de los últimos 28; las cargas tardías se marcan para el coach. En modo contador de macros no existe.
- **Vínculo con el coach**: el alumno comparte su código (`NF-XXXX-YY`), el coach lo ingresa y el vínculo queda activo al instante. Cualquiera de los dos puede desvincular; el ex coach conserva lectura del historial hasta esa fecha.
- **Comida fuera del plan**: kcal estimadas = kcal de esa comida del plan × factor (liviana 0.75, normal 1, abundante 1.5).

## Tests

Con **Jest** (`pnpm test`). En `shared`, Jest usa Babel para leer TypeScript (`babel.config.json` y `jest.config.json`, sin archivos CommonJS). Los tests van junto al código como `*.test.ts` e importan `describe`, `test` y `expect` desde `@jest/globals`.

Las fórmulas viven en `shared/` y cada una tiene tests. Las secciones "Ejemplos para tests" de la documentación traen datos y resultados esperados: usalos tal cual como casos de prueba. Ejemplo de referencia: hombre, 98 kg, 187 cm, 43 años, 5000 pasos, MET 5, 1.5 h × 5 sesiones → BMR 1938.75, TDEE 2814.6, déficit moderado 2314.6 kcal; modo B 98 → 92 kg al 0.5 % → −539 kcal/día.

## Diseño (para la app)

- **Tema**: `mobile/src/theme/colores.ts` es la única fuente de colores, radios y fuente. `mobile/src/global.css` repite los valores del modo claro (`@theme` y `:root`) y un test verifica que coincidan. `ProveedorTema` cambia los colores según el modo del celular.
- **En las pantallas**: clases por función, nunca colores escritos a mano: `bg-fondo`, `text-texto`, `text-texto-secundario`, `bg-principal`, `text-sobre-principal`, `border-borde-campo`, `rounded-tarjeta`, `rounded-control`. Para lo que no acepta clases (tinte del blur, barra de estado, degradados): `useColores()`. Texto con el componente `Texto` (fuente y color ya puestos; el color se cambia con `tono`, no con clases `text-<color>`).
- Tipografía: Bricolage Grotesque, una familia por peso. Se elige con `peso` en `Texto` (o `fuentes[peso]` en un `style`).
- Paleta claro: fondo `#E8F1F2`, texto `#001A23`, texto secundario `#31493C`, principal `#097463`, acento `#8BCFAD`, manchas `#7A9E7E`, error `#A3271C`.
- Paleta oscuro: fondo `#001A23`, texto `#E8F1F2`, texto secundario `#B3C9C4`, principal `#8BCFAD`, acento `#097463`, manchas `#7A9E7E`, error `#FF8A7A`.
- Tarjetas de vidrio (blur + borde sutil + granulado fino que no pasa por los campos), radio 26; campos y botones con radio 13.
- Nativewind v5 (Tailwind 4). Reemplaza los imports de `react-native` de las dependencias por su versión con className; esa versión no trae `AssetRegistry`, así que `metro.config.mjs` deja a expo-asset con el react-native original (sin eso no cargan las fuentes). En nativo no soporta grid, fixed, sticky, blur-* ni gradientes: usar expo-blur, expo-linear-gradient y Reanimated. Contraste mínimo WCAG: 4.5:1 en texto (el test del tema lo verifica).

## Fuera de la versión 1

Alta de alimentos por usuarios, sugerencias de corrección del catálogo, hidratación, contador de pasos, widgets, notificaciones al coach.

## Primer tramo (en curso)

1. Estructura del monorepo (issue #1).
2. Migraciones de los módulos 1 (cuentas, perfiles, ficha, vínculos) y 2 (contextos, pesajes).
3. Contrato de la API: registro, login, refresh, onboarding, vínculo con coach, pesajes.
4. Fórmulas con tests en `shared/`.
5. Backend de cuentas y onboarding / pantallas de login, registro y onboarding.
