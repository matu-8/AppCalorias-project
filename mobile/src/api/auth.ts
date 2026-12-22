// Autenticación: lo único que las pantallas llaman para entrar o crear una cuenta.
// Con EXPO_PUBLIC_API_SIMULADA=1 responde con datos de prueba (ver simulacion.ts); si no, usa el
// backend. Las dos formas devuelven lo mismo, así que las pantallas no cambian.
import {
  DisponibilidadRespuesta,
  RUTAS,
  SesionRespuesta,
  type DisponibilidadConsulta,
  type LoginEntrada,
  type RegistroEntrada,
  type Usuario,
} from '@appcalorias/shared';
import { api } from '../lib/api.ts';
import { aErrorApi } from '../lib/errores.ts';
import { sesion } from '../lib/sesion.ts';
import { consultarDisponibilidadSimulado, iniciarSesionSimulado, registrarSimulado } from './simulacion.ts';

export const API_SIMULADA = process.env.EXPO_PUBLIC_API_SIMULADA === '1';

async function pedir<T>(pedido: () => Promise<{ data: unknown }>, esquema: { parse(datos: unknown): T }): Promise<T> {
  try {
    const { data } = await pedido();
    return esquema.parse(data);
  } catch (error) {
    throw aErrorApi(error);
  }
}

/** Guarda los tokens y devuelve el usuario. */
async function abrirSesion(respuesta: SesionRespuesta): Promise<Usuario> {
  await sesion.guardar({ access_token: respuesta.access_token, refresh_token: respuesta.refresh_token });
  return respuesta.usuario;
}

export async function iniciarSesion(datos: LoginEntrada): Promise<Usuario> {
  const respuesta = API_SIMULADA
    ? await iniciarSesionSimulado(datos)
    : await pedir(() => api.post(RUTAS.login, datos), SesionRespuesta);
  return abrirSesion(respuesta);
}

export async function registrar(datos: RegistroEntrada): Promise<Usuario> {
  const respuesta = API_SIMULADA
    ? await registrarSimulado(datos)
    : await pedir(() => api.post(RUTAS.registro, datos), SesionRespuesta);
  return abrirSesion(respuesta);
}

export async function consultarDisponibilidad(consulta: DisponibilidadConsulta): Promise<DisponibilidadRespuesta> {
  if (API_SIMULADA) return consultarDisponibilidadSimulado(consulta);
  return pedir(() => api.get(RUTAS.disponibilidad, { params: consulta }), DisponibilidadRespuesta);
}

/** Cierra la sesión: avisa al backend (si responde) y borra los tokens del celular igual. */
export async function cerrarSesion(): Promise<void> {
  const tokens = await sesion.leer();
  if (tokens && !API_SIMULADA) {
    await api.post(RUTAS.logout, { refresh_token: tokens.refresh_token }).catch(() => undefined);
  }
  await sesion.borrar();
}
