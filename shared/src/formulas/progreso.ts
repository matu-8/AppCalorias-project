// Peso de tendencia, ritmo real y progreso hacia el objetivo.
// Fuente: documentación, pestaña "Progreso hacia el objetivo". Funciones puras y sin redondeo (RN-21).
//
// Las fechas son días AAAA-MM-DD en la zona horaria del alumno. Pasar la hora de un pesaje
// (registrado_at) a su día le toca a quien llama, con la zona de la ficha.
import {
  ALFA_TENDENCIA,
  DIAS_RITMO_REAL,
  MARGEN_FECHA_PLAN_DIAS,
  PESAJES_MINIMOS_RITMO,
  RANGO_MANTENIMIENTO_KG,
  RITMO_MINIMO_ESTIMACION_KG,
} from '../constantes.ts';
import { sumarDias } from './contexto-energetico.ts';

/** Días entre dos fechas AAAA-MM-DD (positivo si `hasta` es posterior). */
export function diasEntre(desde: string, hasta: string): number {
  const ms = (f: string) => {
    const [a, m, d] = f.split('-').map(Number) as [number, number, number];
    return Date.UTC(a, m - 1, d);
  };
  return Math.round((ms(hasta) - ms(desde)) / 86_400_000);
}

// --- 1. Peso de tendencia ------------------------------------------------

/** α efectivo: si pasaron varios días, el pesaje nuevo pesa como si hubiera uno por cada día. */
export function alfaEfectivo(dias_desde_ultimo: number, alfa: number = ALFA_TENDENCIA): number {
  return 1 - (1 - alfa) ** dias_desde_ultimo;
}

/** Tendencia nueva a partir de la anterior y de un pesaje. */
export function siguienteTendencia(tendencia_anterior: number, peso_kg: number, dias_desde_ultimo: number): number {
  return tendencia_anterior + alfaEfectivo(dias_desde_ultimo) * (peso_kg - tendencia_anterior);
}

export interface PesajeDia {
  fecha: string;
  peso_kg: number;
}

export interface PuntoTendencia extends PesajeDia {
  tendencia_kg: number;
}

/**
 * Tendencia de cada pesaje. Los pesajes tienen que venir en el orden en que se cargaron.
 * Con varios en el mismo día cuenta el primero (RN-27) y los demás se descartan.
 * El primero de la serie es la tendencia inicial.
 */
export function calcularTendencias(pesajes: readonly PesajeDia[]): PuntoTendencia[] {
  const primeros = new Map<string, PesajeDia>();
  for (const p of pesajes) if (!primeros.has(p.fecha)) primeros.set(p.fecha, p);
  const ordenados = [...primeros.values()].sort((a, b) => (a.fecha < b.fecha ? -1 : a.fecha > b.fecha ? 1 : 0));

  const serie: PuntoTendencia[] = [];
  for (const p of ordenados) {
    const anterior = serie.at(-1);
    const tendencia_kg = anterior
      ? siguienteTendencia(anterior.tendencia_kg, p.peso_kg, diasEntre(anterior.fecha, p.fecha))
      : p.peso_kg;
    serie.push({ ...p, tendencia_kg });
  }
  return serie;
}

/** Tendencia en una fecha: la del último pesaje hasta ese día. null si no hay pesajes antes. */
export function tendenciaEn(serie: readonly PuntoTendencia[], fecha: string): number | null {
  let tendencia: number | null = null;
  for (const p of serie) {
    if (p.fecha > fecha) break;
    tendencia = p.tendencia_kg;
  }
  return tendencia;
}

// --- 2. Ritmo real -------------------------------------------------------

/**
 * Ritmo real en kg por semana: (tendencia de hoy − tendencia de hace 14 días) / 2.
 * null si no hay al menos 3 pesajes que cubran 14 días (RN-38): el primero tiene que ser
 * de hace 14 días o más.
 */
export function calcularRitmoReal(serie: readonly PuntoTendencia[], hoy: string): number | null {
  const hasta = serie.filter((p) => p.fecha <= hoy);
  const primero = hasta[0];
  if (hasta.length < PESAJES_MINIMOS_RITMO || !primero || diasEntre(primero.fecha, hoy) < DIAS_RITMO_REAL) {
    return null;
  }
  const actual = tendenciaEn(hasta, hoy)!;
  const antes = tendenciaEn(hasta, sumarDias(hoy, -DIAS_RITMO_REAL))!;
  return (actual - antes) / (DIAS_RITMO_REAL / 7);
}

// --- 3. Progreso ---------------------------------------------------------

export type Progreso =
  | {
      tipo: 'hacia_meta';
      /** Sin acotar: negativo si retrocedió, más de 100 si pasó la meta. */
      progreso_pct: number;
      /** Para la barra: entre 0 y 100. */
      barra_pct: number;
      /** meta − tendencia: negativo si falta bajar, positivo si falta subir. */
      kg_restantes: number;
      /** Retrocediste: la tendencia está más lejos de la meta que al empezar. */
      retroceso: boolean;
      meta_alcanzada: boolean;
    }
  | {
      /** peso_meta = peso_inicial: no hay barra porque se dividiría por cero. */
      tipo: 'mantenimiento';
      kg_restantes: number;
      /** |tendencia − meta| ≤ 1 kg. */
      dentro_del_rango: boolean;
    };

/**
 * peso_inicial: la tendencia cuando se fijó el objetivo. Si el objetivo cambia, se vuelve a fijar.
 */
export function calcularProgreso(peso_inicial_kg: number, peso_meta_kg: number, tendencia_kg: number): Progreso {
  const kg_restantes = peso_meta_kg - tendencia_kg;
  if (peso_meta_kg === peso_inicial_kg) {
    return { tipo: 'mantenimiento', kg_restantes, dentro_del_rango: Math.abs(kg_restantes) <= RANGO_MANTENIMIENTO_KG };
  }
  const progreso_pct = ((peso_inicial_kg - tendencia_kg) / (peso_inicial_kg - peso_meta_kg)) * 100;
  return {
    tipo: 'hacia_meta',
    progreso_pct,
    barra_pct: Math.min(100, Math.max(0, progreso_pct)),
    kg_restantes,
    retroceso: progreso_pct < 0,
    meta_alcanzada: progreso_pct >= 100,
  };
}

// --- 4. Fecha estimada de llegada ----------------------------------------

export interface Llegada {
  semanas_restantes: number;
  dias_restantes: number;
  fecha_estimada: string;
}

/**
 * Cuándo llega a la meta con el ritmo real. null ("Con el ritmo actual no se puede estimar")
 * si el ritmo no va hacia la meta o es menor que 0.05 kg por semana (RN-39).
 */
export function calcularLlegada(kg_restantes: number, ritmo_real: number | null, hoy: string): Llegada | null {
  if (ritmo_real === null || kg_restantes === 0) return null;
  if (Math.sign(ritmo_real) !== Math.sign(kg_restantes)) return null;
  if (Math.abs(ritmo_real) < RITMO_MINIMO_ESTIMACION_KG) return null;
  const semanas_restantes = kg_restantes / ritmo_real;
  const dias_restantes = semanas_restantes * 7;
  return { semanas_restantes, dias_restantes, fecha_estimada: sumarDias(hoy, Math.round(dias_restantes)) };
}

export type ComparacionPlan = 'adelantado' | 'en_camino' | 'atrasado';

/**
 * Modo B: compara la llegada estimada con la fecha estimada del plan vigente.
 * 7 días antes o más: adelantado; hasta 7 días después: en camino; más de 7 días después: atrasado.
 */
export function compararConPlan(fecha_llegada: string, fecha_plan: string): ComparacionPlan {
  const diferencia = diasEntre(fecha_plan, fecha_llegada);
  if (diferencia <= -MARGEN_FECHA_PLAN_DIAS) return 'adelantado';
  if (diferencia <= MARGEN_FECHA_PLAN_DIAS) return 'en_camino';
  return 'atrasado';
}
