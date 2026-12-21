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
