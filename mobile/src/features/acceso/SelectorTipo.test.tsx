import { describe, expect, jest, test } from '@jest/globals';
import type { Rol } from '@appcalorias/shared';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { useState } from 'react';
import { StyleSheet } from 'react-native';
import { colores } from '../../theme/colores.ts';
import { SelectorTipo } from './SelectorTipo.tsx';

function Prueba({ alCambiar }: { alCambiar: (rol: Rol) => void }) {
  const [valor, setValor] = useState<Rol>('alumno');
  return (
    <SelectorTipo
      valor={valor}
      onCambio={(rol) => {
        setValor(rol);
        alCambiar(rol);
      }}
    />
  );
}

const color = (texto: string) => StyleSheet.flatten(screen.getByText(texto).props.style).color;

describe('SelectorTipo', () => {
  test('arranca en alumno y pasa a coach: cambia la opción marcada y el color de los textos', async () => {
    const alCambiar = jest.fn();
    await render(<Prueba alCambiar={alCambiar} />);
    expect(screen.getByTestId('registro-tipo-alumno').props.accessibilityState).toEqual({ checked: true });
    expect(color('Alumno')).toBe(colores.claro.sobrePrincipal);
    expect(color('Coach')).toBe(colores.claro.texto);

    await fireEvent.press(screen.getByTestId('registro-tipo-coach'));

    expect(alCambiar).toHaveBeenCalledWith('coach');
    expect(screen.getByTestId('registro-tipo-coach').props.accessibilityState).toEqual({ checked: true });
    expect(screen.getByTestId('registro-tipo-alumno').props.accessibilityState).toEqual({ checked: false });
    expect(color('Coach')).toBe(colores.claro.sobrePrincipal);
    expect(color('Alumno')).toBe(colores.claro.texto);
  });
});
