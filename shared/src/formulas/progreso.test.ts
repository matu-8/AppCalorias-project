// Casos de la pestaña "Progreso hacia el objetivo", sección 5.
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { sumarDias } from './contexto-energetico.ts';
import {
  alfaEfectivo,
  calcularLlegada,
  calcularProgreso,
  calcularRitmoReal,
  calcularTendencias,
  compararConPlan,
  diasEntre,
  tendenciaEn,
  type PesajeDia,
} from './progreso.ts';

const igual = (real: number | null | undefined, esperado: number, decimales = 3) => {
  assert.ok(real !== null && real !== undefined);
  const f = 10 ** decimales;
  assert.equal(Math.round(real * f) / f, esperado);
};

/** Día N del ejemplo como fecha: el día 1 es el 1 de enero de 2026. */
const dia = (n: number) => sumarDias('2026-01-01', n - 1);
const pesajes = (filas: [number, number][]): PesajeDia[] => filas.map(([d, peso_kg]) => ({ fecha: dia(d), peso_kg }));

describe('1. tendencia: primera tabla (pesajes casi diarios)', () => {
  const serie = calcularTendencias(pesajes([[1, 98.0], [2, 97.4], [4, 97.8], [5, 97.1]]));

  test('α efectivo 0.100 con 1 día y 0.190 con 2', () => {
    igual(alfaEfectivo(1), 0.1);
    igual(alfaEfectivo(2), 0.19);
  });

  test('98.000, 97.940, 97.913, 97.832', () => {
    assert.deepEqual(
      serie.map((p) => Math.round(p.tendencia_kg * 1000) / 1000),
      [98, 97.94, 97.913, 97.832],
    );
  });

  test('el día 3, sin pesaje, la tendencia no cambia: 97.940', () => {
    igual(tendenciaEn(serie, dia(3)), 97.94);
  });
});

describe('1. tendencia: segunda tabla (semanales y uno intermedio)', () => {
  const serie = calcularTendencias(pesajes([[1, 98.0], [8, 97.3], [15, 96.9], [19, 96.8], [22, 96.5]]));

  test('α efectivo 0.522 (7 días), 0.344 (4) y 0.271 (3)', () => {
    igual(alfaEfectivo(7), 0.522);
    igual(alfaEfectivo(4), 0.344);
    igual(alfaEfectivo(3), 0.271);
  });

  test('98.000, 97.635, 97.251, 97.096, 96.935', () => {
    assert.deepEqual(
      serie.map((p) => Math.round(p.tendencia_kg * 1000) / 1000),
      [98, 97.635, 97.251, 97.096, 96.935],
    );
  });

  test('2. ritmo real el día 22: (96.935 − 97.635) / 2 = −0.35 kg/semana', () => {
    igual(calcularRitmoReal(serie, dia(22)), -0.35, 2);
  });
});

describe('varios pesajes el mismo día (RN-27)', () => {
  test('cuenta el primero que se cargó', () => {
    const serie = calcularTendencias([
      { fecha: dia(1), peso_kg: 98 },
      { fecha: dia(2), peso_kg: 97.4 },
      { fecha: dia(2), peso_kg: 99 },
    ]);
    assert.equal(serie.length, 2);
    igual(serie[1]!.tendencia_kg, 97.94);
  });

  test('ordena por fecha aunque lleguen desordenados (sincronización sin conexión)', () => {
    const serie = calcularTendencias([
      { fecha: dia(4), peso_kg: 97.8 },
      { fecha: dia(1), peso_kg: 98 },
      { fecha: dia(2), peso_kg: 97.4 },
    ]);
    igual(serie.at(-1)!.tendencia_kg, 97.913);
  });
});

describe('2. ritmo real: requisitos (RN-38)', () => {
  test('con menos de 3 pesajes no se calcula', () => {
    const serie = calcularTendencias(pesajes([[1, 98], [15, 97]]));
    assert.equal(calcularRitmoReal(serie, dia(15)), null);
  });

  test('si los pesajes no cubren 14 días no se calcula', () => {
    const serie = calcularTendencias(pesajes([[1, 98], [5, 97.8], [10, 97.5]]));
    assert.equal(calcularRitmoReal(serie, dia(14)), null);
  });

  test('con pesajes semanales se puede desde la tercera semana', () => {
    const serie = calcularTendencias(pesajes([[1, 98], [8, 97.3], [15, 96.9]]));
    assert.notEqual(calcularRitmoReal(serie, dia(15)), null);
  });

  test('no usa pesajes posteriores a hoy', () => {
    const serie = calcularTendencias(pesajes([[1, 98.0], [8, 97.3], [15, 96.9], [19, 96.8], [22, 96.5]]));
    // El día 19 compara con la tendencia del día 5, que es la del día 1.
    // (97.096 − 98) / 2 = −0.452
    igual(calcularRitmoReal(serie, dia(19)), -0.452, 3);
  });
});

describe('3. progreso: inicial 98 kg, meta 92 kg, tendencia 95.6 kg', () => {
  const p = calcularProgreso(98, 92, 95.6);

  test('40 % y faltan 3.6 kg (−3.6)', () => {
    assert.equal(p.tipo, 'hacia_meta');
    if (p.tipo !== 'hacia_meta') return;
    igual(p.progreso_pct, 40, 6);
    igual(p.barra_pct, 40, 6);
    igual(p.kg_restantes, -3.6, 6);
    assert.equal(p.retroceso, false);
    assert.equal(p.meta_alcanzada, false);
  });

  test('retroceso: barra en 0 %', () => {
    const r = calcularProgreso(98, 92, 99);
    assert.ok(r.tipo === 'hacia_meta' && r.retroceso && r.barra_pct === 0);
  });

  test('pasó la meta: barra en 100 % y meta alcanzada', () => {
    const r = calcularProgreso(98, 92, 91.5);
    assert.ok(r.tipo === 'hacia_meta' && r.meta_alcanzada && r.barra_pct === 100);
  });

  test('subir de peso también funciona', () => {
    const r = calcularProgreso(60, 64, 61);
    assert.ok(r.tipo === 'hacia_meta');
    if (r.tipo === 'hacia_meta') igual(r.progreso_pct, 25, 6);
  });

  test('mantenimiento: sin barra, "Dentro del rango" hasta 1 kg', () => {
    assert.deepEqual(calcularProgreso(80, 80, 80.9), {
      tipo: 'mantenimiento',
      kg_restantes: 80 - 80.9,
      dentro_del_rango: true,
    });
    const fuera = calcularProgreso(80, 80, 81.5);
    assert.ok(fuera.tipo === 'mantenimiento' && !fuera.dentro_del_rango);
  });
});

describe('4. fecha estimada de llegada', () => {
  test('−3.6 kg a −0.5 kg/semana: 7.2 semanas (50 días)', () => {
    const l = calcularLlegada(-3.6, -0.5, '2026-01-01');
    igual(l?.semanas_restantes, 7.2, 6);
    assert.equal(l?.fecha_estimada, sumarDias('2026-01-01', 50));
  });

  test('si el ritmo va en contra no se estima', () => {
    assert.equal(calcularLlegada(-3.6, 0.3, '2026-01-01'), null);
  });

  test('con menos de 0.05 kg por semana no se estima', () => {
    assert.equal(calcularLlegada(-3.6, -0.04, '2026-01-01'), null);
    assert.notEqual(calcularLlegada(-3.6, -0.05, '2026-01-01'), null);
  });

  test('sin ritmo real no se estima', () => {
    assert.equal(calcularLlegada(-3.6, null, '2026-01-01'), null);
  });
});

describe('4. comparación con la fecha del plan (modo B)', () => {
  const plan = '2026-03-01';
  test('7 días antes o más: adelantado', () => {
    assert.equal(compararConPlan(sumarDias(plan, -7), plan), 'adelantado');
    assert.equal(compararConPlan(sumarDias(plan, -30), plan), 'adelantado');
  });
  test('entre 7 días antes y 7 después: en camino', () => {
    assert.equal(compararConPlan(sumarDias(plan, -6), plan), 'en_camino');
    assert.equal(compararConPlan(plan, plan), 'en_camino');
    assert.equal(compararConPlan(sumarDias(plan, 7), plan), 'en_camino');
  });
  test('más de 7 días después: atrasado', () => {
    assert.equal(compararConPlan(sumarDias(plan, 8), plan), 'atrasado');
  });
});

describe('diasEntre', () => {
  test('cuenta días de calendario', () => {
    assert.equal(diasEntre('2026-01-01', '2026-01-22'), 21);
    assert.equal(diasEntre('2026-03-01', '2026-02-27'), -2);
  });
});
