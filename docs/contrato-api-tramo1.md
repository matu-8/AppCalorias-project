# Contrato de la API: tramo 1

Los esquemas están en `shared/src/contrato/` y se importan desde `@appcalorias/shared`. Este documento resume qué hay; ante cualquier diferencia, manda el código.

## Convenciones

- **Prefijo:** todas las rutas empiezan con `/api/v1` (`PREFIJO_API`). Las rutas están en `RUTAS`; la app arma las que tienen parámetros con `rellenarRuta()`.
- **Campos en snake_case**, igual que en la base: `peso_kg`, `client_sync_id`.
- **Sesión:** `Authorization: Bearer <access_token>`. El `refresh_token` se guarda en expo-secure-store y solo viaja a `/auth/refresh` y `/auth/logout`. Al renovar se entregan tokens nuevos y el anterior queda revocado.
- **Fechas:** `FechaHora` es ISO 8601 con zona (`2026-12-21T08:15:00-03:00`); la API responde en UTC (`…Z`). `Fecha` es `AAAA-MM-DD`.
- **Validación:** el backend valida cuerpo y consulta con el mismo esquema que usa la app. Si falla, responde `VALIDACION` con `errorDeValidacion()`.
- **Permisos:** se controlan en el backend según el rol y el vínculo (RT-03).

## Formato de error

Toda respuesta que no es 2xx tiene esta forma (`RespuestaError`):

```json
{
  "error": {
    "codigo": "USUARIO_EN_USO",
    "mensaje": "Este usuario está en uso",
    "campos": { "username": ["Este usuario está en uso"] }
  }
}
```

`campos` aparece solo cuando el error es de un campo; si está anidado, la clave lleva puntos (`objetivo.ritmo_pct`).

| Código | HTTP | Cuándo |
|---|---|---|
| `VALIDACION` | 400 | El cuerpo o la consulta no cumplen el esquema |
| `NO_AUTENTICADO` | 401 | Falta el token, o el de renovación no sirve |
| `TOKEN_VENCIDO` | 401 | El token de acceso venció: la app renueva y reintenta |
| `CREDENCIALES_INVALIDAS` | 401 | Email o contraseña incorrectos |
| `SIN_PERMISO` | 403 | El rol o el vínculo no permiten la acción |
| `NO_ENCONTRADO` | 404 | No existe o no es visible para quien pregunta |
| `CODIGO_INEXISTENTE` | 404 | Ningún alumno tiene ese código de cliente |
| `USUARIO_EN_USO` / `EMAIL_EN_USO` | 409 | Al registrarse |
| `ONBOARDING_COMPLETO` | 409 | El alumno ya hizo el onboarding |
| `ALUMNO_CON_COACH` | 409 | El alumno ya tiene un vínculo activo |
| `VINCULO_INACTIVO` | 409 | Se intenta desvincular un vínculo ya desvinculado |
| `EDICION_VENCIDA` | 409 | El pesaje tiene más de 24 h (RN-28) |
| `INTERNO` | 500 | Error inesperado |

## Endpoints

| Método y ruta | Quién | Entrada | Respuesta | Errores propios |
|---|---|---|---|---|
| `POST /auth/registro` | Público | `RegistroEntrada` | 201 `SesionRespuesta` | `USUARIO_EN_USO`, `EMAIL_EN_USO` |
| `POST /auth/login` | Público | `LoginEntrada` | 200 `SesionRespuesta` | `CREDENCIALES_INVALIDAS` |
| `POST /auth/refresh` | Público | `RefreshEntrada` | 200 `TokensRespuesta` | `NO_AUTENTICADO` |
| `POST /auth/logout` | Público | `LogoutEntrada` | 204 | — |
| `GET /auth/disponibilidad` | Público | `DisponibilidadConsulta` | 200 `DisponibilidadRespuesta` | — |
| `GET /yo` | Con sesión | — | 200 `Usuario` | — |
| `POST /onboarding` | Alumno | `OnboardingEntrada` | 201 `OnboardingRespuesta` | `ONBOARDING_COMPLETO` |
| `POST /vinculos` | Coach | `CrearVinculoEntrada` | 201 `Vinculo` | `CODIGO_INEXISTENTE`, `ALUMNO_CON_COACH` |
| `GET /vinculos` | Con sesión | `ListarVinculosConsulta` | 200 `ListaVinculosRespuesta` | — |
| `POST /vinculos/:vinculo_id/desvincular` | Coach o alumno del vínculo | — | 200 `Vinculo` | `VINCULO_INACTIVO` |
| `POST /alumnos/:alumno_id/pesajes` | El alumno o su coach | `CrearPesajeEntrada` | 201 `Pesaje` (200 si el `client_sync_id` ya existía) | — |
| `GET /alumnos/:alumno_id/pesajes` | El alumno o su coach | `ListarPesajesConsulta` | 200 `ListaPesajesRespuesta` | — |
| `PATCH /alumnos/:alumno_id/pesajes/:pesaje_id` | El alumno o su coach | `EditarPesajeEntrada` | 200 `Pesaje` | `EDICION_VENCIDA` |

A todas les pueden tocar además `VALIDACION`, `NO_AUTENTICADO`, `TOKEN_VENCIDO`, `SIN_PERMISO`, `NO_ENCONTRADO` e `INTERNO`, según corresponda.

## Reglas que valida el esquema

- **Registro:** usuario `^[a-z0-9._]{3,20}$` (se pasa a minúsculas), email válido (minúsculas), contraseña de 8 a 72 caracteres ("Contraseña corta"), nombre y apellido de 1 a 120.
- **Onboarding:** sexo obligatorio (RN-41); 18 años o más (RN-04); altura y peso mayores que 0; nivel de actividad de la tabla de Fórmulas 2.5 (RN-40); objetivo modo A (tipo de dieta) o modo B (peso objetivo y ritmo: bajar 0.5 a 1 %, subir 0.25 a 0.5 %, RN-08). En el modo B la fecha no se manda: se estima (RN-07).
- **Vínculo:** código `NF-1234-AB` (se acepta en minúsculas).
- **Pesajes:** `client_sync_id` obligatorio, peso mayor que 0, fecha y hora con zona.

## Lo que queda del lado del backend

Lo que necesita la base o el reloj del servidor no está en el esquema: usuario y email únicos, código de cliente existente, un solo vínculo activo por alumno, 24 h para editar, primer pesaje del día (RN-27), tendencia y permisos.
