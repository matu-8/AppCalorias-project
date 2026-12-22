/// <reference types="node" />
// Este test lee global.css del disco: es el único archivo de mobile que usa APIs de Node.
import { describe, expect, test } from '@jest/globals';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { colores, fuentes, radios, variablesDelModo, type Modo } from './colores.ts';

const css = readFileSync(join(__dirname, '..', 'global.css'), 'utf8');

/** Variables declaradas en un bloque del CSS (`@theme` o `:root`). */
function variablesDelBloque(selector: string): Record<string, string> {
  const inicio = css.indexOf(`${selector} {`);
  expect(inicio).toBeGreaterThanOrEqual(0);
  const bloque = css.slice(inicio, css.indexOf('}', inicio));
  return Object.fromEntries([...bloque.matchAll(/(--[\w-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2]!.trim()]));
}

const soloColores = (vars: Record<string, string>) =>
  Object.fromEntries(Object.entries(vars).filter(([nombre]) => nombre.startsWith('--color-')));

describe('global.css coincide con colores.ts', () => {
  test.each(['@theme', ':root'])('los colores de %s son los del modo claro', (selector) => {
    expect(soloColores(variablesDelBloque(selector))).toEqual(variablesDelModo('claro'));
  });

  test('los radios y las fuentes de @theme son los de colores.ts', () => {
    const theme = variablesDelBloque('@theme');
    expect(theme['--radius-tarjeta']).toBe(`${radios.tarjeta}px`);
    expect(theme['--radius-control']).toBe(`${radios.control}px`);
    for (const [peso, familia] of Object.entries(fuentes)) {
      expect(theme[`--font-bricolage-${peso}`]).toBe(`"${familia}"`);
    }
  });

  test('el modo oscuro define los mismos colores que el claro', () => {
    expect(Object.keys(colores.oscuro).sort()).toEqual(Object.keys(colores.claro).sort());
  });
});

// Contraste WCAG: mínimo 4.5:1 para texto (CLAUDE.md, Diseño).
function luminancia(hex: string): number {
  const canal = (i: number) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * canal(1) + 0.7152 * canal(3) + 0.0722 * canal(5);
}

function contraste(a: string, b: string): number {
  const [claro, oscuro] = [luminancia(a), luminancia(b)].sort((x, y) => y - x) as [number, number];
  return (claro + 0.05) / (oscuro + 0.05);
}

describe('contraste del texto (mínimo 4.5:1)', () => {
  const pares = [
    ['texto', 'fondo'],
    ['textoSecundario', 'fondo'],
    ['principal', 'fondo'],
    ['sobrePrincipal', 'principal'],
    ['error', 'fondo'],
  ] as const;

  test.each((['claro', 'oscuro'] as Modo[]).flatMap((modo) => pares.map(([texto, fondo]) => [modo, texto, fondo] as const)))(
    '%s: %s sobre %s',
    (modo, texto, fondo) => {
      expect(contraste(colores[modo][texto], colores[modo][fondo])).toBeGreaterThanOrEqual(4.5);
    },
  );
});
