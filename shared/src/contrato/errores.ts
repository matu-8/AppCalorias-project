// Formato único de error de la API. Todas las respuestas que no son 2xx tienen esta forma:
//
//   { "error": { "codigo": "EMAIL_EN_USO", "mensaje": "Este email está en uso", "campos": { "email": ["Este email está en uso"] } } }
//
// - codigo: fijo, para que la app decida qué hacer (no depende del texto).
// - mensaje: en español, listo para mostrar.
// - campos: solo cuando el error es de un campo del formulario; la clave es el nombre del campo
//   (con puntos si está anidado, por ejemplo "objetivo.ritmo_pct").
import { z } from 'zod';

/** Código de cada error y su estado HTTP. */
export const ESTADO_HTTP = {
  VALIDACION: 400,
  NO_AUTENTICADO: 401,
  TOKEN_VENCIDO: 401,
  CREDENCIALES_INVALIDAS: 401,
  SIN_PERMISO: 403,
  NO_ENCONTRADO: 404,
  CODIGO_INEXISTENTE: 404,
  USUARIO_EN_USO: 409,
  EMAIL_EN_USO: 409,
  ONBOARDING_COMPLETO: 409,
  ALUMNO_CON_COACH: 409,
  VINCULO_INACTIVO: 409,
  EDICION_VENCIDA: 409,
  INTERNO: 500,
} as const;

export type CodigoError = keyof typeof ESTADO_HTTP;

export const CodigoError = z.enum(Object.keys(ESTADO_HTTP) as [CodigoError, ...CodigoError[]]);

/** Mensaje por defecto de cada código. El backend puede mandar uno más específico. */
export const MENSAJE_ERROR: Record<CodigoError, string> = {
  VALIDACION: 'Revisá los datos marcados',
  NO_AUTENTICADO: 'Iniciá sesión para continuar',
  TOKEN_VENCIDO: 'Tu sesión venció',
  CREDENCIALES_INVALIDAS: 'Email o contraseña incorrectos',
  SIN_PERMISO: 'No tenés permiso para hacer esto',
  NO_ENCONTRADO: 'No lo encontramos',
  CODIGO_INEXISTENTE: 'No hay ningún alumno con ese código',
  USUARIO_EN_USO: 'Este usuario está en uso',
  EMAIL_EN_USO: 'Este email está en uso',
  ONBOARDING_COMPLETO: 'Ya completaste el onboarding',
  ALUMNO_CON_COACH: 'Este alumno ya tiene coach',
  VINCULO_INACTIVO: 'Este vínculo ya está desvinculado',
  EDICION_VENCIDA: 'Este pesaje ya no se puede editar: pasaron más de 24 horas',
  INTERNO: 'Algo salió mal. Probá de nuevo en un rato',
};

export const RespuestaError = z.object({
  error: z.object({
    codigo: CodigoError,
    mensaje: z.string(),
    campos: z.record(z.string(), z.array(z.string())).optional(),
  }),
});
export type RespuestaError = z.infer<typeof RespuestaError>;

/** Arma el cuerpo de un error. */
export function crearError(
  codigo: CodigoError,
  mensaje: string = MENSAJE_ERROR[codigo],
  campos?: Record<string, string[]>,
): RespuestaError {
  return { error: campos ? { codigo, mensaje, campos } : { codigo, mensaje } };
}

/** Convierte un error de zod en un error VALIDACION con los mensajes agrupados por campo. */
export function errorDeValidacion(error: z.ZodError): RespuestaError {
  const campos: Record<string, string[]> = {};
  for (const issue of error.issues) {
    const campo = issue.path.length > 0 ? issue.path.join('.') : '_';
    (campos[campo] ??= []).push(issue.message);
  }
  return crearError('VALIDACION', MENSAJE_ERROR.VALIDACION, campos);
}
