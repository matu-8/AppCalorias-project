import { StyleSheet, useWindowDimensions } from 'react-native';
import Animated, { interpolate, useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import Svg, { Defs, Ellipse, RadialGradient, Stop } from 'react-native-svg';
import { useColores, useModo } from '../../theme/ProveedorTema.tsx';
import { ALTO_MAQUETA, ANCHO_MAQUETA, MANCHAS, type Elipse } from './diseno.ts';

/** Margen alrededor de la elipse para que el difuminado no se corte (como el blur de 60 px de la maqueta). */
const DIFUMINADO = 90;

/**
 * Una mancha: elipse con degradado radial que va del color pleno en el centro a transparente en el borde.
 * Es el equivalente del `filter: blur(60px)` de la maqueta, que React Native no tiene.
 */
function Mancha({ ancho, alto, color, id }: { ancho: number; alto: number; color: string; id: string }) {
  const w = ancho + DIFUMINADO * 2;
  const h = alto + DIFUMINADO * 2;
  return (
    <Svg width={w} height={h}>
      <Defs>
        <RadialGradient id={id} cx="50%" cy="50%" rx="50%" ry="50%">
          <Stop offset="0" stopColor={color} stopOpacity={1} />
          <Stop offset="0.5" stopColor={color} stopOpacity={0.92} />
          <Stop offset="0.78" stopColor={color} stopOpacity={0.45} />
          <Stop offset="1" stopColor={color} stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Ellipse cx={w / 2} cy={h / 2} rx={w / 2} ry={h / 2} fill={`url(#${id})`} />
    </Svg>
  );
}

interface Escala {
  sx: number;
  sy: number;
}

function ubicar({ x, y }: Elipse, { sx, sy }: Escala) {
  return { left: x * sx - DIFUMINADO, top: y * sy - DIFUMINADO };
}

/**
 * Las tres manchas del fondo.
 * - `extremos` (0 → 1): las de arriba y abajo se achican, se corren y desaparecen.
 * - `medio` (0 → 1): la del medio crece, se mueve al centro y se intensifica.
 */
export function Manchas({ extremos, medio }: { extremos: SharedValue<number>; medio: SharedValue<number> }) {
  const { width, height } = useWindowDimensions();
  const escala = { sx: width / ANCHO_MAQUETA, sy: height / ALTO_MAQUETA };
  const modo = useModo();
  const { manchas: color } = useColores();
  const d = MANCHAS[modo];

  const desde = d.medio;
  const hasta = d.medioRegistro;
  const centro = (e: Elipse) => ({ x: (e.x + e.ancho / 2) * escala.sx, y: (e.y + e.alto / 2) * escala.sy });
  const c0 = centro(desde);
  const c1 = centro(hasta);

  const estiloArriba = useAnimatedStyle(() => ({
    opacity: interpolate(extremos.value, [0, 0.78], [1, 0], 'clamp'),
    transform: [
      { translateX: interpolate(extremos.value, [0, 1], [0, -40 * escala.sx]) },
      { translateY: interpolate(extremos.value, [0, 1], [0, -60 * escala.sy]) },
      { scale: interpolate(extremos.value, [0, 1], [1, 0.55]) },
    ],
  }));
  const estiloAbajo = useAnimatedStyle(() => ({
    opacity: interpolate(extremos.value, [0, 0.78], [1, 0], 'clamp'),
    transform: [
      { translateX: interpolate(extremos.value, [0, 1], [0, -40 * escala.sx]) },
      { translateY: interpolate(extremos.value, [0, 1], [0, 60 * escala.sy]) },
      { scale: interpolate(extremos.value, [0, 1], [1, 0.55]) },
    ],
  }));
  const estiloMedio = useAnimatedStyle(() => ({
    opacity: interpolate(medio.value, [0, 1], [d.opacidad, d.opacidadRegistro]),
    transform: [
      { translateX: interpolate(medio.value, [0, 1], [0, c1.x - c0.x]) },
      { translateY: interpolate(medio.value, [0, 1], [0, c1.y - c0.y]) },
      { scaleX: interpolate(medio.value, [0, 1], [1, (hasta.ancho * escala.sx + DIFUMINADO * 2) / (desde.ancho * escala.sx + DIFUMINADO * 2)]) },
      { scaleY: interpolate(medio.value, [0, 1], [1, (hasta.alto * escala.sy + DIFUMINADO * 2) / (desde.alto * escala.sy + DIFUMINADO * 2)]) },
    ],
  }));

  const tam = (e: Elipse) => ({ ancho: e.ancho * escala.sx, alto: e.alto * escala.sy });

  return (
    <Animated.View pointerEvents="none" style={StyleSheet.absoluteFill} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Animated.View style={[styles.mancha, ubicar(d.arriba, escala), { opacity: d.opacidad }]}>
        <Animated.View style={estiloArriba}>
          <Mancha id="mancha-arriba" color={color} {...tam(d.arriba)} />
        </Animated.View>
      </Animated.View>
      <Animated.View style={[styles.mancha, ubicar(d.abajo, escala), { opacity: d.opacidad }]}>
        <Animated.View style={estiloAbajo}>
          <Mancha id="mancha-abajo" color={color} {...tam(d.abajo)} />
        </Animated.View>
      </Animated.View>
      <Animated.View style={[styles.mancha, ubicar(desde, escala), estiloMedio]}>
        <Mancha id="mancha-medio" color={color} {...tam(desde)} />
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  mancha: { position: 'absolute' },
});
