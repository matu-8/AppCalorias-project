import { Text, type TextProps } from 'react-native';

const PESOS = {
  400: 'font-bricolage-400',
  500: 'font-bricolage-500',
  600: 'font-bricolage-600',
  700: 'font-bricolage-700',
  800: 'font-bricolage-800',
} as const;

const TONOS = {
  texto: 'text-texto',
  secundario: 'text-texto-secundario',
  principal: 'text-principal',
  sobrePrincipal: 'text-sobre-principal',
  error: 'text-error',
} as const;

/** ¿La clase ya trae un tamaño de letra? (text-xs … text-9xl o text-[15px]) */
const TAMANO = /(^|\s)text-(xs|sm|base|lg|\d*xl|\[\d)/;

export interface TextoProps extends TextProps {
  /** Peso de Bricolage Grotesque. Por defecto 400. */
  peso?: keyof typeof PESOS;
  /** Color del tema. Por defecto `texto`. No uses clases text-<color>: dos colores compiten y gana cualquiera. */
  tono?: keyof typeof TONOS;
  className?: string;
}

/**
 * Text de React Native con la fuente y el color del tema ya puestos. Las clases que se pasen se
 * agregan (tamaño, interlineado, márgenes); si no traen tamaño, usa 16 (`text-base`).
 */
export function Texto({ peso = 400, tono = 'texto', className = '', ...props }: TextoProps) {
  const tamano = TAMANO.test(className) ? '' : 'text-base';
  return <Text className={`${PESOS[peso]} ${TONOS[tono]} ${tamano} ${className}`} {...props} />;
}
