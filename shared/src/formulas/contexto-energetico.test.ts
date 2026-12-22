// Casos de "Fórmulas de cálculo nutricional" 2.9 y 3.1, y los cálculos de "Recálculo del contexto
// energético" 8 (solo la parte de fórmulas; los límites de cada ajuste van con #24).
import { describe, expect, test } from '@jest/globals';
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
  expect(real).not.toBe(null);
  const f = 10 ** decimales;
  expect(Math.round(real! * f) / f).toBe(esperado);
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
    expect(calcularBmr(ejemplo)).toBe(1938.75);
  });

  test('NEAT 200, gasto por sesión 588, entreno diario 420', () => {
    expect(calcularNeat(5000)).toBe(200);
    expect(calcularGastoEntrenamientoDiario(98, { met: 5, horas_por_sesion: 1.5, sesiones_semana: 1 }) * 7).toBe(588);
    expect(calcularGastoEntrenamientoDiario(98, { met: 5, horas_por_sesion: 1.5, sesiones_semana: 5 })).toBe(420);
  });

  test('TDEE_base 2558.75 y TDEE 2814.6', () => {
    const g = calcularGastoDiario(ejemplo, ejemplo.actividad);
    igual(g.tdee_estimado - g.tef, 2558.75, 2);
    igual(g.tdee_estimado, 2814.6);
  });

  test('MET por defecto 5', () => {
    expect(calcularGastoEntrenamientoDiario(98, { horas_por_sesion: 1.5, sesiones_semana: 5 })).toBe(420);
  });

  test('modo A, déficit moderado: 2314.6 kcal', () => {
    const c = calcularContextoEnergetico(ejemplo);
    igual(c.calorias_objetivo, 2314.6);
    expect(c.ajuste_calorico).toBe(-500);
    expect(c.avisos).toEqual([]);
    expect(c.fecha_estimada).toBe(null);
  });

  test('modo B, 98 → 92 kg al 0.5 %: −539 kcal/día, 2275.6 kcal y 86 días', () => {
    const c = calcularContextoEnergetico({
      ...ejemplo,
      objetivo: { modo: 'modo_b', peso_objetivo_kg: 92, ritmo_pct: 0.5 },
    });
    igual(c.ajuste_calorico, -539, 6);
    igual(c.calorias_objetivo, 2275.6);
    igual(c.dias_estimados, 85.7);
    expect(c.fecha_estimada).toBe(sumarDias('2026-01-01', 86));
    expect(c.avisos).toEqual([]);
  });

  test('tope 703.7: el ajuste del modo B pasa', () => {
    igual(calcularTopeDeficit(2814.625), 703.7);
  });

  test('piso calórico max(1938.75, 1500) = 1938.75: pasa', () => {
    expect(calcularPisoCalorico('M', 1938.75)).toBe(1938.75);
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
    expect(c.bmr).toBe(1913.75);
    igual(c.tdee_final, 2775.3);
    igual(c.calorias_objetivo, 2275.3);
  });

  test('tendencia 92 kg: BMR 1878.75, TDEE 2720.3, 2220.3 kcal', () => {
    const c = calcularContextoEnergetico({ ...ejemplo, peso_kg: 92 });
    expect(c.bmr).toBe(1878.75);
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
    expect(c.calorias_objetivo).toBe(1938.75);
    expect(c.avisos).toEqual(['piso_calorico']);
  });
});

describe('2.5 factor de actividad', () => {
  test('TDEE = BMR × factor, sin NEAT, entrenamiento ni termogénesis', () => {
    const g = calcularGastoDiario(ejemplo, { tipo: 'nivel', nivel: 'moderado' });
    expect(g.factor_actividad).toBe(1.55);
    igual(g.tdee_estimado, 1938.75 * 1.55, 6);
    expect(g.neat + g.gasto_entrenamiento_diario + g.tef).toBe(0);
  });

  test('sin pasos ni entrenamiento, el detalle es BMR × 1.10', () => {
    const g = calcularGastoDiario(ejemplo, { tipo: 'detalle', pasos_diarios: 0 });
    igual(g.tdee_estimado, 1938.75 * 1.1, 6);
  });
});

describe('2.2 mujeres', () => {
  test('resta 161 en lugar de sumar 5', () => {
    expect(calcularBmr({ sexo: 'F', peso_kg: 98, altura_cm: 187, edad: 43 })).toBe(1938.75 - 166);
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
    expect(c.calorias_objetivo).toBe(1200);
    igual(c.ajuste_calorico, -226.8);
    expect(c.avisos).toEqual(['tope_deficit', 'piso_calorico']);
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
    expect(c.ajuste_calorico).toBe(-500);
    expect(c.calorias_objetivo).toBe(1500);
    expect(c.avisos).toEqual(['tope_deficit']);
    // La fecha sale del ajuste acotado: −20 kg × 7700 / −500 = 308 días.
    expect(c.dias_estimados).toBe(308);
    expect(c.fecha_estimada).toBe(sumarDias('2026-01-01', 308));
  });

  test('el tope nunca pasa de 1000 kcal', () => {
    expect(calcularTopeDeficit(6000)).toBe(1000);
  });

  test('el superávit no tiene tope', () => {
    const c = calcularContextoEnergetico({ ...ejemplo, objetivo: { modo: 'modo_a', tipo_dieta: 'superavit_moderado' } });
    expect(c.ajuste_calorico).toBe(500);
    expect(c.avisos).toEqual([]);
  });

  test('modo B con el piso: la fecha se recalcula con las calorías del piso', () => {
    // 0.5 % de 50 kg = 0.25 kg/semana → −275 kcal/día; 1426.8 − 275 = 1151.8, debajo del piso de 1200.
    const c = calcularContextoEnergetico({ ...chica, objetivo: { modo: 'modo_b', peso_objetivo_kg: 48, ritmo_pct: 0.5 } });
    expect(c.calorias_objetivo).toBe(1200);
    igual(c.ajuste_calorico, -226.8);
    expect(c.avisos).toEqual(['piso_calorico']);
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
    expect(sinMargen.calorias_objetivo).toBe(1300);
    expect(sinMargen.ajuste_calorico).toBe(0);
    expect(sinMargen.fecha_estimada).toBe(null);
    expect(sinMargen.avisos).toEqual(['piso_calorico']);
  });

  test('ritmos permitidos: bajar 0.5 a 1 %, subir 0.25 a 0.5 %', () => {
    expect(ritmoPermitido(98, 92, 0.5)).toBe(true);
    expect(ritmoPermitido(98, 92, 1)).toBe(true);
    expect(ritmoPermitido(98, 92, 1.1)).toBe(false);
    expect(ritmoPermitido(98, 92, 0.25)).toBe(false);
    expect(ritmoPermitido(70, 75, 0.25)).toBe(true);
    expect(ritmoPermitido(70, 75, 0.75)).toBe(false);
    expect(ritmoPermitido(70, 70, 0.5)).toBe(false);
  });

  test('modo B con un ritmo no permitido lanza un error', () => {
    expect(() => calcularContextoEnergetico({ ...ejemplo, objetivo: { modo: 'modo_b', peso_objetivo_kg: 92, ritmo_pct: 2 } })).toThrow(RangeError);
  });

  test('menores de 18 años lanzan un error (RN-04)', () => {
    expect(() => calcularContextoEnergetico({ ...ejemplo, edad: 17 })).toThrow(RangeError);
  });

  test('subir en el modo B: ajuste positivo y fecha estimada', () => {
    const c = calcularContextoEnergetico({ ...chica, objetivo: { modo: 'modo_b', peso_objetivo_kg: 52, ritmo_pct: 0.25 } });
    // 0.25 % de 50 kg = 0.125 kg/semana → +137.5 kcal/día; 2 kg × 7700 / 137.5 = 112 días.
    igual(c.ajuste_calorico, 137.5, 6);
    expect(c.dias_estimados).toBe(112);
  });
});

describe('sumarDias', () => {
  test('cruza meses y años', () => {
    expect(sumarDias('2026-12-21', 86)).toBe('2027-03-17');
    expect(sumarDias('2028-02-28', 1)).toBe('2028-02-29');
  });
});
