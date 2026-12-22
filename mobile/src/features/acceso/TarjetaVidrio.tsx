import { BlurView } from 'expo-blur';
import type { ComponentRef, ReactNode, RefObject } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { radios } from '../../theme/colores.ts';
import { useColores, useModo } from '../../theme/ProveedorTema.tsx';
import { BLUR_TARJETA } from './diseno.ts';

/**
 * Fondo de la tarjeta de vidrio: blur de lo que hay detrás, la capa de `superficie` del tema y el borde.
 * El contenido (granulado y formularios) va como hijos, encima.
 *
 * `objetivoBlur`: en Android, el BlurTargetView que envuelve lo que hay detrás (las manchas).
 */
export function TarjetaVidrio({
  objetivoBlur,
  children,
}: {
  objetivoBlur: RefObject<ComponentRef<typeof View> | null>;
  children: ReactNode;
}) {
  const { superficie, borde } = useColores();
  const modo = useModo();
  return (
    <View style={[styles.tarjeta, { borderColor: borde }]}>
      <BlurView
        intensity={BLUR_TARJETA}
        // Sin tinte, en Android el blur aclara todo y en modo oscuro la tarjeta queda gris clara.
        tint={modo === 'oscuro' ? 'dark' : 'light'}
        blurTarget={objetivoBlur}
        // En Android 12 o más hace blur real; en versiones anteriores queda solo la capa translúcida.
        blurMethod={Platform.OS === 'android' ? 'dimezisBlurViewSdk31Plus' : undefined}
        style={StyleSheet.absoluteFill}
      />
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
