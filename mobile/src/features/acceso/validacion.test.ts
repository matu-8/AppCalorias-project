import { describe, expect, test } from '@jest/globals';
import { AYUDA_CONTRASENA, estadoLogin, estadoRegistro, type ValoresRegistro } from './validacion.ts';

const completo: ValoresRegistro = {
  role: 'alumno',
  firstname: 'Juan Pablo',
  lastname: 'Pérez',
  username: 'benja_v',
  email: 'benja@mail.com',
  password: 'clave1234',
};
const libres = { username: 'libre', email: 'libre' } as const;
const conValores = (cambios: Partial<ValoresRegistro>) => ({ ...completo, ...cambios });

describe('registro', () => {
  test('vacío y sin intentar enviar: no muestra errores, solo la ayuda de la contraseña', () => {
    const e = estadoRegistro({ ...completo, firstname: '', lastname: '', username: '', email: '', password: '' }, false, {
      username: 'desconocida',
      email: 'desconocida',
    });
    expect([e.firstname.ayuda, e.lastname.ayuda, e.username.ayuda, e.email.ayuda]).toEqual([undefined, undefined, undefined, undefined]);
    expect(e.password).toEqual({ ayuda: AYUDA_CONTRASENA, esError: false, correcto: false });
    expect(e.listo).toBe(false);
  });

  test('al intentar enviar vacío, cada campo dice qué falta', () => {
    const e = estadoRegistro({ ...completo, firstname: '', lastname: '', username: '', email: '', password: '' }, true, {
      username: 'desconocida',
      email: 'desconocida',
    });
    expect(e.firstname.ayuda).toBe('Ingresá tu nombre');
    expect(e.lastname.ayuda).toBe('Ingresá tu apellido');
    expect(e.username.esError).toBe(true);
    expect(e.email.esError).toBe(true);
    expect(e.password.ayuda).toBe('Contraseña corta');
  });

  test('todo válido y libre: tildes en todos los campos y listo para enviar', () => {
    const e = estadoRegistro(completo, false, libres);
    expect([e.firstname, e.lastname, e.username, e.email, e.password].every((c) => c.correcto)).toBe(true);
    expect(e.password.ayuda).toBe(AYUDA_CONTRASENA);
    expect(e.listo).toBe(true);
  });

  test('el nombre acepta dos palabras (contrato)', () => {
    expect(estadoRegistro(completo, false, libres).firstname.correcto).toBe(true);
  });

  test('usuario en uso: "Este usuario está en uso" y no se puede enviar', () => {
    const e = estadoRegistro(completo, false, { username: 'en_uso', email: 'libre' });
    expect(e.username).toEqual({ ayuda: 'Este usuario está en uso', esError: true, correcto: false });
    expect(e.listo).toBe(false);
  });

  test('email en uso: "Este email está en uso"', () => {
    expect(estadoRegistro(completo, false, { username: 'libre', email: 'en_uso' }).email.ayuda).toBe('Este email está en uso');
  });

  test('usuario de más de 20 caracteres: error de formato', () => {
    const e = estadoRegistro(conValores({ username: 'a'.repeat(21) }), false, libres);
    expect(e.username.ayuda).toBe('De 3 a 20 caracteres: letras, números, punto o guion bajo');
  });

  test('mientras se consulta la disponibilidad no hay tilde ni error', () => {
    const e = estadoRegistro(completo, false, { username: 'consultando', email: 'consultando' });
    expect(e.username).toEqual({ esError: false, correcto: false });
    expect(e.listo).toBe(true);
  });

  test('email con formato inválido: "Email inválido"', () => {
    expect(estadoRegistro(conValores({ email: 'benja@' }), false, libres).email.ayuda).toBe('Email inválido');
  });

  test('contraseña corta apenas se empieza a escribir', () => {
    const e = estadoRegistro(conValores({ password: 'abc' }), false, libres);
    expect(e.password).toEqual({ ayuda: 'Contraseña corta', esError: true, correcto: false });
  });

  test('el error del servidor (409) se muestra en su campo', () => {
    const e = estadoRegistro(completo, false, libres, { email: ['Este email está en uso'] });
    expect(e.email.ayuda).toBe('Este email está en uso');
    expect(e.listo).toBe(false);
  });
});

describe('login', () => {
  test('sin intentar enviar no muestra errores', () => {
    const e = estadoLogin({ email: 'juan@', password: '' }, false);
    expect(e.email.ayuda).toBeUndefined();
    expect(e.listo).toBe(false);
  });

  test('al intentar enviar: email inválido y contraseña vacía', () => {
    const e = estadoLogin({ email: 'juan@', password: '' }, true);
    expect(e.email.ayuda).toBe('Email inválido');
    expect(e.password.ayuda).toBe('Ingresá tu contraseña');
  });

  test('no muestra tildes: no da pistas sobre la cuenta', () => {
    const e = estadoLogin({ email: 'juan@mail.com', password: 'clave1234' }, true);
    expect(e.email.correcto).toBe(false);
    expect(e.listo).toBe(true);
  });
});
