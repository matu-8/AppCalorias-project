import '../global.css';

import {
  BricolageGrotesque_400Regular,
  BricolageGrotesque_500Medium,
  BricolageGrotesque_600SemiBold,
  BricolageGrotesque_700Bold,
  BricolageGrotesque_800ExtraBold,
  useFonts,
} from '@expo-google-fonts/bricolage-grotesque';
import { QueryClientProvider } from '@tanstack/react-query';
import { Stack, useRouter } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { escucharCierreDeSesion } from '../lib/api.ts';
import { clienteQuery } from '../lib/query.ts';
import { ProveedorTema, useColores } from '../theme/ProveedorTema.tsx';

// La pantalla de inicio queda visible hasta que carga la fuente, para que no se vea el texto saltar.
SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [fuentesListas, errorFuentes] = useFonts({
    BricolageGrotesque_400Regular,
    BricolageGrotesque_500Medium,
    BricolageGrotesque_600SemiBold,
    BricolageGrotesque_700Bold,
    BricolageGrotesque_800ExtraBold,
  });

  useEffect(() => {
    if (fuentesListas || errorFuentes) SplashScreen.hideAsync();
    // Sin este aviso, una fuente que no carga pasa desapercibida: la app sigue con la letra del sistema.
    if (errorFuentes) console.warn('No se pudo cargar Bricolage Grotesque:', errorFuentes.message);
  }, [fuentesListas, errorFuentes]);

  // Si la fuente no carga, la app sigue con la del sistema en lugar de quedarse en la pantalla de inicio.
  if (!fuentesListas && !errorFuentes) return null;

  return (
    <QueryClientProvider client={clienteQuery}>
      <ProveedorTema>
        <Pantallas />
      </ProveedorTema>
    </QueryClientProvider>
  );
}

function Pantallas() {
  const { fondo } = useColores();
  const router = useRouter();

  // Si la sesión vence y no se puede renovar, vuelve al login.
  useEffect(
    () =>
      escucharCierreDeSesion(() => {
        clienteQuery.clear();
        router.replace('/acceso');
      }),
    [router],
  );

  return (
    <>
      <StatusBar style="auto" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: fondo } }} />
    </>
  );
}
