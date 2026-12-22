// Posición de los campos dentro de cada formulario, para que el granulado no pase por ellos.
// Cada campo se mide relativo a su capa (login o registro) y avisa con `registrar`.
import { createContext, useCallback, useContext, useEffect, useRef, type ComponentRef, type ReactNode, type RefObject } from 'react';
import type { View } from 'react-native';

export interface Rect {
  x: number;
  y: number;
  ancho: number;
  alto: number;
}

interface ContextoHuecos {
  capa: RefObject<ComponentRef<typeof View> | null>;
  registrar: (id: string, rect: Rect | null) => void;
}

const Contexto = createContext<ContextoHuecos | null>(null);

/** Envuelve una capa de formulario y junta los rectángulos de sus campos. */
export function ProveedorHuecos({
  capa,
  onCambio,
  children,
}: {
  capa: RefObject<ComponentRef<typeof View> | null>;
  onCambio: (huecos: Rect[]) => void;
  children: ReactNode;
}) {
  const rects = useRef(new Map<string, Rect>());
  const registrar = useCallback(
    (id: string, rect: Rect | null) => {
      if (rect) rects.current.set(id, rect);
      else rects.current.delete(id);
      onCambio([...rects.current.values()]);
    },
    [onCambio],
  );
  return <Contexto.Provider value={{ capa, registrar }}>{children}</Contexto.Provider>;
}

/**
 * Para un campo: devuelve el ref de su caja y la función de onLayout que la mide relativa a la capa.
 * Fuera de un ProveedorHuecos (por ejemplo, en tests) no hace nada.
 */
export function useHueco(id: string) {
  const contexto = useContext(Contexto);
  const caja = useRef<ComponentRef<typeof View>>(null);

  const medir = useCallback(() => {
    const capa = contexto?.capa.current;
    if (!contexto || !capa || !caja.current) return;
    caja.current.measureLayout(capa, (x, y, ancho, alto) => contexto.registrar(id, { x, y, ancho, alto }));
  }, [contexto, id]);

  useEffect(() => () => contexto?.registrar(id, null), [contexto, id]);

  return { caja, onLayout: medir };
}
