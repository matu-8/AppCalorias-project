import { Text, type TextProps } from 'react-native';
import { fuentes } from '../theme/colores.ts';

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
  peso?: keyof typeof fuentes;
  /** Color del tema. Por defecto `texto`. No uses clases text-<color>: dos colores compiten y gana cualquiera. */
  tono?: keyof typeof TONOS;
  className?: string;
}

/**
 * Text de React Native con la fuente y el color del tema ya puestos. Las clases que se pasen se
 * agregan (tamaño, interlineado, márgenes); si no traen tamaño, usa 16 (`text-base`).
 */
export function Texto({ peso = 400, tono = 'texto', className = '', style, ...props }: TextoProps) {
  const tamano = TAMANO.test(className) ? '' : 'text-base';
  // La fuente va por estilo y no con las clases font-bricolage-*: en Android, Nativewind pasa el nombre
  // de la familia con comillas y el sistema no la encuentra (cae en Roboto).
  return <Text className={`${TONOS[tono]} ${tamano} ${className}`} style={[{ fontFamily: fuentes[peso] }, style]} {...props} />;
}
