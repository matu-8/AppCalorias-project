// Fórmulas del contexto energético. Fuente: documentación, pestaña "Fórmulas de cálculo nutricional",
// secciones 2.1 a 2.9 y 3.1. Son funciones puras: no leen la fecha ni la base, todo entra por parámetro.
// Los resultados no se redondean (RN-21): se redondea recién al mostrar o al guardar.
//
// El TDEE adaptativo (2.6) no está acá: va con el recálculo (#24). Mientras tanto w = 0
// y el TDEE final es el estimado.
import {
  AJUSTE_MODO_A,
  EDAD_MINIMA,
  FACTOR_ACTIVIDAD,
  KCAL_G_CARBO,
  KCAL_G_GRASA,
  KCAL_G_PROTEINA,
  KCAL_POR_KG,
  KCAL_POR_PASO,
  MET_DEFAULT,
  PISO_KCAL,
  REPARTO_MACROS,
  RITMO_PCT,
  TEF_PORCENTAJE,
  TOPE_DEFICIT_KCAL,
  TOPE_DEFICIT_PCT,
} from '../constantes.ts';
import type { Sexo } from '../contrato/comunes.ts';
import type { AvisoContexto, NivelActividad } from '../contrato/contexto.ts';
import type { Objetivo } from '../contrato/onboarding.ts';

type Aviso = (typeof AvisoContexto)['options'][number];

// --- 2.2 a 2.5: gasto diario ---------------------------------------------

export interface DatosCorporales {
  sexo: Sexo;
  /** Peso de tendencia, nunca un pesaje suelto (RN-29). */
  peso_kg: number;
  altura_cm: number;
  edad: number;
}

/** 2.2 Metabolismo basal, Mifflin-St Jeor. */
export function calcularBmr({ sexo, peso_kg, altura_cm, edad }: DatosCorporales): number {
  const base = 10 * peso_kg + 6.25 * altura_cm - 5 * edad;
  return sexo === 'M' ? base + 5 : base - 161;
}

/** 2.3 Actividad diaria que no es deporte. */
export function calcularNeat(pasos_diarios: number): number {
  return pasos_diarios * KCAL_POR_PASO;
}

export interface Entrenamiento {
  /** Por defecto MET_DEFAULT (5). */
  met?: number;
  horas_por_sesion: number;
  /** 0 si no entrena. */
  sesiones_semana: number;
}

/** 2.4 Gasto de entrenamiento repartido en los 7 días. Se resta 1 al MET porque el reposo ya está en el BMR. */
export function calcularGastoEntrenamientoDiario(peso_kg: number, e: Entrenamiento): number {
  const met = e.met ?? MET_DEFAULT;
  return ((met - 1) * peso_kg * e.horas_por_sesion * e.sesiones_semana) / 7;
}

/**
 * Actividad declarada: el nivel (onboarding, o si no sabe sus pasos) o el detalle de pasos y entrenamiento.
 * Sin pasos se usa el nivel (RN-05).
 */
export type Actividad =
  | { tipo: 'nivel'; nivel: NivelActividad }
  | { tipo: 'detalle'; pasos_diarios: number; entrenamiento?: Entrenamiento };

export interface GastoDiario {
  bmr: number;
  neat: number;
  gasto_entrenamiento_diario: number;
  tef: number;
  /** Solo con el nivel de actividad; null con el detalle. */
  factor_actividad: number | null;
  tdee_estimado: number;
}

/**
 * 2.5 Gasto total diario estimado.
 * - Con detalle: TDEE = (BMR + NEAT + entrenamiento) × 1.10; la termogénesis es el 10 % de esa suma.
 * - Con nivel: TDEE = BMR × factor, que reemplaza NEAT, entrenamiento y termogénesis (quedan en 0).
 */
export function calcularGastoDiario(datos: DatosCorporales, actividad: Actividad): GastoDiario {
  const bmr = calcularBmr(datos);
  if (actividad.tipo === 'nivel') {
    const factor = FACTOR_ACTIVIDAD[actividad.nivel];
    return { bmr, neat: 0, gasto_entrenamiento_diario: 0, tef: 0, factor_actividad: factor, tdee_estimado: bmr * factor };
  }
  const neat = calcularNeat(actividad.pasos_diarios);
  const entreno = actividad.entrenamiento ? calcularGastoEntrenamientoDiario(datos.peso_kg, actividad.entrenamiento) : 0;
  const base = bmr + neat + entreno;
  const tef = base * TEF_PORCENTAJE;
  return { bmr, neat, gasto_entrenamiento_diario: entreno, tef, factor_actividad: null, tdee_estimado: base + tef };
}

// --- 2.7 y 2.8: calorías objetivo ----------------------------------------

/** Déficit máximo permitido, como número positivo: min(1000, 25 % del TDEE). */
export function calcularTopeDeficit(tdee: number): number {
  return Math.min(TOPE_DEFICIT_KCAL, TOPE_DEFICIT_PCT * tdee);
}

/** Calorías mínimas: max(BMR, 1500 hombres / 1200 mujeres). */
export function calcularPisoCalorico(sexo: Sexo, bmr: number): number {
  return Math.max(bmr, PISO_KCAL[sexo]);
}

/** Ritmo permitido para ir de la tendencia al peso objetivo (RN-08). */
export function ritmoPermitido(peso_tendencia_kg: number, peso_objetivo_kg: number, ritmo_pct: number): boolean {
  if (peso_objetivo_kg === peso_tendencia_kg) return false;
  const rango = peso_objetivo_kg < peso_tendencia_kg ? RITMO_PCT.bajar : RITMO_PCT.subir;
  return ritmo_pct >= rango.min && ritmo_pct <= rango.max;
}

/**
 * 2.7 Modo B: cambio de peso por semana en kg (negativo al bajar).
 * ritmo_pct viene en % (0.5 significa 0.5 %).
 */
export function calcularCambioSemanal(peso_tendencia_kg: number, peso_objetivo_kg: number, ritmo_pct: number): number {
  const signo = peso_objetivo_kg < peso_tendencia_kg ? -1 : 1;
  return (ritmo_pct / 100) * peso_tendencia_kg * signo;
}

/** Ajuste diario en kcal para un cambio semanal en kg. */
export function ajusteDiarioPorCambioSemanal(cambio_semanal_kg: number): number {
  return (cambio_semanal_kg * KCAL_POR_KG) / 7;
}

/**
 * Días para llegar al peso objetivo con un ajuste diario dado. Es la fórmula de 2.7
 * (diferencia / cambio_semanal × 7) con el cambio semanal que corresponde al ajuste que quedó.
 * null si con ese ajuste no se avanza hacia la meta.
 */
export function calcularDiasEstimados(diferencia_peso_kg: number, ajuste_diario: number): number | null {
  if (ajuste_diario === 0 || Math.sign(ajuste_diario) !== Math.sign(diferencia_peso_kg)) return null;
  return (diferencia_peso_kg * KCAL_POR_KG) / ajuste_diario;
}

/** Suma días a una fecha AAAA-MM-DD. */
export function sumarDias(fecha: string, dias: number): string {
  const [a, m, d] = fecha.split('-').map(Number) as [number, number, number];
  return new Date(Date.UTC(a, m - 1, d + dias)).toISOString().slice(0, 10);
}

export interface DatosObjetivo {
  sexo: Sexo;
  bmr: number;
  tdee: number;
  peso_tendencia_kg: number;
  objetivo: Objetivo;
  /** Fecha del cálculo, AAAA-MM-DD, para la fecha estimada del modo B. */
  hoy: string;
}

export interface CaloriasObjetivo {
  ajuste_calorico: number;
  calorias_objetivo: number;
  /** Modo B: resultado, no se elige (RN-07). null en el modo A o si con el ajuste final no se avanza. */
  fecha_estimada: string | null;
  dias_estimados: number | null;
  avisos: Aviso[];
}

/**
 * 2.7 y 2.8: calorías objetivo = TDEE + ajuste, con las validaciones en este orden:
 * 1. Tope de déficit: si el ajuste baja más que el tope, se usa el tope.
 * 2. Piso calórico: si las calorías quedan debajo del piso, se usa el piso.
 * Los dos valen en el modo A y en el B. En el B la fecha estimada sale del ajuste que quedó.
 * Lanza un error si el ritmo del modo B no está permitido: el contrato ya lo rechaza antes.
 */
export function calcularCaloriasObjetivo(d: DatosObjetivo): CaloriasObjetivo {
  const avisos: Aviso[] = [];
  let ajuste: number;

  if (d.objetivo.modo === 'modo_a') {
    ajuste = AJUSTE_MODO_A[d.objetivo.tipo_dieta];
  } else {
    const { peso_objetivo_kg, ritmo_pct } = d.objetivo;
    if (!ritmoPermitido(d.peso_tendencia_kg, peso_objetivo_kg, ritmo_pct)) {
      throw new RangeError(`Ritmo no permitido: ${ritmo_pct} % de ${d.peso_tendencia_kg} a ${peso_objetivo_kg} kg`);
    }
    ajuste = ajusteDiarioPorCambioSemanal(calcularCambioSemanal(d.peso_tendencia_kg, peso_objetivo_kg, ritmo_pct));
  }

  const tope = calcularTopeDeficit(d.tdee);
  if (ajuste < -tope) {
    ajuste = -tope;
    avisos.push('tope_deficit');
  }

  let calorias = d.tdee + ajuste;
  const piso = calcularPisoCalorico(d.sexo, d.bmr);
  if (calorias < piso) {
    calorias = piso;
    ajuste = piso - d.tdee;
    avisos.push('piso_calorico');
  }

  let dias: number | null = null;
  let fecha: string | null = null;
  if (d.objetivo.modo === 'modo_b') {
    dias = calcularDiasEstimados(d.objetivo.peso_objetivo_kg - d.peso_tendencia_kg, ajuste);
    fecha = dias === null ? null : sumarDias(d.hoy, Math.round(dias));
  }

  return { ajuste_calorico: ajuste, calorias_objetivo: calorias, fecha_estimada: fecha, dias_estimados: dias, avisos };
}

// --- 3.1: reparto de macros ----------------------------------------------

export interface Macros {
  g_proteinas: number;
  g_grasas: number;
  g_carbos: number;
}

/** 3.1 Reparto fijo: 25 % proteínas, 15 % grasas y 60 % carbohidratos (RN-11). */
export function calcularMacros(calorias: number): Macros {
  return {
    g_proteinas: (calorias * REPARTO_MACROS.proteinas) / KCAL_G_PROTEINA,
    g_grasas: (calorias * REPARTO_MACROS.grasas) / KCAL_G_GRASA,
    g_carbos: (calorias * REPARTO_MACROS.carbohidratos) / KCAL_G_CARBO,
  };
}

// --- Todo junto ----------------------------------------------------------

export interface EntradaContexto extends DatosCorporales {
  actividad: Actividad;
  objetivo: Objetivo;
  hoy: string;
}

export type ResultadoContexto = GastoDiario &
  CaloriasObjetivo &
  Macros & {
    /** Con w = 0 (sin TDEE adaptativo) es igual al estimado. */
    tdee_final: number;
  };

/**
 * Contexto energético completo: gasto, calorías objetivo y macros.
 * Lanza un error para menores de 18 años (RN-04): el contrato ya los rechaza antes.
 */
export function calcularContextoEnergetico(e: EntradaContexto): ResultadoContexto {
  if (e.edad < EDAD_MINIMA) throw new RangeError(`No se calcula para menores de ${EDAD_MINIMA} años`);
  const gasto = calcularGastoDiario(e, e.actividad);
  const tdee_final = gasto.tdee_estimado;
  const objetivo = calcularCaloriasObjetivo({
    sexo: e.sexo,
    bmr: gasto.bmr,
    tdee: tdee_final,
    peso_tendencia_kg: e.peso_kg,
    objetivo: e.objetivo,
    hoy: e.hoy,
  });
  return { ...gasto, tdee_final, ...objetivo, ...calcularMacros(objetivo.calorias_objetivo) };
}
