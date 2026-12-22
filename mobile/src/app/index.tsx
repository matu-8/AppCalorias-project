import { View } from 'react-native';
import { Texto } from '../components/Texto.tsx';

// Pantalla provisoria para que la app arranque con el tema. La reemplaza el login (issue #13).
export default function Index() {
  return (
    <View className="flex-1 items-center justify-center gap-3 bg-fondo px-6">
      <Texto peso={800} className="text-5xl">
        NutriTrack
      </Texto>
      <Texto className="text-texto-secundario">Base de la app lista</Texto>
      <View className="mt-4 h-[52px] w-full items-center justify-center rounded-control bg-principal">
        <Texto peso={700} className="text-sobre-principal">
          Ingresar
        </Texto>
      </View>
    </View>
  );
}
