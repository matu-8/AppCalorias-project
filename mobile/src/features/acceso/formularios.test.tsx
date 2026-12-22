import { beforeEach, describe, expect, jest, test } from '@jest/globals';
import type { Usuario } from '@appcalorias/shared';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import type { ReactElement } from 'react';
import * as auth from '../../api/auth.ts';
import * as simulacion from '../../api/simulacion.ts';
import { FormularioLogin } from './FormularioLogin.tsx';
import { FormularioRegistro } from './FormularioRegistro.tsx';

// La API de autenticación responde con la simulación del contrato (sin red ni tokens reales).
jest.mock('../../api/auth.ts', () => ({
  iniciarSesion: jest.fn(),
  registrar: jest.fn(),
  consultarDisponibilidad: jest.fn(),
}));
const api = jest.mocked(auth);

beforeEach(() => {
  jest.clearAllMocks();
  api.iniciarSesion.mockImplementation(async (datos) => (await simulacion.iniciarSesionSimulado(datos)).usuario);
  api.registrar.mockImplementation(async (datos) => (await simulacion.registrarSimulado(datos)).usuario);
  api.consultarDisponibilidad.mockImplementation((c) => simulacion.consultarDisponibilidadSimulado(c));
});

async function renderizar(elemento: ReactElement) {
  const cliente = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity }, mutations: { retry: false, gcTime: Infinity } } });
  return render(<QueryClientProvider client={cliente}>{elemento}</QueryClientProvider>);
}

const ESPERA = { timeout: 3000 };

describe('registro', () => {
  const props = () => ({ visible: true, onIrALogin: jest.fn(), onSesionIniciada: jest.fn<(u: Usuario) => void>() });

  test('un usuario en uso muestra "Este usuario está en uso"', async () => {
    await renderizar(<FormularioRegistro {...props()} />);
    await fireEvent.changeText(screen.getByTestId('registro-usuario'), 'juan');
    expect(await screen.findByText('Este usuario está en uso', {}, ESPERA)).toBeTruthy();
    expect(screen.queryByTestId('registro-usuario-tilde')).toBeNull();
  });

  test('un usuario libre muestra la tilde', async () => {
    await renderizar(<FormularioRegistro {...props()} />);
    await fireEvent.changeText(screen.getByTestId('registro-usuario'), 'benja_v');
    expect(await screen.findByTestId('registro-usuario-tilde', {}, ESPERA)).toBeTruthy();
    expect(api.consultarDisponibilidad).toHaveBeenCalledWith({ username: 'benja_v' });
  });

  test('la contraseña corta muestra "Contraseña corta"', async () => {
    await renderizar(<FormularioRegistro {...props()} />);
    expect(screen.getByText('Mínimo 8 caracteres')).toBeTruthy();
    await fireEvent.changeText(screen.getByTestId('registro-contrasena'), 'abc');
    expect(screen.getByText('Contraseña corta')).toBeTruthy();
  });

  test('con errores no envía y marca lo que falta', async () => {
    const p = props();
    await renderizar(<FormularioRegistro {...p} />);
    await fireEvent.press(screen.getByTestId('registro-enviar'));
    expect(screen.getByText('Ingresá tu nombre')).toBeTruthy();
    expect(screen.getByText('Ingresá tu apellido')).toBeTruthy();
    expect(screen.getByText('Contraseña corta')).toBeTruthy();
    expect(api.registrar).not.toHaveBeenCalled();
  });

  test('completo y libre: crea la cuenta con los datos normalizados', async () => {
    const p = props();
    await renderizar(<FormularioRegistro {...p} />);
    await fireEvent.press(screen.getByTestId('registro-tipo-coach'));
    await fireEvent.changeText(screen.getByTestId('registro-nombre'), 'Juan Pablo');
    await fireEvent.changeText(screen.getByTestId('registro-apellido'), 'Pérez');
    await fireEvent.changeText(screen.getByTestId('registro-usuario'), 'Nuevo.Coach');
    await fireEvent.changeText(screen.getByTestId('registro-email'), ' Nuevo@Mail.com ');
    await fireEvent.changeText(screen.getByTestId('registro-contrasena'), 'clave1234');
    await screen.findByTestId('registro-usuario-tilde', {}, ESPERA);
    await screen.findByTestId('registro-email-tilde', {}, ESPERA);

    await fireEvent.press(screen.getByTestId('registro-enviar'));
    await waitFor(() => expect(p.onSesionIniciada).toHaveBeenCalled(), ESPERA);
    expect(api.registrar.mock.calls[0]?.[0]).toEqual({
      role: 'coach',
      firstname: 'Juan Pablo',
      lastname: 'Pérez',
      username: 'nuevo.coach',
      email: 'nuevo@mail.com',
      password: 'clave1234',
    });
  });
});

describe('login', () => {
  const props = () => ({ visible: true, onIrARegistro: jest.fn(), onSesionIniciada: jest.fn<(u: Usuario) => void>() });

  test('credenciales incorrectas muestran "Email o contraseña incorrectos"', async () => {
    const p = props();
    await renderizar(<FormularioLogin {...p} />);
    await fireEvent.changeText(screen.getByTestId('login-email'), 'juan@mail.com');
    await fireEvent.changeText(screen.getByTestId('login-contrasena'), 'otra-clave');
    await fireEvent.press(screen.getByTestId('login-enviar'));
    expect(await screen.findByText('Email o contraseña incorrectos', {}, ESPERA)).toBeTruthy();
    expect(p.onSesionIniciada).not.toHaveBeenCalled();
  });

  test('credenciales correctas inician sesión', async () => {
    const p = props();
    await renderizar(<FormularioLogin {...p} />);
    await fireEvent.changeText(screen.getByTestId('login-email'), 'Juan@Mail.com');
    await fireEvent.changeText(screen.getByTestId('login-contrasena'), 'clave1234');
    await fireEvent.press(screen.getByTestId('login-enviar'));
    await waitFor(() => expect(p.onSesionIniciada).toHaveBeenCalled(), ESPERA);
    expect(api.iniciarSesion).toHaveBeenCalledWith({ email: 'juan@mail.com', password: 'clave1234' });
  });

  test('"Registrate" pide ir al registro', async () => {
    const p = props();
    await renderizar(<FormularioLogin {...p} />);
    await fireEvent.press(screen.getByTestId('ir-a-registro'));
    expect(p.onIrARegistro).toHaveBeenCalledTimes(1);
  });
});
