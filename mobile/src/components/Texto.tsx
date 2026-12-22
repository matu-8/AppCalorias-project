import { Text, type TextProps } from 'react-native';

const PESOS = {
  400: 'font-bricolage-400',
  500: 'font-bricolage-500',
  600: 'font-bricolage-600',
  700: 'font-bricolage-700',
  800: 'font-bricolage-800',
} as const;

export interface TextoProps extends TextProps {
  /** Peso de Bricolage Grotesque. Por defecto 400. */
  peso?: keyof typeof PESOS;
  className?: string;
}

/**
 * Text de React Native con la fuente y el color del tema ya puestos.
 * Las clases que se pasen se agregan al final, así pueden cambiar el color o el tamaño.
 */
export function Texto({ peso = 400, className = '', ...props }: TextoProps) {
  return <Text className={`${PESOS[peso]} text-base text-texto ${className}`} {...props} />;
}
