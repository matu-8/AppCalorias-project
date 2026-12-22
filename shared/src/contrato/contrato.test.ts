import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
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
function errores(resultado: { success: boolean; error?: import('zod').ZodError }) {
  assert.equal(resultado.success, false, 'se esperaba que fallara');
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
    assert.equal(r.username, 'juan.perez');
    assert.equal(r.email, 'juan@mail.com');
  });

  test('contraseña de menos de 8 caracteres: "Contraseña corta"', () => {
    const c = errores(RegistroEntrada.safeParse({ ...registroValido, password: 'abc1234' }));
    assert.deepEqual(c.password, ['Contraseña corta']);
  });

  test('rechaza usuarios fuera del patrón de la base', () => {
    for (const username of ['ab', 'juan perez', 'juan-perez', 'a'.repeat(31)]) {
      const c = errores(RegistroEntrada.safeParse({ ...registroValido, username }));
      assert.ok(c.username, username);
    }
  });

  test('rechaza email inválido, nombre vacío y rol desconocido', () => {
    const c = errores(
      RegistroEntrada.safeParse({ ...registroValido, email: 'juan@', firstname: '  ', role: 'admin' }),
    );
    assert.deepEqual(c.email, ['Email inválido']);
    assert.deepEqual(c.firstname, ['Ingresá tu nombre']);
    assert.deepEqual(c.role, ['Elegí alumno o coach']);
  });
});

describe('login y disponibilidad', () => {
  test('el login no aplica la regla de largo de la contraseña', () => {
    assert.ok(LoginEntrada.safeParse({ email: 'juan@mail.com', password: 'x' }).success);
  });

  test('disponibilidad pide al menos un campo', () => {
    assert.equal(DisponibilidadConsulta.safeParse({}).success, false);
    assert.ok(DisponibilidadConsulta.safeParse({ username: 'juan.perez' }).success);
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
    assert.ok(OnboardingEntrada.safeParse(onboardingValido).success);
  });

  test('acepta el ejemplo del modo B: 98 → 92 kg al 0.5 %', () => {
    const r = OnboardingEntrada.safeParse({
      ...onboardingValido,
      objetivo: { modo: 'modo_b', peso_objetivo_kg: 92, ritmo_pct: 0.5 },
    });
    assert.ok(r.success);
  });

  test('sin sexo biológico no avanza (RN-41)', () => {
    const { sexo: _, ...sinSexo } = onboardingValido;
    const c = errores(OnboardingEntrada.safeParse(sinSexo));
    assert.deepEqual(c.sexo, ['Elegí tu sexo biológico']);
  });

  test('rechaza menores de 18 años (RN-04)', () => {
    const hace17 = `${new Date().getUTCFullYear() - 17}-01-01`;
    const c = errores(OnboardingEntrada.safeParse({ ...onboardingValido, fecha_nacimiento: hace17 }));
    assert.ok(c.fecha_nacimiento);
  });

  test('ritmos permitidos: bajar 0.5–1 %, subir 0.25–0.5 % (RN-08)', () => {
    const casos: [number, number, boolean][] = [
      [92, 0.5, true],
      [92, 1, true],
      [92, 0.25, false],
      [92, 1.2, false],
      [104, 0.25, true],
      [104, 0.5, true],
      [104, 0.75, false],
    ];
    for (const [peso_objetivo_kg, ritmo_pct, valido] of casos) {
      const r = OnboardingEntrada.safeParse({
        ...onboardingValido,
        objetivo: { modo: 'modo_b', peso_objetivo_kg, ritmo_pct },
      });
      assert.equal(r.success, valido, `${peso_objetivo_kg} kg al ${ritmo_pct} %`);
      if (!valido) assert.ok(errores(r)['objetivo.ritmo_pct']);
    }
  });

  test('modo B con el mismo peso pide elegir mantenimiento', () => {
    const c = errores(
      OnboardingEntrada.safeParse({
        ...onboardingValido,
        objetivo: { modo: 'modo_b', peso_objetivo_kg: 98, ritmo_pct: 0.5 },
      }),
    );
    assert.deepEqual(c['objetivo.peso_objetivo_kg'], ['Para mantener tu peso elegí Mantenimiento']);
  });

  test('rechaza niveles de actividad y objetivos que no existen', () => {
    const c = errores(
      OnboardingEntrada.safeParse({
        ...onboardingValido,
        nivel_actividad: 'atleta',
        objetivo: { modo: 'modo_a', tipo_dieta: 'deficit_extremo' },
      }),
    );
    assert.ok(c.nivel_actividad);
    assert.ok(c['objetivo.tipo_dieta']);
  });
});

describe('edadEnAnios', () => {
  test('cuenta si ya cumplió en el año', () => {
    assert.equal(edadEnAnios('1983-05-10', '2026-05-09'), 42);
    assert.equal(edadEnAnios('1983-05-10', '2026-05-10'), 43);
    assert.equal(edadEnAnios('2008-12-22', '2026-12-21'), 17);
    assert.equal(edadEnAnios('2008-12-21', '2026-12-21'), 18);
  });
});

describe('vínculo', () => {
  test('normaliza el código de cliente', () => {
    assert.equal(CrearVinculoEntrada.parse({ client_code: ' nf-1234-ab ' }).client_code, 'NF-1234-AB');
  });

  test('rechaza códigos con otro formato', () => {
    for (const client_code of ['NF-123-AB', 'NF-1234-A1', 'XX-1234-AB']) {
      assert.equal(CrearVinculoEntrada.safeParse({ client_code }).success, false, client_code);
    }
  });
});

describe('pesajes', () => {
  const pesaje = {
    client_sync_id: '6f1c2b1e-4a7d-4c55-9a3e-2b8f0d9e1a11',
    peso_kg: 97.4,
    registrado_at: '2026-12-21T08:15:00-03:00',
  };

  test('acepta un pesaje con fecha y zona', () => {
    assert.ok(CrearPesajeEntrada.safeParse(pesaje).success);
  });

  test('exige client_sync_id, peso positivo y fecha con zona', () => {
    const c = errores(
      CrearPesajeEntrada.safeParse({ client_sync_id: '123', peso_kg: 0, registrado_at: '2026-12-21' }),
    );
    assert.ok(c.client_sync_id);
    assert.ok(c.peso_kg);
    assert.ok(c.registrado_at);
  });

  test('el rango de fechas tiene que estar en orden', () => {
    assert.equal(ListarPesajesConsulta.safeParse({ desde: '2026-12-21', hasta: '2026-12-01' }).success, false);
    assert.ok(ListarPesajesConsulta.safeParse({ desde: '2026-12-01' }).success);
  });
});

describe('errores y rutas', () => {
  test('errorDeValidacion respeta el formato único', () => {
    const r = RegistroEntrada.safeParse({});
    const cuerpo = errorDeValidacion(r.error!);
    assert.ok(RespuestaError.safeParse(cuerpo).success);
    assert.equal(cuerpo.error.codigo, 'VALIDACION');
    assert.equal(ESTADO_HTTP[cuerpo.error.codigo], 400);
  });

  test('rellenarRuta reemplaza los parámetros', () => {
    assert.equal(rellenarRuta(RUTAS.pesaje, { alumno_id: 'a1', pesaje_id: 'p2' }), '/alumnos/a1/pesajes/p2');
    assert.throws(() => rellenarRuta(RUTAS.pesajes));
  });
});
