// Pesajes (issue #11). Reglas: RN-26 a RN-29, RN-53.
// Rutas bajo /alumnos/:alumno_id para que el alumno cargue los suyos y el coach los de su alumno.
import { z } from 'zod';
import { Fecha, FechaHora, Uuid } from './comunes.ts';

/** Peso en kg: mayor que 0. El máximo es el de la columna numeric(5,2). */
export const PesoKg = z
  .number({ error: 'Ingresá tu peso' })
  .positive('El peso tiene que ser mayor que 0')
  .lt(1000, 'Revisá el peso');

export const Pesaje = z.object({
  id: Uuid,
  alumno_id: Uuid,
  client_sync_id: Uuid.nullable(),
  peso_kg: z.number(),
  peso_tendencia_kg: z.number(),
  /** Cuándo se pesó, según el celular. Con varios en el mismo día cuenta el primero (RN-27). */
  registrado_at: FechaHora,
  created_at: FechaHora,
  /** created_at + 24 h (RN-28). Después de esa hora, PATCH responde EDICION_VENCIDA. */
  editable_hasta: FechaHora,
});
export type Pesaje = z.infer<typeof Pesaje>;

// --- POST /alumnos/:alumno_id/pesajes -----------------------------------
// 201 Pesaje. Si ya existe un pesaje con ese client_sync_id, responde 200 con el que ya estaba
// (así reenviar desde el celular sin conexión nunca duplica, RN-53).
// Errores: VALIDACION, SIN_PERMISO, NO_ENCONTRADO.

export const CrearPesajeEntrada = z.object({
  /** UUID generado en el celular al cargar el pesaje. */
  client_sync_id: Uuid,
  peso_kg: PesoKg,
  registrado_at: FechaHora,
});
export type CrearPesajeEntrada = z.infer<typeof CrearPesajeEntrada>;

// --- PATCH /alumnos/:alumno_id/pesajes/:pesaje_id -----------------------
// 200 Pesaje, con la tendencia recalculada. Errores: VALIDACION, SIN_PERMISO, NO_ENCONTRADO, EDICION_VENCIDA.

export const EditarPesajeEntrada = z.object({
  peso_kg: PesoKg,
});
export type EditarPesajeEntrada = z.infer<typeof EditarPesajeEntrada>;

// --- GET /alumnos/:alumno_id/pesajes?desde=…&hasta=… --------------------
// 200 ListaPesajesRespuesta, ordenada por registrado_at de más viejo a más nuevo.
// desde y hasta son opcionales e incluyen ese día. Errores: VALIDACION, SIN_PERMISO, NO_ENCONTRADO.

export const ListarPesajesConsulta = z
  .object({
    desde: Fecha.optional(),
    hasta: Fecha.optional(),
  })
  .refine((c) => !c.desde || !c.hasta || c.desde <= c.hasta, {
    error: '"desde" tiene que ser anterior a "hasta"',
    path: ['hasta'],
  });
export type ListarPesajesConsulta = z.infer<typeof ListarPesajesConsulta>;

export const ListaPesajesRespuesta = z.object({
  pesajes: z.array(Pesaje),
});
export type ListaPesajesRespuesta = z.infer<typeof ListaPesajesRespuesta>;
