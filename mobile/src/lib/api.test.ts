import { describe, expect, jest, test } from '@jest/globals';
import type { TokensRespuesta } from '@appcalorias/shared';
import { AxiosError, type AxiosAdapter, type AxiosResponse, type InternalAxiosRequestConfig } from 'axios';
import { crearClienteApi } from './api.ts';
import { ErrorApi } from './errores.ts';
import { deberiaReintentar } from './query.ts';
import type { AlmacenSesion } from './sesion.ts';

/** Sesión en memoria, en lugar de secure-store. */
function sesionDePrueba(inicial: TokensRespuesta | null) {
  let tokens = inicial;
  const almacen: AlmacenSesion = {
    leer: async () => tokens,
    guardar: async (nuevos) => {
      tokens = nuevos;
    },
    borrar: async () => {
      tokens = null;
    },
  };
  return { almacen, actual: () => tokens };
}

function respuesta(config: InternalAxiosRequestConfig, status: number, data: unknown): AxiosResponse {
  const r: AxiosResponse = { data, status, statusText: '', headers: {}, config };
  if (status >= 400) throw new AxiosError(`Error ${status}`, AxiosError.ERR_BAD_REQUEST, config, null, r);
  return r;
}

const error = (codigo: string, mensaje = codigo, campos?: Record<string, string[]>) => ({
  error: campos ? { codigo, mensaje, campos } : { codigo, mensaje },
});

/**
 * Backend simulado: acepta solo el token de acceso `vigente`; el de renovación `r1` da `vigente`
 * una vez. Cuenta cuántas renovaciones recibe.
 */
function backendSimulado({ renovacionFalla = false } = {}) {
  const estado = { renovaciones: 0, pedidos: [] as { url?: string; auth?: string }[] };
  const adaptador: AxiosAdapter = async (config) => {
    const auth = config.headers.get('Authorization') as string | undefined;
    estado.pedidos.push({ url: config.url, auth });
    if (config.url === '/auth/refresh') {
      estado.renovaciones++;
      await new Promise((r) => setTimeout(r, 10));
      if (renovacionFalla) return respuesta(config, 401, error('NO_AUTENTICADO'));
      return respuesta(config, 200, { access_token: 'vigente', refresh_token: 'r2' });
    }
    if (config.url === '/yo') {
      if (auth !== 'Bearer vigente') return respuesta(config, 401, error('TOKEN_VENCIDO', 'Tu sesión venció'));
      return respuesta(config, 200, { ok: true });
    }
    if (config.url === '/auth/registro') {
      return respuesta(config, 409, error('EMAIL_EN_USO', 'Este email está en uso', { email: ['Este email está en uso'] }));
    }
    return respuesta(config, 500, '<html>Error</html>');
  };
  return { adaptador, estado };
}

function cliente(tokens: TokensRespuesta | null, opciones?: { renovacionFalla?: boolean }) {
  const s = sesionDePrueba(tokens);
  const b = backendSimulado(opciones);
  const alCerrarSesion = jest.fn();
  const api = crearClienteApi({ urlBackend: 'http://backend:3000/', sesion: s.almacen, alCerrarSesion, adaptador: b.adaptador });
  return { api, sesion: s, backend: b.estado, alCerrarSesion };
}

describe('token de acceso', () => {
  test('agrega Authorization con el token guardado y usa el prefijo /api/v1', async () => {
    const { api, backend } = cliente({ access_token: 'vigente', refresh_token: 'r1' });
    await api.get('/yo');
    expect(backend.pedidos).toEqual([{ url: '/yo', auth: 'Bearer vigente' }]);
    expect(api.defaults.baseURL).toBe('http://backend:3000/api/v1');
  });

  test('registro y login no mandan el token', async () => {
    const { api, backend } = cliente({ access_token: 'vigente', refresh_token: 'r1' });
    await expect(api.post('/auth/registro', {})).rejects.toBeInstanceOf(ErrorApi);
    expect(backend.pedidos[0]?.auth).toBeUndefined();
  });
});

describe('renovación del token', () => {
  test('con TOKEN_VENCIDO renueva, guarda los tokens nuevos y repite el pedido', async () => {
    const { api, sesion, backend } = cliente({ access_token: 'viejo', refresh_token: 'r1' });
    const r = await api.get('/yo');
    expect(r.data).toEqual({ ok: true });
    expect(backend.renovaciones).toBe(1);
    expect(sesion.actual()).toEqual({ access_token: 'vigente', refresh_token: 'r2' });
  });

  test('tres pedidos vencidos a la vez hacen una sola renovación', async () => {
    const { api, backend } = cliente({ access_token: 'viejo', refresh_token: 'r1' });
    const respuestas = await Promise.all([api.get('/yo'), api.get('/yo'), api.get('/yo')]);
    expect(respuestas.map((r) => r.data)).toEqual([{ ok: true }, { ok: true }, { ok: true }]);
    expect(backend.renovaciones).toBe(1);
  });

  test('si la renovación falla, borra la sesión, avisa una vez y responde NO_AUTENTICADO', async () => {
    const { api, sesion, alCerrarSesion } = cliente({ access_token: 'viejo', refresh_token: 'vencido' }, { renovacionFalla: true });
    const e = await api.get('/yo').catch((err: unknown) => err);
    expect(e).toBeInstanceOf(ErrorApi);
    expect((e as ErrorApi).codigo).toBe('NO_AUTENTICADO');
    expect(sesion.actual()).toBeNull();
    expect(alCerrarSesion).toHaveBeenCalledTimes(1);
  });

  test('sin sesión guardada no intenta renovar: cierra la sesión', async () => {
    const { api, backend, alCerrarSesion } = cliente(null);
    await expect(api.get('/yo')).rejects.toMatchObject({ codigo: 'NO_AUTENTICADO' });
    expect(backend.renovaciones).toBe(0);
    expect(alCerrarSesion).toHaveBeenCalledTimes(1);
  });
});

describe('errores con el formato del contrato', () => {
  test('un 409 del contrato llega con su código, mensaje y campos', async () => {
    const { api } = cliente(null);
    const e = (await api.post('/auth/registro', {}).catch((err: unknown) => err)) as ErrorApi;
    expect(e.codigo).toBe('EMAIL_EN_USO');
    expect(e.message).toBe('Este email está en uso');
    expect(e.campos).toEqual({ email: ['Este email está en uso'] });
    expect(e.esDelPedido).toBe(true);
  });

  test('una respuesta que no sigue el contrato se informa como INTERNO', async () => {
    const { api } = cliente(null);
    await expect(api.get('/otra')).rejects.toMatchObject({ codigo: 'INTERNO', estado: 500 });
  });

  test('sin respuesta del servidor es SIN_CONEXION', async () => {
    const api = crearClienteApi({
      urlBackend: 'http://backend:3000',
      sesion: sesionDePrueba(null).almacen,
      adaptador: async (config) => {
        throw new AxiosError('Network Error', AxiosError.ERR_NETWORK, config);
      },
    });
    await expect(api.get('/auth/disponibilidad')).rejects.toMatchObject({ codigo: 'SIN_CONEXION', estado: null });
  });
});

describe('reintentos de React Query', () => {
  test('no reintenta errores del pedido; los del servidor, hasta 2 veces', () => {
    expect(deberiaReintentar(0, new ErrorApi('EMAIL_EN_USO', 'x', 409))).toBe(false);
    expect(deberiaReintentar(0, new ErrorApi('INTERNO', 'x', 500))).toBe(true);
    expect(deberiaReintentar(1, new ErrorApi('SIN_CONEXION', 'x'))).toBe(true);
    expect(deberiaReintentar(2, new ErrorApi('INTERNO', 'x', 500))).toBe(false);
  });
});
