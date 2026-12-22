// Pantalla de acceso: login y registro en la misma pantalla, para que la animación entre los dos
// sea continua, como en la maqueta (Login, Registro y Transición).
import type { Usuario } from '@appcalorias/shared';
import { useQueryClient } from '@tanstack/react-query';
import { BlurTargetView } from 'expo-blur';
import { useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { BackHandler, Keyboard, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, {
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ProveedorHuecos, type Rect } from '../../components/huecos.tsx';
import { Texto } from '../../components/Texto.tsx';
import { ALTO_MAQUETA, ANCHO_MAQUETA, CURVA, MARCA, OPACIDAD_GRANO, TARJETA, TIEMPOS } from './diseno.ts';
import { FormularioLogin } from './FormularioLogin.tsx';
import { FormularioRegistro } from './FormularioRegistro.tsx';
import { Granulado } from './Granulado.tsx';
import { Manchas } from './Manchas.tsx';
import { TarjetaVidrio } from './TarjetaVidrio.tsx';

type Vista = 'login' | 'registro';

/** En la web no hay adjustsFontSizeToFit: el título usa un tamaño que entra en el ancho de la maqueta. */
const TAMANO_MARCA_WEB = 64;

/** Capa de un formulario dentro de la tarjeta: mide su alto natural y junta los huecos de sus campos. */
function Capa({
  visible,
  onAlto,
  onHuecos,
  children,
}: {
  visible: boolean;
  onAlto: (alto: number) => void;
  onHuecos: (huecos: Rect[]) => void;
  children: ReactNode;
}) {
  const capa = useRef<ComponentRef<typeof View>>(null);
  const [alto, setAlto] = useState(0);
  return (
    <View
      ref={capa}
      onLayout={(e) => {
        setAlto(e.nativeEvent.layout.height);
        onAlto(e.nativeEvent.layout.height);
      }}
      pointerEvents={visible ? 'auto' : 'none'}
      accessibilityElementsHidden={!visible}
      importantForAccessibility={visible ? 'auto' : 'no-hide-descendants'}
      style={styles.capa}
    >
      <ProveedorHuecos capa={capa} version={alto} onCambio={onHuecos}>
        {children}
      </ProveedorHuecos>
    </View>
  );
}

export function PantallaAcceso() {
  const [vista, setVista] = useState<Vista>('login');
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const sx = width / ANCHO_MAQUETA;
  const sy = height / ALTO_MAQUETA;
  const sinMovimiento = useReducedMotion();
  const router = useRouter();
  const queryClient = useQueryClient();
  const objetivoBlur = useRef<ComponentRef<typeof View>>(null);

  // Altos naturales de cada formulario (los mide su capa) y huecos para el granulado.
  const [altoLogin, setAltoLogin] = useState(348);
  const [altoRegistro, setAltoRegistro] = useState(696);
  const [huecosLogin, setHuecosLogin] = useState<Rect[]>([]);
  const [huecosRegistro, setHuecosRegistro] = useState<Rect[]>([]);

  // Un valor animado por grupo, cada uno con su duración (ver TIEMPOS en diseno.ts). 0 = login, 1 = registro.
  const extremos = useSharedValue(0);
  const medio = useSharedValue(0);
  const marca = useSharedValue(0);
  const tarjeta = useSharedValue(0);
  const grano = useSharedValue(0);

  useEffect(() => {
    const destino = vista === 'registro' ? 1 : 0;
    const animar = (duracion: number, retraso = 0) =>
      sinMovimiento ? destino : withDelay(retraso, withTiming(destino, { duration: duracion, easing: CURVA }));
    extremos.value = animar(TIEMPOS.manchasExtremos);
    medio.value = animar(TIEMPOS.manchaMedio);
    marca.value = animar(TIEMPOS.marca);
    tarjeta.value = animar(TIEMPOS.tarjeta, TIEMPOS.retrasoTarjeta);
    // El granulado acompaña a la tarjeta desde el primer momento: no espera a que termine.
    grano.value = animar(TIEMPOS.granulado);
  }, [vista, sinMovimiento, extremos, medio, marca, tarjeta, grano]);

  const irA = useCallback((destino: Vista) => {
    Keyboard.dismiss();
    setVista(destino);
  }, []);

  // Botón atrás de Android: desde el registro vuelve al login.
  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (vista !== 'registro') return false;
      irA('login');
      return true;
    });
    return () => sub.remove();
  }, [vista, irA]);

  const alIniciarSesion = useCallback(
    (usuario: Usuario) => {
      queryClient.setQueryData(['yo'], usuario);
      router.replace('/inicio');
    },
    [queryClient, router],
  );

  const arribaLogin = TARJETA.arribaLogin * sy;
  const arribaRegistro = Math.max(insets.top + 12, TARJETA.arribaRegistro * sy);
  const margen = TARJETA.margen * sx;
  // En el registro la tarjeta puede ser más alta que la pantalla (o quedar tapada por el teclado): se desplaza.
  const altoContenido = vista === 'registro' ? Math.max(height, arribaRegistro + altoRegistro + insets.bottom + 24) : height;

  const estiloMarca = useAnimatedStyle(() => ({
    opacity: interpolate(marca.value, [0, 0.75], [1, 0], 'clamp'),
    transform: [{ translateY: interpolate(marca.value, [0, 1], [0, -28]) }, { scale: interpolate(marca.value, [0, 1], [1, 0.96]) }],
  }));
  const estiloTarjeta = useAnimatedStyle(() => ({
    top: interpolate(tarjeta.value, [0, 1], [arribaLogin, arribaRegistro]),
    height: interpolate(tarjeta.value, [0, 1], [altoLogin, altoRegistro]),
  }));
  const altoGrano = Math.max(altoLogin, altoRegistro);
  const estiloGranoLogin = useAnimatedStyle(() => ({ opacity: OPACIDAD_GRANO * (1 - grano.value) }));
  const estiloGranoRegistro = useAnimatedStyle(() => ({ opacity: OPACIDAD_GRANO * grano.value }));

  return (
    <View className="flex-1 bg-fondo">
      <BlurTargetView ref={objetivoBlur} style={StyleSheet.absoluteFill}>
        <Manchas extremos={extremos} medio={medio} />
      </BlurTargetView>

      <KeyboardAvoidingView style={styles.lleno} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView
          contentContainerStyle={{ height: altoContenido }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          bounces={false}
        >
          <Animated.View
            pointerEvents="none"
            accessibilityElementsHidden={vista === 'registro'}
            style={[styles.absoluto, { left: MARCA.x * sx, top: MARCA.y * sy }, estiloMarca]}
          >
            <Texto
              peso={800}
              accessibilityRole="header"
              numberOfLines={1}
              // La maqueta usa la versión variable de la fuente, más angosta en tamaños grandes: si no entra,
              // el título se achica hasta ocupar el ancho de la pantalla.
              adjustsFontSizeToFit
              style={{
                width: width - MARCA.x * sx * 2,
                fontSize: Platform.OS === 'web' ? TAMANO_MARCA_WEB * sx : MARCA.tamano * sx,
                lineHeight: MARCA.tamano * sx,
                letterSpacing: -3 * sx,
              }}
            >
              NutriTrack
            </Texto>
          </Animated.View>

          <Animated.View style={[styles.absoluto, { left: margen, right: margen }, estiloTarjeta]}>
            <TarjetaVidrio objetivoBlur={objetivoBlur}>
              <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, estiloGranoLogin]}>
                <Granulado id="grano-login" huecos={huecosLogin} alto={altoGrano} />
              </Animated.View>
              <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, estiloGranoRegistro]}>
                <Granulado id="grano-registro" huecos={huecosRegistro} alto={altoGrano} />
              </Animated.View>

              <Capa visible={vista === 'login'} onAlto={setAltoLogin} onHuecos={setHuecosLogin}>
                <FormularioLogin visible={vista === 'login'} onIrARegistro={() => irA('registro')} onSesionIniciada={alIniciarSesion} />
              </Capa>
              <Capa visible={vista === 'registro'} onAlto={setAltoRegistro} onHuecos={setHuecosRegistro}>
                <FormularioRegistro visible={vista === 'registro'} onIrALogin={() => irA('login')} onSesionIniciada={alIniciarSesion} />
              </Capa>
            </TarjetaVidrio>
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  lleno: { flex: 1 },
  absoluto: { position: 'absolute' },
  capa: { position: 'absolute', top: 0, left: 0, right: 0, paddingTop: 24, paddingHorizontal: 24, paddingBottom: 22 },
});
