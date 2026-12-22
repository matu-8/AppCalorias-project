import { Email, NombreUsuario } from '@appcalorias/shared';
import { useQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { consultarDisponibilidad } from '../../api/auth.ts';
import type { Disponibilidad } from './validacion.ts';

/** Pausa antes de consultar, para no mandar un pedido por cada letra. */
export const PAUSA_DISPONIBILIDAD_MS = 400;

function useValorConPausa(valor: string, ms: number): string {
  const [conPausa, setConPausa] = useState(valor);
  useEffect(() => {
    const t = setTimeout(() => setConPausa(valor), ms);
    return () => clearTimeout(t);
  }, [valor, ms]);
  return conPausa;
}

/**
 * Consulta si el usuario o el email están libres mientras se escribe. Solo consulta valores con
 * formato válido, y cada valor una sola vez (React Query lo recuerda 30 s).
 */
export function useDisponibilidad(campo: 'username' | 'email', valor: string): Disponibilidad {
  const esquema = campo === 'username' ? NombreUsuario : Email;
  const normalizado = esquema.safeParse(valor);
  const valido = normalizado.success ? normalizado.data : null;
  const conPausa = useValorConPausa(valido ?? '', PAUSA_DISPONIBILIDAD_MS);
  const listoParaConsultar = valido !== null && conPausa === valido;

  const consulta = useQuery({
    queryKey: ['disponibilidad', campo, conPausa],
    queryFn: () => consultarDisponibilidad({ [campo]: conPausa }),
    enabled: listoParaConsultar,
    staleTime: 30_000,
    retry: false,
  });

  if (valido === null) return 'desconocida';
  if (!listoParaConsultar || consulta.isFetching) return 'consultando';
  const libre = consulta.data?.[campo];
  if (libre === true) return 'libre';
  if (libre === false) return 'en_uso';
  return 'desconocida';
}
