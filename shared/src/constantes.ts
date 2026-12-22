// Constantes del sistema. Fuente: documentación, pestaña "Fórmulas de cálculo nutricional", sección 1.

/** Energía aproximada de 1 kg de peso corporal (kcal). */
export const KCAL_POR_KG = 7700;

/** Gasto por paso (40 kcal cada 1000 pasos). */
export const KCAL_POR_PASO = 0.04;

/** MET sugerido para el entrenamiento cuando no se indica otro. */
export const MET_DEFAULT = 5;

/** Proporción del gasto destinada a la digestión (termogénesis). */
export const TEF_PORCENTAJE = 0.1;

/** Kcal por gramo de cada macro (Atwater). */
export const KCAL_G_PROTEINA = 4;
export const KCAL_G_CARBO = 4;
export const KCAL_G_GRASA = 9;

/** Reparto de las calorías objetivo entre macros (RN-11). */
export const REPARTO_MACROS = {
  proteinas: 0.25,
  grasas: 0.15,
  carbohidratos: 0.6,
} as const;

/** Edad mínima para calcular el contexto energético (RN-04). */
export const EDAD_MINIMA = 18;

/** Factor de actividad por nivel, para el onboarding (Fórmulas, 2.5; RN-40). */
export const FACTOR_ACTIVIDAD = {
  sedentario: 1.2,
  ligero: 1.375,
  moderado: 1.55,
  intenso: 1.725,
  muy_intenso: 1.9,
} as const;

/** Ajuste diario del modo A en kcal (Fórmulas, 2.7). */
export const AJUSTE_MODO_A = {
  deficit_moderado: -500,
  deficit_leve: -300,
  mantenimiento: 0,
  superavit_leve: 300,
  superavit_moderado: 500,
} as const;

/**
 * Ritmos permitidos del modo B, en % del peso por semana (RN-08; Fórmulas, 2.7).
 * 0.5 significa 0.5 %: para las fórmulas se divide por 100.
 */
export const RITMO_PCT = {
  bajar: { min: 0.5, max: 1, sugerido: 0.75 },
  subir: { min: 0.25, max: 0.5, sugerido: 0.25 },
} as const;

/** Horas durante las que se puede editar un pesaje después de cargarlo (RN-28). */
export const HORAS_EDICION_PESAJE = 24;

/** Piso calórico absoluto por sexo: las calorías objetivo nunca bajan de max(BMR, este valor) (RN-09). */
export const PISO_KCAL = { M: 1500, F: 1200 } as const;

/** Tope de déficit diario: min(TOPE_DEFICIT_KCAL, TOPE_DEFICIT_PCT × TDEE) (RN-08). */
export const TOPE_DEFICIT_KCAL = 1000;
export const TOPE_DEFICIT_PCT = 0.25;

// --- Progreso hacia el objetivo (pestaña "Progreso hacia el objetivo") ---

/** Suavizado del peso de tendencia: cada pesaje la mueve un 10 % hacia el valor nuevo (RN-29). */
export const ALFA_TENDENCIA = 0.1;

/** El ritmo real compara la tendencia de hoy con la de hace estos días. */
export const DIAS_RITMO_REAL = 14;

/** Pesajes mínimos para calcular el ritmo real (RN-38). */
export const PESAJES_MINIMOS_RITMO = 3;

/** Ritmo mínimo, en kg por semana, para estimar la fecha de llegada (RN-39). */
export const RITMO_MINIMO_ESTIMACION_KG = 0.05;

/** En mantenimiento, "Dentro del rango" si la tendencia está a esta distancia de la meta o menos. */
export const RANGO_MANTENIMIENTO_KG = 1;

/** Días de margen para decir si va adelantado, en camino o atrasado contra la fecha del plan. */
export const MARGEN_FECHA_PLAN_DIAS = 7;
