// Qué muestra cada campo de los formularios de acceso. Funciones puras: se prueban sin pantalla.
// Los mensajes salen de los esquemas del contrato, así coinciden con los del backend.
import { Apellido, ContrasenaNueva, Email, LoginEntrada, MENSAJE_ERROR, Nombre, NombreUsuario, type Rol } from '@appcalorias/shared';
import type { ZodType } from 'zod';

export interface EstadoCampo {
  /** Texto debajo del campo, o undefined si no hay nada que decir. */
  ayuda?: string;
  esError: boolean;
  correcto: boolean;
}

/** Resultado de la consulta "¿está libre?" del usuario o el email. */
export type Disponibilidad = 'libre' | 'en_uso' | 'consultando' | 'desconocida';

const vacio: EstadoCampo = { esError: false, correcto: false };
const error = (ayuda: string): EstadoCampo => ({ ayuda, esError: true, correcto: false });

/** Primer mensaje de error del esquema, o null si el valor es válido. */
function mensajeDe(esquema: ZodType, valor: string): string | null {
  const r = esquema.safeParse(valor);
  return r.success ? null : (r.error.issues[0]?.message ?? 'Revisá este campo');
}

/**
 * Campo de texto simple (nombre, apellido): el error aparece si se escribió algo inválido o si ya se
 * intentó enviar; la tilde, cuando es válido.
 */
function estadoSimple(esquema: ZodType, valor: string, intentado: boolean): EstadoCampo {
  const mensaje = mensajeDe(esquema, valor);
  if (!mensaje) return { esError: false, correcto: true };
  return valor.trim() || intentado ? error(mensaje) : vacio;
}

/** Usuario o email: además del formato, tiene que estar libre. */
function estadoUnico(
  esquema: ZodType,
  valor: string,
  intentado: boolean,
  disponibilidad: Disponibilidad,
  mensajeEnUso: string,
  errorServidor?: string,
): EstadoCampo {
  if (errorServidor) return error(errorServidor);
  const mensaje = mensajeDe(esquema, valor);
  if (mensaje) return valor.trim() || intentado ? error(mensaje) : vacio;
  if (disponibilidad === 'en_uso') return error(mensajeEnUso);
  if (disponibilidad === 'libre') return { esError: false, correcto: true };
  return vacio;
}

// --- Registro ------------------------------------------------------------

export interface ValoresRegistro {
  role: Rol;
  firstname: string;
  lastname: string;
  username: string;
  email: string;
  password: string;
}

export interface EstadoRegistro {
  firstname: EstadoCampo;
  lastname: EstadoCampo;
  username: EstadoCampo;
  email: EstadoCampo;
  password: EstadoCampo;
  /** Todo válido y usuario y email libres: se puede enviar. */
  listo: boolean;
}

export const AYUDA_CONTRASENA = 'Mínimo 8 caracteres';

export function estadoRegistro(
  v: ValoresRegistro,
  intentado: boolean,
  disponibilidad: { username: Disponibilidad; email: Disponibilidad },
  erroresServidor: Record<string, string[]> = {},
): EstadoRegistro {
  const password: EstadoCampo = (() => {
    const mensaje = mensajeDe(ContrasenaNueva, v.password);
    if (!mensaje) return { ayuda: AYUDA_CONTRASENA, esError: false, correcto: true };
    // "Contraseña corta" apenas se empieza a escribir, o al intentar enviar sin contraseña.
    if (v.password.length > 0 || intentado) return error(mensaje);
    return { ayuda: AYUDA_CONTRASENA, esError: false, correcto: false };
  })();

  const estado = {
    firstname: estadoSimple(Nombre, v.firstname, intentado),
    lastname: estadoSimple(Apellido, v.lastname, intentado),
    username: estadoUnico(NombreUsuario, v.username, intentado, disponibilidad.username, MENSAJE_ERROR.USUARIO_EN_USO, erroresServidor.username?.[0]),
    email: estadoUnico(Email, v.email, intentado, disponibilidad.email, MENSAJE_ERROR.EMAIL_EN_USO, erroresServidor.email?.[0]),
    password,
  };
  const listo =
    estado.firstname.correcto &&
    estado.lastname.correcto &&
    estado.password.correcto &&
    disponibilidad.username !== 'en_uso' &&
    disponibilidad.email !== 'en_uso' &&
    !erroresServidor.username &&
    !erroresServidor.email &&
    mensajeDe(NombreUsuario, v.username) === null &&
    mensajeDe(Email, v.email) === null;
  return { ...estado, listo };
}

// --- Login ---------------------------------------------------------------

export interface ValoresLogin {
  email: string;
  password: string;
}

export function estadoLogin(v: ValoresLogin, intentado: boolean): { email: EstadoCampo; password: EstadoCampo; listo: boolean } {
  const r = LoginEntrada.safeParse(v);
  const mensajes = r.success ? {} : Object.fromEntries(r.error.issues.map((i) => [String(i.path[0]), i.message]));
  const campo = (nombre: 'email' | 'password'): EstadoCampo => {
    const mensaje = mensajes[nombre];
    // En el login no hay tildes: no se le da al usuario pistas sobre la cuenta.
    return mensaje && intentado ? error(mensaje) : vacio;
  };
  return { email: campo('email'), password: campo('password'), listo: r.success };
}
