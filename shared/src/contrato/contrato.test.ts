import { describe, expect, test } from '@jest/globals';
import type { ZodError } from 'zod';
import {
  CrearPesajeEntrada,
  CrearVinculoEntrada,
  DisponibilidadConsulta,
  edadEnAnios,
  errorDeValidacion,
  ESTADO_HTTP,
  ListarPesajesConsulta,
  LoginEntrada,
  OnboardingEntrada,
  RegistroEntrada,
  rellenarRuta,
  RespuestaError,
  RUTAS,
} from './index.ts';

/** Mensajes de error de un parseo fallido, agrupados por campo. */
function errores(resultado: { success: boolean; error?: ZodError }) {
  expect(resultado.success).toBe(false);
  return errorDeValidacion(resultado.error!).error.campos ?? {};
}

const registroValido = {
  firstname: 'Juan',
  lastname: 'Pérez',
  username: 'juan.perez',
  email: 'juan@mail.com',
  password: 'clave1234',
  role: 'alumno',
};

describe('registro', () => {
  test('acepta un registro válido y normaliza usuario y email', () => {
    const r = RegistroEntrada.parse({ ...registroValido, username: ' Juan.Perez ', email: ' Juan@Mail.COM ' });
    expect(r.username).toBe('juan.perez');
    expect(r.email).toBe('juan@mail.com');
  });

  test('contraseña de menos de 8 caracteres: "Contraseña corta"', () => {
    const c = errores(RegistroEntrada.safeParse({ ...registroValido, password: 'abc1234' }));
    expect(c.password).toEqual(['Contraseña corta']);
  });

  test.each(['ab', 'juan perez', 'juan-perez', 'a'.repeat(21)])(
    'rechaza el usuario "%s", fuera del patrón de la base',
    (username) => {
      const c = errores(RegistroEntrada.safeParse({ ...registroValido, username }));
      expect(c.username).toBeDefined();
    },
  );

  test('rechaza email inválido, nombre vacío y rol desconocido', () => {
    const c = errores(
      RegistroEntrada.safeParse({ ...registroValido, email: 'juan@', firstname: '  ', role: 'admin' }),
    );
    expect(c.email).toEqual(['Email inválido']);
    expect(c.firstname).toEqual(['Ingresá tu nombre']);
    expect(c.role).toEqual(['Elegí alumno o coach']);
  });
});

describe('login y disponibilidad', () => {
  test('el login no aplica la regla de largo de la contraseña', () => {
    expect(LoginEntrada.safeParse({ email: 'juan@mail.com', password: 'x' }).success).toBe(true);
  });

  test('disponibilidad pide al menos un campo', () => {
    expect(DisponibilidadConsulta.safeParse({}).success).toBe(false);
    expect(DisponibilidadConsulta.safeParse({ username: 'juan.perez' }).success).toBe(true);
  });
});

const onboardingValido = {
  sexo: 'M',
  fecha_nacimiento: '1983-05-10',
  altura_cm: 187,
  peso_kg: 98,
  nivel_actividad: 'moderado',
  objetivo: { modo: 'modo_a', tipo_dieta: 'deficit_moderado' },
  zona_horaria: 'America/Argentina/Buenos_Aires',
  client_sync_id: '6f1c2b1e-4a7d-4c55-9a3e-2b8f0d9e1a11',
};

describe('onboarding', () => {
  test('acepta el modo A', () => {
    expect(OnboardingEntrada.safeParse(onboardingValido).success).toBe(true);
  });

  test('acepta el ejemplo del modo B: 98 → 92 kg al 0.5 %', () => {
    const r = OnboardingEntrada.safeParse({
      ...onboardingValido,
      objetivo: { modo: 'modo_b', peso_objetivo_kg: 92, ritmo_pct: 0.5 },
    });
    expect(r.success).toBe(true);
  });

  test('sin sexo biológico no avanza (RN-41)', () => {
    const { sexo: _, ...sinSexo } = onboardingValido;
    const c = errores(OnboardingEntrada.safeParse(sinSexo));
    expect(c.sexo).toEqual(['Elegí tu sexo biológico']);
  });

  test('rechaza menores de 18 años (RN-04)', () => {
    const hace17 = `${new Date().getUTCFullYear() - 17}-01-01`;
    const c = errores(OnboardingEntrada.safeParse({ ...onboardingValido, fecha_nacimiento: hace17 }));
    expect(c.fecha_nacimiento).toBeDefined();
  });

  test.each([
    [92, 0.5, true],
    [92, 1, true],
    [92, 0.25, false],
    [92, 1.2, false],
    [104, 0.25, true],
    [104, 0.5, true],
    [104, 0.75, false],
  ])('ritmos permitidos (RN-08): de 98 a %d kg al %d %% → válido: %s', (peso_objetivo_kg, ritmo_pct, valido) => {
    const r = OnboardingEntrada.safeParse({
      ...onboardingValido,
      objetivo: { modo: 'modo_b', peso_objetivo_kg, ritmo_pct },
    });
    expect(r.success).toBe(valido);
    if (!valido) expect(errores(r)['objetivo.ritmo_pct']).toBeDefined();
  });

  test('modo B con el mismo peso pide elegir mantenimiento', () => {
    const c = errores(
      OnboardingEntrada.safeParse({
        ...onboardingValido,
        objetivo: { modo: 'modo_b', peso_objetivo_kg: 98, ritmo_pct: 0.5 },
      }),
    );
    expect(c['objetivo.peso_objetivo_kg']).toEqual(['Para mantener tu peso elegí Mantenimiento']);
  });

  test('rechaza niveles de actividad y objetivos que no existen', () => {
    const c = errores(
      OnboardingEntrada.safeParse({
        ...onboardingValido,
        nivel_actividad: 'atleta',
        objetivo: { modo: 'modo_a', tipo_dieta: 'deficit_extremo' },
      }),
    );
    expect(c.nivel_actividad).toBeDefined();
    expect(c['objetivo.tipo_dieta']).toBeDefined();
  });
});

describe('edadEnAnios', () => {
  test('cuenta si ya cumplió en el año', () => {
    expect(edadEnAnios('1983-05-10', '2026-05-09')).toBe(42);
    expect(edadEnAnios('1983-05-10', '2026-05-10')).toBe(43);
    expect(edadEnAnios('2008-12-22', '2026-12-21')).toBe(17);
    expect(edadEnAnios('2008-12-21', '2026-12-21')).toBe(18);
  });
});

describe('vínculo', () => {
  test('normaliza el código de cliente', () => {
    expect(CrearVinculoEntrada.parse({ client_code: ' nf-1234-ab ' }).client_code).toBe('NF-1234-AB');
  });

  test.each(['NF-123-AB', 'NF-1234-A1', 'XX-1234-AB'])('rechaza el código "%s"', (client_code) => {
    expect(CrearVinculoEntrada.safeParse({ client_code }).success).toBe(false);
  });
});

describe('pesajes', () => {
  const pesaje = {
    client_sync_id: '6f1c2b1e-4a7d-4c55-9a3e-2b8f0d9e1a11',
    peso_kg: 97.4,
    registrado_at: '2026-12-21T08:15:00-03:00',
  };

  test('acepta un pesaje con fecha y zona', () => {
    expect(CrearPesajeEntrada.safeParse(pesaje).success).toBe(true);
  });

  test('exige client_sync_id, peso positivo y fecha con zona', () => {
    const c = errores(
      CrearPesajeEntrada.safeParse({ client_sync_id: '123', peso_kg: 0, registrado_at: '2026-12-21' }),
    );
    expect(c.client_sync_id).toBeDefined();
    expect(c.peso_kg).toBeDefined();
    expect(c.registrado_at).toBeDefined();
  });

  test('el rango de fechas tiene que estar en orden', () => {
    expect(ListarPesajesConsulta.safeParse({ desde: '2026-12-21', hasta: '2026-12-01' }).success).toBe(false);
    expect(ListarPesajesConsulta.safeParse({ desde: '2026-12-01' }).success).toBe(true);
  });
});

describe('errores y rutas', () => {
  test('errorDeValidacion respeta el formato único', () => {
    const r = RegistroEntrada.safeParse({});
    const cuerpo = errorDeValidacion(r.error!);
    expect(RespuestaError.safeParse(cuerpo).success).toBe(true);
    expect(cuerpo.error.codigo).toBe('VALIDACION');
    expect(ESTADO_HTTP[cuerpo.error.codigo]).toBe(400);
  });

  test('rellenarRuta reemplaza los parámetros', () => {
    expect(rellenarRuta(RUTAS.pesaje, { alumno_id: 'a1', pesaje_id: 'p2' })).toBe('/alumnos/a1/pesajes/p2');
    expect(() => rellenarRuta(RUTAS.pesajes)).toThrow();
  });
});
