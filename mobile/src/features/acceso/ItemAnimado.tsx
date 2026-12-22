import { useEffect, type ReactNode } from 'react';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { CURVA, TIEMPOS } from './diseno.ts';

/**
 * Una fila del formulario (título, campo, botón) que entra y sale con la animación de la maqueta,
 * corregida: el escalonado entre filas es corto y el fondo del campo aparece junto con su texto.
 *
 * - Al entrar: sube 14 px mientras aparece, después de `retrasoEntrada` + `indice` × `escalonado`.
 * - Al salir: sube 8 px mientras desaparece, sin escalonar.
 */
export function ItemAnimado({ visible, indice, children }: { visible: boolean; indice: number; children: ReactNode }) {
  const sinMovimiento = useReducedMotion();
  const progreso = useSharedValue(visible ? 1 : 0);

  useEffect(() => {
    if (sinMovimiento) {
      progreso.value = visible ? 1 : 0;
      return;
    }
    progreso.value = visible
      ? withDelay(
          TIEMPOS.retrasoEntrada + indice * TIEMPOS.escalonado,
          withTiming(1, { duration: TIEMPOS.entradaCampos, easing: CURVA }),
        )
      : withTiming(0, { duration: TIEMPOS.salidaCampos, easing: CURVA });
  }, [visible, indice, sinMovimiento, progreso]);

  const estilo = useAnimatedStyle(() => ({
    opacity: progreso.value,
    // Entra desde abajo (+14) y sale hacia arriba (−8), como en la maqueta.
    transform: [{ translateY: visible ? (1 - progreso.value) * 14 : (1 - progreso.value) * -8 }],
  }));

  return <Animated.View style={estilo}>{children}</Animated.View>;
}
