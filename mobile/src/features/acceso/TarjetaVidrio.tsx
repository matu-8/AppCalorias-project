import { BlurView } from 'expo-blur';
import type { ReactNode } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { radios } from '../../theme/colores.ts';
import { useColores, useModo } from '../../theme/ProveedorTema.tsx';
import { BLUR_TARJETA } from './diseno.ts';

/**
 * Fondo de la tarjeta de vidrio: blur de lo que hay detrás, la capa de `superficie` del tema y el borde.
 * El contenido (granulado y formularios) va como hijos, encima.
 *
 * En Android no hay blur: el de expo-blur agrega su propio tinte gris (la tarjeta quedaba blanquecina)
 * y vuelve a calcular el desenfoque en cada cuadro mientras las manchas se mueven, lo que trababa la
 * transición. Como las manchas ya son degradados suaves, la capa translúcida sola se ve casi igual.
 */
export function TarjetaVidrio({ children }: { children: ReactNode }) {
  const { superficie, borde } = useColores();
  const modo = useModo();
  return (
    <View style={[styles.tarjeta, { borderColor: borde }]}>
      {Platform.OS !== 'android' && (
        <BlurView intensity={BLUR_TARJETA} tint={modo === 'oscuro' ? 'dark' : 'light'} style={StyleSheet.absoluteFill} />
      )}
      <View style={[StyleSheet.absoluteFill, { backgroundColor: superficie }]} />
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  tarjeta: {
    flex: 1,
    borderRadius: radios.tarjeta,
    borderWidth: 1,
    overflow: 'hidden',
  },
});
