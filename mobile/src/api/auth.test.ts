import { describe, expect, jest, test } from '@jest/globals';
import type { SesionRespuesta } from '@appcalorias/shared';
import { api } from '../lib/api.ts';
import { sesion } from '../lib/sesion.ts';
import { iniciarSesion, registrar } from './auth.ts';

jest.mock('../lib/sesion.ts', () => ({ sesion: { leer: jest.fn(), guardar: jest.fn(), borrar: jest.fn() } }));
jest.mock('../lib/api.ts', () => ({ api: { post: jest.fn(), get: jest.fn() } }));

const respuesta: SesionRespuesta = {
  access_token: 'acceso',
  refresh_token: 'renovacion',
  usuario: {
    id: '6f1c2b1e-4a7d-4c55-9a3e-2b8f0d9e1a11',
    email: 'juan@mail.com',
    role: 'alumno',
    firstname: 'Juan',
    lastname: 'Pérez',
    username: 'juan',
    avatar_url: null,
    client_code: 'NF-1234-AB',
    onboarding_completo: false,
  },
};

describe('sesión con el backend', () => {
  test('un login correcto guarda los tokens y devuelve el usuario', async () => {
    jest.mocked(api.post).mockResolvedValueOnce({ data: respuesta });
    const usuario = await iniciarSesion({ email: 'juan@mail.com', password: 'clave1234' });
    expect(api.post).toHaveBeenCalledWith('/auth/login', { email: 'juan@mail.com', password: 'clave1234' });
    expect(sesion.guardar).toHaveBeenCalledWith({ access_token: 'acceso', refresh_token: 'renovacion' });
    expect(usuario).toEqual(respuesta.usuario);
  });

  test('una respuesta que no sigue el contrato no guarda nada y da INTERNO', async () => {
    jest.mocked(sesion.guardar).mockClear();
    jest.mocked(api.post).mockResolvedValueOnce({ data: { token: 'formato-viejo' } });
    await expect(registrar({ role: 'alumno', firstname: 'A', lastname: 'B', username: 'abc', email: 'a@b.com', password: 'clave1234' })).rejects.toMatchObject({
      codigo: 'INTERNO',
    });
    expect(sesion.guardar).not.toHaveBeenCalled();
  });
});
