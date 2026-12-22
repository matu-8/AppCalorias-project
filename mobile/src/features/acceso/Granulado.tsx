import { StyleSheet } from 'react-native';
import granoClaro from '../../../assets/images/grano-claro.png';
import granoOscuro from '../../../assets/images/grano-oscuro.png';
import Svg, { Defs, Image, Mask, Pattern, Rect as SvgRect } from 'react-native-svg';
import { radios } from '../../theme/colores.ts';
import { useModo } from '../../theme/ProveedorTema.tsx';
import type { Rect } from '../../components/huecos.tsx';

const GRANO = { claro: granoClaro, oscuro: granoOscuro };
const LADO_TEXTURA = 128;

/**
 * Granulado fino de la tarjeta de vidrio: una textura que se repite, con huecos donde están los campos
 * (en la maqueta, "granulado que no pasa por los campos"). La opacidad la pone quien lo usa.
 */
export function Granulado({ huecos, id }: { huecos: Rect[]; id: string }) {
  const modo = useModo();
  return (
    <Svg width="100%" height="100%" style={StyleSheet.absoluteFill} pointerEvents="none">
      <Defs>
        <Pattern id={`${id}-textura`} patternUnits="userSpaceOnUse" width={LADO_TEXTURA} height={LADO_TEXTURA}>
          <Image href={GRANO[modo]} width={LADO_TEXTURA} height={LADO_TEXTURA} />
        </Pattern>
        <Mask id={`${id}-mascara`}>
          <SvgRect width="100%" height="100%" fill="white" />
          {huecos.map((h, i) => (
            <SvgRect key={i} x={h.x} y={h.y} width={h.ancho} height={h.alto} rx={radios.control} fill="black" />
          ))}
        </Mask>
      </Defs>
      <SvgRect width="100%" height="100%" fill={`url(#${id}-textura)`} mask={`url(#${id}-mascara)`} />
    </Svg>
  );
}
