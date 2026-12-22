// Piezas que se repiten en varios endpoints.
// Convención: los campos van en snake_case, igual que en la base (peso_kg, client_sync_id).
import { z } from 'zod';

export const Uuid = z.uuid({ error: 'Identificador inválido' });

/** Fecha y hora ISO 8601 con zona, por ejemplo 2026-12-21T09:30:00-03:00. La API responde en UTC (…Z). */
export const FechaHora = z.iso.datetime({ offset: true, error: 'Fecha y hora inválidas' });

/** Fecha sin hora, AAAA-MM-DD. */
export const Fecha = z.iso.date({ error: 'Fecha inválida' });

export const Rol = z.enum(['alumno', 'coach'], { error: 'Elegí alumno o coach' });
export type Rol = z.infer<typeof Rol>;

/** Sexo biológico (RN-41): M hombre, F mujer. */
export const Sexo = z.enum(['M', 'F'], { error: 'Elegí tu sexo biológico' });
export type Sexo = z.infer<typeof Sexo>;

/** Código de cliente del alumno (RN-03). Se aceptan minúsculas y espacios alrededor. */
export const CodigoCliente = z
  .string({ error: 'Ingresá el código' })
  .trim()
  .toUpperCase()
  .regex(/^NF-[0-9]{4}-[A-Z]{2}$/, 'El código tiene el formato NF-1234-AB');

/** Datos mínimos de otra persona, para tarjetas y listas. */
export const PersonaResumen = z.object({
  id: Uuid,
  firstname: z.string(),
  lastname: z.string(),
  username: z.string(),
  avatar_url: z.string().nullable(),
});
export type PersonaResumen = z.infer<typeof PersonaResumen>;

/** Edad cumplida en años a la fecha `hoy` (ambas AAAA-MM-DD). */
export function edadEnAnios(fechaNacimiento: string, hoy: string): number {
  const [an, mn, dn] = fechaNacimiento.split('-').map(Number) as [number, number, number];
  const [ah, mh, dh] = hoy.split('-').map(Number) as [number, number, number];
  const yaCumplio = mh > mn || (mh === mn && dh >= dn);
  return ah - an - (yaCumplio ? 0 : 1);
}

/** Fecha de hoy en UTC, AAAA-MM-DD. */
export function hoyUtc(): string {
  return new Date().toISOString().slice(0, 10);
}
