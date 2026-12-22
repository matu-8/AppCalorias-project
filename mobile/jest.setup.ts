// Preparación de Jest para la app.
//
// Reanimated necesita el hilo de UI nativo, que en Jest no existe, y su simulador oficial no carga
// junto con Nativewind. Como las animaciones se verifican en el celular y no con tests, acá se
// reemplaza por una versión mínima en la que todo queda directamente en su estado final.
import { jest } from '@jest/globals';

jest.mock('react-native-reanimated', () => {
  const { View, Text, ScrollView, Image } = jest.requireActual<typeof import('react-native')>('react-native');
  const identidad = <T,>(componente: T) => componente;
  const interpolate = (valor: number, entrada: number[], salida: number[]) => {
    const [a = 0, b = 1] = entrada;
    const [c = 0, d = 0] = salida;
    const t = b === a ? 0 : Math.min(1, Math.max(0, (valor - a) / (b - a)));
    return c + (d - c) * t;
  };
  return {
    __esModule: true,
    default: { View, Text, ScrollView, Image, createAnimatedComponent: identidad },
    createAnimatedComponent: identidad,
    useSharedValue: <T,>(valor: T) => ({ value: valor }),
    useAnimatedStyle: (estilo: () => object) => estilo(),
    withTiming: <T,>(valor: T) => valor,
    withDelay: <T,>(_ms: number, valor: T) => valor,
    useReducedMotion: () => true,
    interpolate,
    interpolateColor: (valor: number, _entrada: number[], salida: string[]) => (valor >= 0.5 ? salida[1] : salida[0]),
    Easing: { bezier: () => (t: number) => t },
  };
});
