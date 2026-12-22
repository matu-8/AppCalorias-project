// Respuestas simuladas de la API de autenticación, para armar las pantallas antes de que exista
// el backend (#8). Siguen el contrato: mismos datos, mismos códigos y mensajes de error.
// Se activa con EXPO_PUBLIC_API_SIMULADA=1 en mobile/.env.
//
// Datos de prueba:
// - Usuarios en uso: admin, juan, maria, coach_martin. Emails en uso: ana@mail.com, juan@mail.com.
// - Para iniciar sesión: juan@mail.com con la contraseña clave1234.
import {
  MENSAJE_ERROR,
  type DisponibilidadConsulta,
  type DisponibilidadRespuesta,
  type LoginEntrada,
  type RegistroEntrada,
  type SesionRespuesta,
  type Usuario,
} from '@appcalorias/shared';
import { ErrorApi } from '../lib/errores.ts';

const USUARIOS_EN_USO = new Set(['admin', 'juan', 'maria', 'coach_martin']);
const EMAILS_EN_USO = new Set(['ana@mail.com', 'juan@mail.com']);
const CUENTA_DE_PRUEBA = { email: 'juan@mail.com', password: 'clave1234' };

/** Demora de red simulada, para ver los estados de carga. */
const DEMORA_MS = 500;
const esperar = (ms = DEMORA_MS) => new Promise((listo) => setTimeout(listo, ms));

let contador = 0;
const id = () => `00000000-0000-4000-8000-${String(++contador).padStart(12, '0')}`;
const codigoCliente = () => `NF-${String(1000 + (contador % 9000)).padStart(4, '0')}-AB`;

function sesionPara(usuario: Usuario): SesionRespuesta {
  return { access_token: `simulado-acceso-${usuario.id}`, refresh_token: `simulado-renovacion-${usuario.id}`, usuario };
}

export async function iniciarSesionSimulado(datos: LoginEntrada): Promise<SesionRespuesta> {
  await esperar();
  if (datos.email !== CUENTA_DE_PRUEBA.email || datos.password !== CUENTA_DE_PRUEBA.password) {
    throw new ErrorApi('CREDENCIALES_INVALIDAS', MENSAJE_ERROR.CREDENCIALES_INVALIDAS, 401);
  }
  return sesionPara({
    id: id(),
    email: datos.email,
    role: 'alumno',
    firstname: 'Juan',
    lastname: 'Pérez',
    username: 'juan',
    avatar_url: null,
    client_code: 'NF-1234-AB',
    onboarding_completo: true,
  });
}

export async function registrarSimulado(datos: RegistroEntrada): Promise<SesionRespuesta> {
  await esperar();
  const campos: Record<string, string[]> = {};
  if (USUARIOS_EN_USO.has(datos.username)) campos.username = [MENSAJE_ERROR.USUARIO_EN_USO];
  if (EMAILS_EN_USO.has(datos.email)) campos.email = [MENSAJE_ERROR.EMAIL_EN_USO];
  if (campos.username) throw new ErrorApi('USUARIO_EN_USO', MENSAJE_ERROR.USUARIO_EN_USO, 409, campos);
  if (campos.email) throw new ErrorApi('EMAIL_EN_USO', MENSAJE_ERROR.EMAIL_EN_USO, 409, campos);

  USUARIOS_EN_USO.add(datos.username);
  EMAILS_EN_USO.add(datos.email);
  const esAlumno = datos.role === 'alumno';
  return sesionPara({
    id: id(),
    email: datos.email,
    role: datos.role,
    firstname: datos.firstname,
    lastname: datos.lastname,
    username: datos.username,
    avatar_url: null,
    client_code: esAlumno ? codigoCliente() : null,
    onboarding_completo: !esAlumno,
  });
}

export async function consultarDisponibilidadSimulado(consulta: DisponibilidadConsulta): Promise<DisponibilidadRespuesta> {
  await esperar(300);
  const respuesta: DisponibilidadRespuesta = {};
  if (consulta.username !== undefined) respuesta.username = !USUARIOS_EN_USO.has(consulta.username);
  if (consulta.email !== undefined) respuesta.email = !EMAILS_EN_USO.has(consulta.email);
  return respuesta;
}
