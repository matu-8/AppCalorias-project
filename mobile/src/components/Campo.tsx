import { useState, type ComponentRef, type Ref } from 'react';
import { TextInput, View, type TextInputProps } from 'react-native';
import { useHueco } from './huecos.tsx';
import { useColores } from '../theme/ProveedorTema.tsx';
import { fuentes } from '../theme/colores.ts';
import { Texto } from './Texto.tsx';
import { Tilde } from './Tilde.tsx';

export interface CampoProps extends Omit<TextInputProps, 'style'> {
  /** Identificador estable: lo usan los tests y el granulado de la tarjeta. */
  id: string;
  etiqueta: string;
  /** Texto debajo del campo: una ayuda o un error. */
  ayuda?: string;
  ayudaEsError?: boolean;
  /** Muestra la tilde verde a la derecha. */
  correcto?: boolean;
  /**
   * Reserva siempre el lugar de la línea de ayuda, para que nada salte cuando aparece un mensaje.
   * Por defecto sí; el login no la reserva, como en la maqueta.
   */
  reservarAyuda?: boolean;
  ref?: Ref<ComponentRef<typeof TextInput>>;
}

/**
 * Campo de texto del diseño: etiqueta, caja de vidrio de 48 de alto con radio 13, tilde verde
 * cuando es válido y una línea de ayuda o error debajo (siempre reservada, para que nada salte).
 */
export function Campo({
  id,
  etiqueta,
  ayuda,
  ayudaEsError = false,
  correcto = false,
  reservarAyuda = true,
  ref,
  onFocus,
  onBlur,
  ...props
}: CampoProps) {
  const { placeholder, principal, error, textoSecundario } = useColores();
  const [enfocado, setEnfocado] = useState(false);
  const { caja, onLayout } = useHueco(id);
  const idAyuda = `${id}-ayuda`;

  return (
    <View>
      <Texto peso={500} className="mb-1.5 text-sm leading-[17px]" nativeID={`${id}-etiqueta`}>
        {etiqueta}
      </Texto>
      <View ref={caja} onLayout={onLayout} className="relative">
        <TextInput
          ref={ref}
          testID={id}
          accessibilityLabel={etiqueta}
          accessibilityHint={ayuda}
          aria-describedby={ayuda ? idAyuda : undefined}
          placeholderTextColor={placeholder}
          selectionColor={principal}
          cursorColor={principal}
          onFocus={(e) => {
            setEnfocado(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setEnfocado(false);
            onBlur?.(e);
          }}
          className={`h-12 rounded-control border bg-campo pl-3.5 pr-11 text-[15px] text-texto ${
            enfocado ? 'border-principal' : 'border-borde-campo'
          }`}
          // Fuente por estilo (ver Texto). El anillo de foco lo dibuja el campo: outlineWidth 0 evita el del navegador en la web.
          style={{ fontFamily: fuentes[400], outlineWidth: 0 }}
          {...props}
        />
        {enfocado && (
          <View pointerEvents="none" className="absolute -inset-[2px] rounded-[15px] border-2 border-principal" />
        )}
        {correcto && (
          <View pointerEvents="none" className="absolute right-[13px] top-[13px]" testID={`${id}-tilde`}>
            <Tilde />
          </View>
        )}
      </View>
      {(reservarAyuda || ayuda) && (
        <Texto
          nativeID={idAyuda}
          peso={500}
          accessibilityLiveRegion="polite"
          className="mt-1.5 min-h-4 text-xs leading-4"
          style={{ color: ayudaEsError ? error : textoSecundario }}
        >
          {ayuda ?? ''}
        </Texto>
      )}
    </View>
  );
}
