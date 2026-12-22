import { ActivityIndicator, Pressable, type PressableProps } from 'react-native';
import { useColores } from '../theme/ProveedorTema.tsx';
import { Texto } from './Texto.tsx';

interface BotonProps extends Omit<PressableProps, 'children'> {
  texto: string;
  /** Mientras espera la respuesta: muestra un indicador y no acepta otro toque. */
  cargando?: boolean;
}

/** Botón principal del diseño: 52 de alto, radio 13, color `principal`. */
export function BotonPrincipal({ texto, cargando = false, disabled, ...props }: BotonProps) {
  const { sobrePrincipal } = useColores();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ busy: cargando, disabled: disabled || cargando }}
      disabled={disabled || cargando}
      className="h-[52px] flex-row items-center justify-center gap-2 rounded-control bg-principal active:opacity-85"
      {...props}
    >
      {cargando && <ActivityIndicator color={sobrePrincipal} />}
      <Texto peso={700} tono="sobrePrincipal" className="text-base">
        {texto}
      </Texto>
    </Pressable>
  );
}

/** Link dentro de un texto ("¿No tenés cuenta? Registrate"). */
export function Enlace({ texto, ...props }: BotonProps) {
  return (
    <Pressable accessibilityRole="link" hitSlop={10} {...props}>
      <Texto peso={600} tono="principal" className="text-[15px] leading-[18px] underline">
        {texto}
      </Texto>
    </Pressable>
  );
}
