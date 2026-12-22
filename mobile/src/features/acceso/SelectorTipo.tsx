import type { Rol } from '@appcalorias/shared';
import { Pressable, View } from 'react-native';
import { Texto } from '../../components/Texto.tsx';
import { useHueco } from '../../components/huecos.tsx';

const OPCIONES: { valor: Rol; texto: string }[] = [
  { valor: 'alumno', texto: 'Alumno' },
  { valor: 'coach', texto: 'Coach' },
];

/** Tipo de cuenta: dos botones en una caja de vidrio; el elegido va en color `principal`. */
export function SelectorTipo({ valor, onCambio }: { valor: Rol; onCambio: (rol: Rol) => void }) {
  const { caja, onLayout } = useHueco('registro-tipo');
  return (
    <View>
      <Texto peso={500} className="mb-1.5 text-sm leading-[17px]" nativeID="registro-tipo-etiqueta">
        Tipo de cuenta
      </Texto>
      <View
        ref={caja}
        onLayout={onLayout}
        accessibilityRole="radiogroup"
        aria-labelledby="registro-tipo-etiqueta"
        className="flex-row gap-1 rounded-control border border-borde-campo bg-campo p-1"
      >
        {OPCIONES.map((opcion) => {
          const elegido = opcion.valor === valor;
          return (
            <Pressable
              key={opcion.valor}
              testID={`registro-tipo-${opcion.valor}`}
              accessibilityRole="radio"
              accessibilityState={{ checked: elegido }}
              onPress={() => onCambio(opcion.valor)}
              className={`h-10 flex-1 items-center justify-center rounded-[10px] ${elegido ? 'bg-principal' : ''}`}
            >
              <Texto peso={elegido ? 700 : 500} tono={elegido ? 'sobrePrincipal' : 'texto'} className="text-[15px]">
                {opcion.texto}
              </Texto>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
