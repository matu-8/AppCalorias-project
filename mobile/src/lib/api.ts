// Cliente HTTP de la app. Hace tres cosas para que las pantallas no se ocupen:
// 1. Agrega el token de acceso a cada pedido.
// 2. Si el backend responde TOKEN_VENCIDO, renueva los tokens y repite el pedido una vez.
//    Si llegan varios vencidos a la vez, renueva una sola vez y todos esperan esa renovación.
//    Si la renovación falla, borra la sesión y avisa para volver al login.
// 3. Convierte cualquier error en un ErrorApi con el formato del contrato.
import { PREFIJO_API, RUTAS, TokensRespuesta } from '@appcalorias/shared';
import axios, { type AxiosAdapter, type AxiosInstance, type InternalAxiosRequestConfig } from 'axios';
import { aErrorApi, ErrorApi } from './errores.ts';
import { sesion as sesionDelCelular, type AlmacenSesion } from './sesion.ts';

export interface OpcionesCliente {
  /** Dirección del backend sin el prefijo, por ejemplo http://192.168.0.10:3000. */
  urlBackend: string;
  sesion: AlmacenSesion;
  /** Se llama cuando la sesión ya no se puede renovar. */
  alCerrarSesion?: () => void;
  /** Solo para tests: reemplaza la red. */
  adaptador?: AxiosAdapter;
}

const RUTAS_SIN_TOKEN: readonly string[] = [RUTAS.registro, RUTAS.login, RUTAS.refresh, RUTAS.logout, RUTAS.disponibilidad];

export function crearClienteApi({ urlBackend, sesion, alCerrarSesion, adaptador }: OpcionesCliente): AxiosInstance {
  const baseURL = urlBackend.replace(/\/+$/, '') + PREFIJO_API;
  const cliente = axios.create({ baseURL, timeout: 15_000, adapter: adaptador });
  // Instancia aparte, sin interceptores, para que la renovación no se renueve a sí misma.
  const clienteRenovacion = axios.create({ baseURL, timeout: 15_000, adapter: adaptador });

  const reintentados = new WeakSet<InternalAxiosRequestConfig>();
  let renovacionEnCurso: Promise<string> | null = null;

  function renovar(): Promise<string> {
    renovacionEnCurso ??= (async () => {
      const tokens = await sesion.leer();
      if (!tokens) throw new ErrorApi('NO_AUTENTICADO', 'Iniciá sesión para continuar', 401);
      const respuesta = await clienteRenovacion.post(RUTAS.refresh, { refresh_token: tokens.refresh_token });
      const nuevos = TokensRespuesta.parse(respuesta.data);
      await sesion.guardar(nuevos);
      return nuevos.access_token;
    })().finally(() => {
      renovacionEnCurso = null;
    });
    return renovacionEnCurso;
  }

  cliente.interceptors.request.use(async (config) => {
    if (!RUTAS_SIN_TOKEN.includes(config.url ?? '')) {
      const tokens = await sesion.leer();
      if (tokens) config.headers.set('Authorization', `Bearer ${tokens.access_token}`);
    }
    return config;
  });

  cliente.interceptors.response.use(undefined, async (error: unknown) => {
    const errorApi = aErrorApi(error);
    const config = axios.isAxiosError(error) ? error.config : undefined;

    if (errorApi.codigo !== 'TOKEN_VENCIDO' || !config || reintentados.has(config)) throw errorApi;

    reintentados.add(config);
    let accessToken: string;
    try {
      accessToken = await renovar();
    } catch {
      await sesion.borrar();
      alCerrarSesion?.();
      throw new ErrorApi('NO_AUTENTICADO', 'Tu sesión venció. Iniciá sesión de nuevo', 401);
    }
    config.headers.set('Authorization', `Bearer ${accessToken}`);
    return cliente.request(config);
  });

  return cliente;
}

// --- Cliente de la app ---------------------------------------------------

const escuchasCierre = new Set<() => void>();

/** Para volver al login cuando la sesión vence del todo. Devuelve la función para dejar de escuchar. */
export function escucharCierreDeSesion(escucha: () => void): () => void {
  escuchasCierre.add(escucha);
  return () => escuchasCierre.delete(escucha);
}

export const api = crearClienteApi({
  urlBackend: process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3000',
  sesion: sesionDelCelular,
  alCerrarSesion: () => escuchasCierre.forEach((escucha) => escucha()),
});
