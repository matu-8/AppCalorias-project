import type { Rol } from '@appcalorias/shared';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  interpolateColor,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { Texto } from '../../components/Texto.tsx';
import { useHueco } from '../../components/huecos.tsx';
import { fuentes } from '../../theme/colores.ts';
import { useColores } from '../../theme/ProveedorTema.tsx';
import { CURVA, TIEMPOS } from './diseno.ts';

const OPCIONES: { valor: Rol; texto: string }[] = [
  { valor: 'alumno', texto: 'Alumno' },
  { valor: 'coach', texto: 'Coach' },
];

/** Relleno interno de la caja y espacio entre los dos botones (p-1 y gap-1). */
const RELLENO = 4;

/**
 * Tipo de cuenta: dos botones en una caja de vidrio. Una pastilla en color `principal` marca el elegido
 * y se desliza de uno al otro; el color de cada texto cambia a la par.
 */
export function SelectorTipo({ valor, onCambio }: { valor: Rol; onCambio: (rol: Rol) => void }) {
  const { caja, onLayout } = useHueco('registro-tipo');
  const sinMovimiento = useReducedMotion();
  const { principal } = useColores();
  // 0 = alumno, 1 = coach.
  const posicion = useSharedValue(valor === 'coach' ? 1 : 0);
  // Ancho de cada botón: se mide la caja y se reparte (la pastilla es absoluta y necesita el número).
  const [anchoBoton, setAnchoBoton] = useState(0);

  useEffect(() => {
    const destino = valor === 'coach' ? 1 : 0;
    posicion.value = sinMovimiento ? destino : withTiming(destino, { duration: TIEMPOS.selectorTipo, easing: CURVA });
  }, [valor, sinMovimiento, posicion]);

  const estiloPastilla = useAnimatedStyle(() => ({
    transform: [{ translateX: posicion.value * (anchoBoton + RELLENO) }],
  }));

  return (
    <View>
      <Texto peso={500} className="mb-1.5 text-sm leading-[17px]" nativeID="registro-tipo-etiqueta">
        Tipo de cuenta
      </Texto>
      <View
        ref={caja}
        onLayout={(e) => {
          onLayout();
          // Ancho interno (sin borde de 1 ni relleno) menos el espacio entre botones, dividido en dos.
          setAnchoBoton((e.nativeEvent.layout.width - 2 - RELLENO * 3) / 2);
        }}
        accessibilityRole="radiogroup"
        aria-labelledby="registro-tipo-etiqueta"
        className="flex-row gap-1 rounded-control border border-borde-campo bg-campo p-1"
      >
        {anchoBoton > 0 && (
          <Animated.View
            pointerEvents="none"
            style={[styles.pastilla, { width: anchoBoton, backgroundColor: principal }, estiloPastilla]}
          />
        )}
        {OPCIONES.map((opcion, i) => (
          <Pressable
            key={opcion.valor}
            testID={`registro-tipo-${opcion.valor}`}
            accessibilityRole="radio"
            accessibilityState={{ checked: opcion.valor === valor }}
            onPress={() => onCambio(opcion.valor)}
            className="h-10 flex-1 items-center justify-center rounded-[10px]"
          >
            <TextoOpcion texto={opcion.texto} posicion={posicion} indice={i} />
          </Pressable>
        ))}
      </View>
    </View>
  );
}

/** Texto de una opción: pasa de `texto` a `sobrePrincipal` a medida que la pastilla llega. */
function TextoOpcion({ texto, posicion, indice }: { texto: string; posicion: SharedValue<number>; indice: number }) {
  const colores = useColores();
  const estilo = useAnimatedStyle(() => {
    // Cuánto tiene la pastilla encima: 1 cuando está sobre esta opción, 0 cuando está sobre la otra.
    const elegido = indice === 0 ? 1 - posicion.value : posicion.value;
    return { color: interpolateColor(elegido, [0, 1], [colores.texto, colores.sobrePrincipal]) };
  });
  // Peso fijo (600) en las dos: si cambiara de 500 a 700 al elegir, el texto saltaría a mitad del deslizamiento.
  return <Animated.Text style={[styles.texto, estilo]}>{texto}</Animated.Text>;
}

const styles = StyleSheet.create({
  pastilla: {
    position: 'absolute',
    top: RELLENO,
    left: RELLENO,
    bottom: RELLENO,
    borderRadius: 10,
  },
  texto: {
    fontFamily: fuentes[600],
    fontSize: 15,
  },
});
