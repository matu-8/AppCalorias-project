// Medidas de la pantalla de acceso, tomadas de la maqueta de Claude Design (pantalla de 390 × 844).
// La pantalla las escala al tamaño del celular: lo horizontal por el ancho, lo vertical por el alto.
import { Easing } from 'react-native-reanimated';
import type { Modo } from '../../theme/colores.ts';

export const ANCHO_MAQUETA = 390;
export const ALTO_MAQUETA = 844;

export interface Elipse {
  x: number;
  y: number;
  ancho: number;
  alto: number;
}

/** Círculos difuminados del fondo, en coordenadas de la maqueta. La opacidad es la del color `manchas`. */
export const MANCHAS: Record<
  Modo,
  { arriba: Elipse; abajo: Elipse; medio: Elipse; medioRegistro: Elipse; opacidad: number; opacidadRegistro: number }
> = {
  claro: {
    arriba: { x: -112, y: -35, ancho: 367, alto: 339 },
    abajo: { x: -149, y: 495, ancho: 404, alto: 374 },
    medio: { x: 159, y: 197, ancho: 408, alto: 377 },
    medioRegistro: { x: -35, y: 210, ancho: 460, alto: 425 },
    opacidad: 0.55,
    opacidadRegistro: 0.85,
  },
  oscuro: {
    arriba: { x: -121, y: -28, ancho: 338, alto: 338 },
    abajo: { x: -108, y: 530, ancho: 354, alto: 354 },
    medio: { x: 185, y: 279, ancho: 295, alto: 295 },
    medioRegistro: { x: -35, y: 210, ancho: 460, alto: 425 },
    opacidad: 0.35,
    opacidadRegistro: 0.6,
  },
};

/** Tarjeta y título, en coordenadas de la maqueta. */
export const TARJETA = { margen: 20, arribaLogin: 252, arribaRegistro: 74 };
export const MARCA = { x: 24, y: 160, tamano: 75 };

/** Granulado de la tarjeta: opacidad de la textura (assets/images/grano-*.png). */
export const OPACIDAD_GRANO = 0.1;

/** Intensidad del blur de la tarjeta (expo-blur, de 0 a 100). */
export const BLUR_TARJETA = 60;

/** Curva de la maqueta: cubic-bezier(.22, 1, .36, 1), arranque rápido y frenada suave. */
export const CURVA = Easing.bezier(0.22, 1, 0.36, 1);

/**
 * Curva del cruce de tarjetas: arranca más suave que CURVA. Con CURVA casi todo el recorrido pasa en
 * los primeros 100 ms y la tarjeta parece saltar.
 */
export const CURVA_TARJETA = Easing.bezier(0.45, 0, 0.2, 1);

/**
 * Tiempos de la animación, en ms. Corregidos respecto de la maqueta:
 * - cada tarjeta trae su granulado, así que aparece y desaparece con ella;
 * - los campos entran con un escalonado corto (todo en menos de 0,3 s) y con su fondo a la vez.
 */
export const TIEMPOS = {
  manchaMedio: 950,
  manchasExtremos: 700,
  marca: 600,
  tarjeta: 600,
  retrasoTarjeta: 0,
  salidaCampos: 200,
  entradaCampos: 350,
  retrasoEntrada: 150,
  escalonado: 30,
  /** Pastilla del selector de tipo de cuenta al pasar de alumno a coach. */
  selectorTipo: 280,
};
