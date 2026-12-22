// Onboarding del alumno (issue #9). Reglas: RN-04, RN-05, RN-07, RN-08, RN-40, RN-41.
// El onboarding usa el factor de actividad (RN-40): los pasos y el entrenamiento se cargan después,
// para afinar el cálculo. Unidades siempre métricas: si la app acepta libras o pulgadas,
// convierte antes de mandar (RN-06).
import { z } from 'zod';
import { EDAD_MINIMA, RITMO_PCT } from '../constantes.ts';
import { Usuario } from './auth.ts';
import { edadEnAnios, Fecha, hoyUtc, Sexo } from './comunes.ts';
import { ContextoEnergetico, NivelActividad, TipoDieta } from './contexto.ts';
import { Pesaje, PesoKg } from './pesajes.ts';

/** Objetivo: modo A (contexto predefinido) o modo B (peso objetivo y ritmo; la fecha se estima). */
export const Objetivo = z.discriminatedUnion(
  'modo',
  [
    z.object({
      modo: z.literal('modo_a'),
      tipo_dieta: TipoDieta,
    }),
    z.object({
      modo: z.literal('modo_b'),
      peso_objetivo_kg: PesoKg,
      /** % del peso por semana: 0.5 significa 0.5 %. */
      ritmo_pct: z.number({ error: 'Elegí un ritmo' }),
    }),
  ],
  { error: 'Elegí un objetivo' },
);
export type Objetivo = z.infer<typeof Objetivo>;

// --- POST /onboarding ---------------------------------------------------
// 201 OnboardingRespuesta. Solo alumnos. Guarda la ficha, crea el primer pesaje (su tendencia es el
// mismo peso) y la primera versión del contexto: vigente, motivo onboarding, autor sistema.
// Errores: VALIDACION (incluye menores de 18), SIN_PERMISO (coach), ONBOARDING_COMPLETO.

export const OnboardingEntrada = z
  .object({
    sexo: Sexo,
    fecha_nacimiento: Fecha,
    altura_cm: z
      .number({ error: 'Ingresá tu altura' })
      .positive('La altura tiene que ser mayor que 0')
      .lt(1000, 'Revisá la altura'),
    peso_kg: PesoKg,
    nivel_actividad: NivelActividad,
    objetivo: Objetivo,
    /** Zona horaria IANA del celular, por ejemplo America/Argentina/Buenos_Aires. */
    zona_horaria: z.string().min(1).max(64),
    /** UUID generado en el celular para el primer pesaje (RN-53). */
    client_sync_id: z.uuid(),
  })
  .superRefine((d, ctx) => {
    if (edadEnAnios(d.fecha_nacimiento, hoyUtc()) < EDAD_MINIMA) {
      ctx.addIssue({
        code: 'custom',
        path: ['fecha_nacimiento'],
        message: `La app calcula el plan solo para mayores de ${EDAD_MINIMA} años`,
      });
    }

    if (d.objetivo.modo !== 'modo_b') return;
    const { peso_objetivo_kg, ritmo_pct } = d.objetivo;
    if (peso_objetivo_kg === d.peso_kg) {
      ctx.addIssue({
        code: 'custom',
        path: ['objetivo', 'peso_objetivo_kg'],
        message: 'Para mantener tu peso elegí Mantenimiento',
      });
      return;
    }
    const rango = peso_objetivo_kg < d.peso_kg ? RITMO_PCT.bajar : RITMO_PCT.subir;
    if (ritmo_pct < rango.min || ritmo_pct > rango.max) {
      ctx.addIssue({
        code: 'custom',
        path: ['objetivo', 'ritmo_pct'],
        message: `Elegí un ritmo entre ${rango.min} % y ${rango.max} % por semana`,
      });
    }
  });
export type OnboardingEntrada = z.infer<typeof OnboardingEntrada>;

export const OnboardingRespuesta = z.object({
  usuario: Usuario,
  contexto: ContextoEnergetico,
  pesaje: Pesaje,
});
export type OnboardingRespuesta = z.infer<typeof OnboardingRespuesta>;
