import { describe, expect, test } from '@jest/globals';
import { render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import { fuentes } from '../theme/colores.ts';
import { Texto } from './Texto.tsx';

describe('Texto', () => {
  test('pone la familia de Bricolage del peso por estilo', async () => {
    await render(<Texto peso={700}>Hola</Texto>);
    expect(StyleSheet.flatten(screen.getByText('Hola').props.style).fontFamily).toBe(fuentes[700]);
  });

  test('sin peso usa la de 400 y respeta el estilo que se le pasa', async () => {
    await render(<Texto style={{ letterSpacing: -1 }}>Chau</Texto>);
    const estilo = StyleSheet.flatten(screen.getByText('Chau').props.style);
    expect(estilo.fontFamily).toBe(fuentes[400]);
    expect(estilo.letterSpacing).toBe(-1);
  });
});
