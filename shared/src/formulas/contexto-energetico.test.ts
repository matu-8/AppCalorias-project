// Casos de "Fórmulas de cálculo nutricional" 2.9 y 3.1, y los cálculos de "Recálculo del contexto
// energético" 8 (solo la parte de fórmulas; los límites de cada ajuste van con #24).
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import {
  calcularBmr,
  calcularCaloriasObjetivo,
  calcularContextoEnergetico,
  calcularGastoDiario,
  calcularGastoEntrenamientoDiario,
  calcularMacros,
  calcularNeat,
  calcularPisoCalorico,
  calcularTopeDeficit,
  ritmoPermitido,
  sumarDias,
  type EntradaContexto,
} from './contexto-energetico.ts';

/** Compara redondeando a `decimales`, como los muestra la documentación. */
function igual(real: number | null, esperado: number, decimales = 1) {
  assert.notEqual(real, null);
  const f = 10 ** decimales;
  assert.equal(Math.round(real! * f) / f, esperado);
}

// Ejemplo de 2.9: hombre, 98 kg, 187 cm, 43 años, 5000 pasos, MET 5, 1.5 h × 5 sesiones.
const ejemplo: EntradaContexto = {
  sexo: 'M',
  peso_kg: 98,
  altura_cm: 187,
  edad: 43,
  actividad: { tipo: 'detalle', pasos_diarios: 5000, entrenamiento: { met: 5, horas_por_sesion: 1.5, sesiones_semana: 5 } },
  objetivo: { modo: 'modo_a', tipo_dieta: 'deficit_moderado' },
  hoy: '2026-01-01',
};

describe('2.9 ejemplo para tests', () => {
  test('BMR 1938.75', () => {
    assert.equal(calcularBmr(ejemplo), 1938.75);
  });

  test('NEAT 200, gasto por sesión 588, entreno diario 420', () => {
    assert.equal(calcularNeat(5000), 200);
    assert.equal(calcularGastoEntrenamientoDiario(98, { met: 5, horas_por_sesion: 1.5, sesiones_semana: 1 }) * 7, 588);
    assert.equal(calcularGastoEntrenamientoDiario(98, { met: 5, horas_por_sesion: 1.5, sesiones_semana: 5 }), 420);
  });

  test('TDEE_base 2558.75 y TDEE 2814.6', () => {
    const g = calcularGastoDiario(ejemplo, ejemplo.actividad);
    igual(g.tdee_estimado - g.tef, 2558.75, 2);
    igual(g.tdee_estimado, 2814.6);
  });

  test('MET por defecto 5', () => {
    assert.equal(calcularGastoEntrenamientoDiario(98, { horas_por_sesion: 1.5, sesiones_semana: 5 }), 420);
  });

  test('modo A, déficit moderado: 2314.6 kcal', () => {
    const c = calcularContextoEnergetico(ejemplo);
    igual(c.calorias_objetivo, 2314.6);
    assert.equal(c.ajuste_calorico, -500);
    assert.deepEqual(c.avisos, []);
    assert.equal(c.fecha_estimada, null);
  });

  test('modo B, 98 → 92 kg al 0.5 %: −539 kcal/día, 2275.6 kcal y 86 días', () => {
    const c = calcularContextoEnergetico({
      ...ejemplo,
      objetivo: { modo: 'modo_b', peso_objetivo_kg: 92, ritmo_pct: 0.5 },
    });
    igual(c.ajuste_calorico, -539, 6);
    igual(c.calorias_objetivo, 2275.6);
    igual(c.dias_estimados, 85.7);
    assert.equal(c.fecha_estimada, sumarDias('2026-01-01', 86));
    assert.deepEqual(c.avisos, []);
  });

  test('tope 703.7: el ajuste del modo B pasa', () => {
    igual(calcularTopeDeficit(2814.625), 703.7);
  });

  test('piso calórico max(1938.75, 1500) = 1938.75: pasa', () => {
    assert.equal(calcularPisoCalorico('M', 1938.75), 1938.75);
  });
});

describe('3.1 reparto de macros', () => {
  test('2314.6 kcal: 144.7 g de proteína, 38.6 g de grasa y 347.2 g de carbohidratos', () => {
    const m = calcularMacros(2314.6);
    igual(m.g_proteinas, 144.7);
    igual(m.g_grasas, 38.6);
    igual(m.g_carbos, 347.2);
  });
});

describe('Recálculo 8: mismas fórmulas con otros datos', () => {
  test('tendencia 95.5 kg: BMR 1913.75, TDEE 2775.3, 2275.3 kcal', () => {
    const c = calcularContextoEnergetico({ ...ejemplo, peso_kg: 95.5 });
    assert.equal(c.bmr, 1913.75);
    igual(c.tdee_final, 2775.3);
    igual(c.calorias_objetivo, 2275.3);
  });

  test('tendencia 92 kg: BMR 1878.75, TDEE 2720.3, 2220.3 kcal', () => {
    const c = calcularContextoEnergetico({ ...ejemplo, peso_kg: 92 });
    assert.equal(c.bmr, 1878.75);
    igual(c.tdee_final, 2720.3);
    igual(c.calorias_objetivo, 2220.3);
  });

  test('deja de entrenar: TDEE 2352.6; −500 daría 1852.6, pero el piso lo sube a 1938.75', () => {
    // Recálculo 8 dice "propuesta 1852.6 kcal", pero queda debajo del piso max(BMR, 1500) = 1938.75,
    // que 2.8 aplica también en el modo A. El resultado final de ese ejemplo (2114.6) no cambia.
    const c = calcularContextoEnergetico({
      ...ejemplo,
      actividad: { tipo: 'detalle', pasos_diarios: 5000, entrenamiento: { horas_por_sesion: 0, sesiones_semana: 0 } },
    });
    igual(c.tdee_final, 2352.6);
    assert.equal(c.calorias_objetivo, 1938.75);
    assert.deepEqual(c.avisos, ['piso_calorico']);
  });
});

describe('2.5 factor de actividad', () => {
  test('TDEE = BMR × factor, sin NEAT, entrenamiento ni termogénesis', () => {
    const g = calcularGastoDiario(ejemplo, { tipo: 'nivel', nivel: 'moderado' });
    assert.equal(g.factor_actividad, 1.55);
    igual(g.tdee_estimado, 1938.75 * 1.55, 6);
    assert.equal(g.neat + g.gasto_entrenamiento_diario + g.tef, 0);
  });

  test('sin pasos ni entrenamiento, el detalle es BMR × 1.10', () => {
    const g = calcularGastoDiario(ejemplo, { tipo: 'detalle', pasos_diarios: 0 });
    igual(g.tdee_estimado, 1938.75 * 1.1, 6);
  });
});

describe('2.2 mujeres', () => {
  test('resta 161 en lugar de sumar 5', () => {
    assert.equal(calcularBmr({ sexo: 'F', peso_kg: 98, altura_cm: 187, edad: 43 }), 1938.75 - 166);
  });
});

// Mujer, 50 kg, 160 cm, 30 años, sedentaria: BMR 1189, TDEE 1426.8, tope 356.7, piso 1200.
const chica: EntradaContexto = {
  sexo: 'F',
  peso_kg: 50,
  altura_cm: 160,
  edad: 30,
  actividad: { tipo: 'nivel', nivel: 'sedentario' },
  objetivo: { modo: 'modo_a', tipo_dieta: 'deficit_moderado' },
  hoy: '2026-01-01',
};

describe('2.8 validaciones', () => {
  test('tope de déficit en el modo A: −500 pasa a −356.7, y después aplica el piso', () => {
    const c = calcularContextoEnergetico(chica);
    igual(c.bmr, 1189);
    igual(c.tdee_final, 1426.8);
    assert.equal(c.calorias_objetivo, 1200);
    igual(c.ajuste_calorico, -226.8);
    assert.deepEqual(c.avisos, ['tope_deficit', 'piso_calorico']);
  });

  test('solo el tope: el ajuste queda en −25 % del TDEE', () => {
    // Hombre con TDEE de 2000: tope 500. Bajar 1 % de 120 kg pide −1320 kcal/día.
    const c = calcularCaloriasObjetivo({
      sexo: 'M',
      bmr: 1400,
      tdee: 2000,
      peso_tendencia_kg: 120,
      objetivo: { modo: 'modo_b', peso_objetivo_kg: 100, ritmo_pct: 1 },
      hoy: '2026-01-01',
    });
    assert.equal(c.ajuste_calorico, -500);
    assert.equal(c.calorias_objetivo, 1500);
    assert.deepEqual(c.avisos, ['tope_deficit']);
    // La fecha sale del ajuste acotado: −20 kg × 7700 / −500 = 308 días.
    assert.equal(c.dias_estimados, 308);
    assert.equal(c.fecha_estimada, sumarDias('2026-01-01', 308));
  });

  test('el tope nunca pasa de 1000 kcal', () => {
    assert.equal(calcularTopeDeficit(6000), 1000);
  });

  test('el superávit no tiene tope', () => {
    const c = calcularContextoEnergetico({ ...ejemplo, objetivo: { modo: 'modo_a', tipo_dieta: 'superavit_moderado' } });
    assert.equal(c.ajuste_calorico, 500);
    assert.deepEqual(c.avisos, []);
  });

  test('modo B con el piso: la fecha se recalcula con las calorías del piso', () => {
    // 0.5 % de 50 kg = 0.25 kg/semana → −275 kcal/día; 1426.8 − 275 = 1151.8, debajo del piso de 1200.
    const c = calcularContextoEnergetico({ ...chica, objetivo: { modo: 'modo_b', peso_objetivo_kg: 48, ritmo_pct: 0.5 } });
    assert.equal(c.calorias_objetivo, 1200);
    igual(c.ajuste_calorico, -226.8);
    assert.deepEqual(c.avisos, ['piso_calorico']);
    // −2 kg × 7700 / −226.8 = 67.9 días (con −275 hubieran sido 56).
    igual(c.dias_estimados, 67.9);
  });

  test('modo B sin margen sobre el piso: no hay fecha estimada', () => {
    const sinMargen = calcularCaloriasObjetivo({
      sexo: 'F',
      bmr: 1300,
      tdee: 1300,
      peso_tendencia_kg: 50,
      objetivo: { modo: 'modo_b', peso_objetivo_kg: 48, ritmo_pct: 0.5 },
      hoy: '2026-01-01',
    });
    assert.equal(sinMargen.calorias_objetivo, 1300);
    assert.equal(sinMargen.ajuste_calorico, 0);
    assert.equal(sinMargen.fecha_estimada, null);
    assert.deepEqual(sinMargen.avisos, ['piso_calorico']);
  });

  test('ritmos permitidos: bajar 0.5 a 1 %, subir 0.25 a 0.5 %', () => {
    assert.ok(ritmoPermitido(98, 92, 0.5));
    assert.ok(ritmoPermitido(98, 92, 1));
    assert.ok(!ritmoPermitido(98, 92, 1.1));
    assert.ok(!ritmoPermitido(98, 92, 0.25));
    assert.ok(ritmoPermitido(70, 75, 0.25));
    assert.ok(!ritmoPermitido(70, 75, 0.75));
    assert.ok(!ritmoPermitido(70, 70, 0.5));
  });

  test('modo B con un ritmo no permitido lanza un error', () => {
    assert.throws(
      () => calcularContextoEnergetico({ ...ejemplo, objetivo: { modo: 'modo_b', peso_objetivo_kg: 92, ritmo_pct: 2 } }),
      RangeError,
    );
  });

  test('menores de 18 años lanzan un error (RN-04)', () => {
    assert.throws(() => calcularContextoEnergetico({ ...ejemplo, edad: 17 }), RangeError);
  });

  test('subir en el modo B: ajuste positivo y fecha estimada', () => {
    const c = calcularContextoEnergetico({ ...chica, objetivo: { modo: 'modo_b', peso_objetivo_kg: 52, ritmo_pct: 0.25 } });
    // 0.25 % de 50 kg = 0.125 kg/semana → +137.5 kcal/día; 2 kg × 7700 / 137.5 = 112 días.
    igual(c.ajuste_calorico, 137.5, 6);
    assert.equal(c.dias_estimados, 112);
  });
});

describe('sumarDias', () => {
  test('cruza meses y años', () => {
    assert.equal(sumarDias('2026-12-21', 86), '2027-03-17');
    assert.equal(sumarDias('2028-02-28', 1), '2028-02-29');
  });
});
