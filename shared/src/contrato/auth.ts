// Cuentas y sesión (issue #8). Reglas: RN-01, RN-03, RT-02.
// La sesión usa dos tokens: el de acceso (corto) va en el encabezado Authorization: Bearer <token>;
// el de renovación se guarda en expo-secure-store y solo se manda a /auth/refresh y /auth/logout.
import { z } from 'zod';
import { CodigoCliente, Rol, Uuid } from './comunes.ts';

// --- Campos -------------------------------------------------------------

export const Nombre = z
  .string({ error: 'Ingresá tu nombre' })
  .trim()
  .min(1, 'Ingresá tu nombre')
  .max(120, 'Máximo 120 caracteres');

export const Apellido = z
  .string({ error: 'Ingresá tu apellido' })
  .trim()
  .min(1, 'Ingresá tu apellido')
  .max(120, 'Máximo 120 caracteres');

/** Usuario: se guarda en minúsculas. Mismo patrón que el CHECK de la base. */
export const NombreUsuario = z
  .string({ error: 'Elegí un usuario' })
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9._]{3,30}$/, 'De 3 a 30 caracteres: letras, números, punto o guion bajo');

/** Email: se guarda sin espacios y en minúsculas. */
export const Email = z
  .string({ error: 'Ingresá tu email' })
  .trim()
  .toLowerCase()
  .max(255, 'Máximo 255 caracteres')
  .pipe(z.email({ error: 'Email inválido' }));

/** Contraseña nueva: mínimo 8 caracteres (#8). Máximo 72 porque bcrypt ignora lo que sigue. */
export const ContrasenaNueva = z
  .string({ error: 'Ingresá una contraseña' })
  .min(8, 'Contraseña corta')
  .max(72, 'Máximo 72 caracteres');

// --- Usuario ------------------------------------------------------------

/** Usuario que inició sesión. */
export const Usuario = z.object({
  id: Uuid,
  email: z.string(),
  role: Rol,
  firstname: z.string(),
  lastname: z.string(),
  username: z.string(),
  avatar_url: z.string().nullable(),
  /** Solo alumnos; null en coaches. */
  client_code: CodigoCliente.nullable(),
  /** Los coaches no tienen onboarding: siempre true. */
  onboarding_completo: z.boolean(),
});
export type Usuario = z.infer<typeof Usuario>;

// --- POST /auth/registro ------------------------------------------------
// 201 SesionRespuesta. Errores: VALIDACION, USUARIO_EN_USO, EMAIL_EN_USO.
// Si es alumno, el backend genera su client_code.

export const RegistroEntrada = z.object({
  firstname: Nombre,
  lastname: Apellido,
  username: NombreUsuario,
  email: Email,
  password: ContrasenaNueva,
  role: Rol,
});
export type RegistroEntrada = z.infer<typeof RegistroEntrada>;

export const SesionRespuesta = z.object({
  access_token: z.string(),
  refresh_token: z.string(),
  usuario: Usuario,
});
export type SesionRespuesta = z.infer<typeof SesionRespuesta>;

// --- POST /auth/login ---------------------------------------------------
// 200 SesionRespuesta. Errores: VALIDACION, CREDENCIALES_INVALIDAS (sin decir cuál de los dos falló).

export const LoginEntrada = z.object({
  email: Email,
  /** Sin regla de largo: al iniciar sesión no se da pistas sobre la contraseña. */
  password: z.string({ error: 'Ingresá tu contraseña' }).min(1, 'Ingresá tu contraseña'),
});
export type LoginEntrada = z.infer<typeof LoginEntrada>;

// --- POST /auth/refresh -------------------------------------------------
// 200 TokensRespuesta. Rota los tokens: el de renovación usado queda revocado.
// Errores: NO_AUTENTICADO (token inexistente, vencido o revocado).

export const RefreshEntrada = z.object({
  refresh_token: z.string().min(1),
});
export type RefreshEntrada = z.infer<typeof RefreshEntrada>;

export const TokensRespuesta = z.object({
  access_token: z.string(),
  refresh_token: z.string(),
});
export type TokensRespuesta = z.infer<typeof TokensRespuesta>;

// --- POST /auth/logout --------------------------------------------------
// 204 sin cuerpo. Revoca el token de renovación. Si ya estaba revocado, responde 204 igual.

export const LogoutEntrada = RefreshEntrada;
export type LogoutEntrada = z.infer<typeof LogoutEntrada>;

// --- GET /auth/disponibilidad?username=…&email=… ------------------------
// 200 DisponibilidadRespuesta. Para el aviso "Este usuario está en uso" mientras se escribe.
// Solo responde por los campos que se mandaron.

export const DisponibilidadConsulta = z
  .object({
    username: NombreUsuario.optional(),
    email: Email.optional(),
  })
  .refine((c) => c.username !== undefined || c.email !== undefined, {
    error: 'Mandá username, email o los dos',
  });
export type DisponibilidadConsulta = z.infer<typeof DisponibilidadConsulta>;

export const DisponibilidadRespuesta = z.object({
  username: z.boolean().optional(),
  email: z.boolean().optional(),
});
export type DisponibilidadRespuesta = z.infer<typeof DisponibilidadRespuesta>;

// --- GET /yo ------------------------------------------------------------
// 200 Usuario. La app lo usa al abrir para saber a qué pantalla ir. Errores: NO_AUTENTICADO, TOKEN_VENCIDO.
