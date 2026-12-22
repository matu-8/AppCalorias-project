import type { Usuario } from '@appcalorias/shared';
import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { cerrarSesion } from '../api/auth.ts';
import { BotonPrincipal } from '../components/Botones.tsx';
import { Texto } from '../components/Texto.tsx';

// Pantalla provisoria después de entrar. La reemplazan el onboarding (#14) y el dashboard (tramo 2).
export default function Inicio() {
  const queryClient = useQueryClient();
  const router = useRouter();
  const usuario = queryClient.getQueryData<Usuario>(['yo']);
  const [saliendo, setSaliendo] = useState(false);

  async function salir() {
    setSaliendo(true);
    await cerrarSesion();
    queryClient.clear();
    router.replace('/acceso');
  }

  return (
    <View className="flex-1 justify-center gap-4 bg-fondo px-6">
      <Texto peso={800} accessibilityRole="header" className="text-4xl">
        {usuario ? `Hola, ${usuario.firstname}` : 'Hola'}
      </Texto>
      <Texto tono="secundario">
        Iniciaste sesión{usuario ? ` como ${usuario.role}` : ''}. El onboarding y el dashboard llegan en las próximas issues.
      </Texto>
      <BotonPrincipal testID="cerrar-sesion" texto="Cerrar sesión" cargando={saliendo} onPress={salir} />
    </View>
  );
}
