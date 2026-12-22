// Vínculo coach-alumno (issue #10). Reglas: RN-02, RN-03, RN-42 a RN-44.
// Sin estado pendiente: el coach ingresa el código del alumno y el vínculo queda activo al instante.
import { z } from 'zod';
import { CodigoCliente, FechaHora, PersonaResumen, Uuid } from './comunes.ts';

export const EstadoVinculo = z.enum(['activo', 'desvinculado']);
export type EstadoVinculo = z.infer<typeof EstadoVinculo>;

export const Vinculo = z.object({
  id: Uuid,
  estado: EstadoVinculo,
  coach: PersonaResumen,
  alumno: PersonaResumen,
  fecha_vinculacion: FechaHora,
  /** Hasta esta fecha el ex coach puede ver el historial, solo lectura (RN-44). */
  fecha_desvinculacion: FechaHora.nullable(),
  desvinculado_por: z.enum(['coach', 'alumno']).nullable(),
});
export type Vinculo = z.infer<typeof Vinculo>;

// --- POST /vinculos -----------------------------------------------------
// 201 Vinculo. Solo coaches. Errores: VALIDACION, SIN_PERMISO (alumno), CODIGO_INEXISTENTE,
// ALUMNO_CON_COACH (ya tiene un vínculo activo, con este coach o con otro).

export const CrearVinculoEntrada = z.object({
  client_code: CodigoCliente,
});
export type CrearVinculoEntrada = z.infer<typeof CrearVinculoEntrada>;

// --- GET /vinculos?estado=activo|desvinculado ---------------------------
// 200 ListaVinculosRespuesta. El coach ve los de sus alumnos; el alumno, los suyos
// (como mucho uno activo). Sin estado, devuelve todos. Más nuevos primero.

export const ListarVinculosConsulta = z.object({
  estado: EstadoVinculo.optional(),
});
export type ListarVinculosConsulta = z.infer<typeof ListarVinculosConsulta>;

export const ListaVinculosRespuesta = z.object({
  vinculos: z.array(Vinculo),
});
export type ListaVinculosRespuesta = z.infer<typeof ListaVinculosRespuesta>;

// --- POST /vinculos/:vinculo_id/desvincular -----------------------------
// 200 Vinculo, ya desvinculado. Sin cuerpo. Lo puede hacer el coach o el alumno del vínculo (RN-43).
// Errores: SIN_PERMISO, NO_ENCONTRADO, VINCULO_INACTIVO.
