import Svg, { Circle, Path } from 'react-native-svg';
import { useColores } from '../theme/ProveedorTema.tsx';

/** Círculo verde con tilde: el campo es válido (y, si corresponde, está disponible). */
export function Tilde({ tamano = 22 }: { tamano?: number }) {
  const { principal, sobrePrincipal } = useColores();
  return (
    <Svg width={tamano} height={tamano} viewBox="0 0 22 22" accessibilityRole="image" accessibilityLabel="Correcto">
      <Circle cx={11} cy={11} r={11} fill={principal} />
      <Path d="M6.5 11.3l3 3 6-6.3" fill="none" stroke={sobrePrincipal} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}
