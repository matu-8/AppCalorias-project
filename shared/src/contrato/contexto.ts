// Contexto energético tal como lo devuelve la API. En el tramo 1 solo se crea en el onboarding;
// el recálculo y las propuestas vienen en el tramo 3. Reglas: RN-05 a RN-11, RN-35.
import { z } from 'zod';
import { AJUSTE_MODO_A, FACTOR_ACTIVIDAD } from '../constantes.ts';
import { Fecha, FechaHora, Uuid } from './comunes.ts';

export const NivelActividad = z.enum(
  Object.keys(FACTOR_ACTIVIDAD) as [keyof typeof FACTOR_ACTIVIDAD, ...(keyof typeof FACTOR_ACTIVIDAD)[]],
  { error: 'Elegí tu nivel de actividad' },
);
export type NivelActividad = z.infer<typeof NivelActividad>;

export const TipoDieta = z.enum(
  Object.keys(AJUSTE_MODO_A) as [keyof typeof AJUSTE_MODO_A, ...(keyof typeof AJUSTE_MODO_A)[]],
  { error: 'Elegí un objetivo' },
);
export type TipoDieta = z.infer<typeof TipoDieta>;

export const EstadoContexto = z.enum(['propuesta', 'vigente', 'reemplazada', 'descartada']);
export const MotivoContexto = z.enum([
  'onboarding',
  'cambio_peso',
  'tdee_adaptativo',
  'cambio_perfil',
  'ritmo_desviado',
  'meta_alcanzada',
  'revision_periodica',
  'manual',
]);
export const AutorContexto = z.enum(['sistema', 'coach', 'alumno_sin_coach']);

/**
 * Avisos de las validaciones de Fórmulas 2.8: se aplicó el tope de déficit
 * o el piso calórico en lugar del valor pedido.
 */
export const AvisoContexto = z.enum(['tope_deficit', 'piso_calorico']);

export const ContextoEnergetico = z.object({
  id: Uuid,
  version_calculo: z.int(),
  estado: EstadoContexto,
  motivo: MotivoContexto,
  autor: AutorContexto,

  // Datos usados
  peso_tendencia_kg: z.number(),
  altura_cm: z.number(),
  edad: z.int(),
  nivel_actividad: NivelActividad.nullable(),
  factor_actividad: z.number().nullable(),
  pasos_diarios: z.int().nullable(),

  // Resultados
  bmr: z.number(),
  tdee_estimado: z.number(),
  tdee_final: z.number(),

  // Objetivo
  modo_objetivo: z.enum(['modo_a', 'modo_b']),
  tipo_dieta: TipoDieta.nullable(),
  peso_objetivo_kg: z.number().nullable(),
  ritmo_pct: z.number().nullable(),
  /** Modo B: se estima, no se elige (RN-07). */
  fecha_estimada: Fecha.nullable(),
  ajuste_calorico: z.number(),
  calorias_objetivo: z.number(),
  g_proteinas: z.number(),
  g_grasas: z.number(),
  g_carbos: z.number(),
  avisos: z.array(AvisoContexto),

  vigente_desde: FechaHora.nullable(),
  created_at: FechaHora,
});
export type ContextoEnergetico = z.infer<typeof ContextoEnergetico>;
