import { PixelRatio, StyleSheet } from 'react-native';
import granoClaro from '../../../assets/images/grano-claro.png';
import granoOscuro from '../../../assets/images/grano-oscuro.png';
import Svg, { Defs, Image, Mask, Pattern, Rect as SvgRect } from 'react-native-svg';
import { radios } from '../../theme/colores.ts';
import { useModo } from '../../theme/ProveedorTema.tsx';
import type { Rect } from '../../components/huecos.tsx';

const GRANO = { claro: granoClaro, oscuro: granoOscuro };
/**
 * Un pixel de la textura = un pixel de la pantalla. Si se dibujara a 128 puntos, en un celular con
 * densidad 3 cada grano se agranda tres veces y queda manchado.
 */
const LADO_TEXTURA = 128 / PixelRatio.get();

/**
 * Granulado fino de la tarjeta de vidrio: una textura que se repite, con huecos donde están los campos
 * (en la maqueta, "granulado que no pasa por los campos"). La opacidad la pone quien lo usa.
 *
 * `alto`: el de la vista más alta. En Android el SVG no se redibuja cuando la tarjeta crece, así que se
 * dibuja de entrada con el alto máximo y la tarjeta (overflow hidden) recorta lo que sobra.
 */
export function Granulado({ huecos, id, alto }: { huecos: Rect[]; id: string; alto: number }) {
  const modo = useModo();
  return (
    <Svg width="100%" height={alto} style={styles.svg} pointerEvents="none">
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

const styles = StyleSheet.create({
  svg: { position: 'absolute', top: 0, left: 0, right: 0 },
});
