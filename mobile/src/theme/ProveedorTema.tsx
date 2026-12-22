import { VariableContextProvider } from 'nativewind';
import type { ReactNode } from 'react';
import { useColorScheme } from 'react-native';
import { colores, variablesDelModo, type Modo, type Paleta } from './colores.ts';

/** Modo del celular: claro u oscuro. */
export function useModo(): Modo {
  return useColorScheme() === 'dark' ? 'oscuro' : 'claro';
}

/** Colores del modo actual, para lo que no acepta clases (tinte del blur, barra de estado, degradados). */
export function useColores(): Paleta {
  return colores[useModo()];
}

/** Aplica los colores del modo actual a todas las clases de Tailwind de la app. */
export function ProveedorTema({ children }: { children: ReactNode }) {
  const modo = useModo();
  return <VariableContextProvider value={variablesDelModo(modo)}>{children}</VariableContextProvider>;
}
