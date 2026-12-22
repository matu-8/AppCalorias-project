// Tema de la app: el único lugar donde se definen los colores, los radios y la fuente.
// Para cambiar un color, cambialo acá y en src/global.css (`@theme` y `:root`, con el valor claro).
// Un test verifica que los dos archivos coincidan.
//
// Los colores van por función, no por valor: `principal` es el verde de los botones en los dos modos,
// aunque el tono cambie. En las pantallas se usan como clases de Tailwind (`bg-fondo`, `text-texto`,
// `border-borde-campo`) y, donde no hay clases (tinte del blur, barra de estado), con useColores().

export type Modo = 'claro' | 'oscuro';

export const colores = {
  claro: {
    fondo: '#E8F1F2',
    texto: '#001A23',
    textoSecundario: '#31493C',
    /** Botones, links y foco. */
    principal: '#097463',
    /** Texto sobre `principal`. */
    sobrePrincipal: '#E8F1F2',
    acento: '#8BCFAD',
    /** Círculos difuminados del fondo. */
    manchas: '#7A9E7E',
    /** Capa de las tarjetas de vidrio, sobre el blur. */
    superficie: 'rgba(232,241,242,0.55)',
    /** Fondo de los campos de texto. */
    campo: 'rgba(255,255,255,0.45)',
    /** Borde de las tarjetas de vidrio. */
    borde: 'rgba(255,255,255,0.85)',
    bordeCampo: 'rgba(0,26,35,0.18)',
    placeholder: 'rgba(0,26,35,0.55)',
    error: '#A3271C',
  },
  oscuro: {
    fondo: '#001A23',
    texto: '#E8F1F2',
    textoSecundario: '#B3C9C4',
    principal: '#8BCFAD',
    sobrePrincipal: '#001A23',
    acento: '#097463',
    manchas: '#7A9E7E',
    superficie: 'rgba(0,26,35,0.45)',
    campo: 'rgba(232,241,242,0.07)',
    borde: 'rgba(232,241,242,0.14)',
    bordeCampo: 'rgba(232,241,242,0.3)',
    placeholder: 'rgba(179,201,196,0.8)',
    error: '#FF8A7A',
  },
} as const satisfies Record<Modo, Record<string, string>>;

export type NombreColor = keyof typeof colores.claro;
export type Paleta = Record<NombreColor, string>;

/** Variable CSS de un color: textoSecundario → --color-texto-secundario. */
export function variableCss(nombre: NombreColor): `--color-${string}` {
  return `--color-${nombre.replace(/[A-Z]/g, (letra) => `-${letra.toLowerCase()}`)}`;
}

/** Todas las variables de color con su valor para un modo, para VariableContextProvider. */
export function variablesDelModo(modo: Modo): Record<`--${string}`, string> {
  const paleta: Paleta = colores[modo];
  const variables: Record<`--${string}`, string> = {};
  for (const nombre of Object.keys(paleta) as NombreColor[]) {
    variables[variableCss(nombre)] = paleta[nombre];
  }
  return variables;
}

/** Nombres de las variables que cambian con el modo: Nativewind no tiene que fijarlas al compilar. */
export const VARIABLES_DE_COLOR = (Object.keys(colores.claro) as NombreColor[]).map(variableCss);

/** Radios del diseño, en px. En clases: `rounded-tarjeta` y `rounded-control`. */
export const radios = {
  tarjeta: 26,
  control: 13,
} as const;

/**
 * Bricolage Grotesque, una familia por peso: en Android las fuentes cargadas no cambian de peso
 * con fontWeight. En clases: `font-bricolage-400` … `font-bricolage-800`.
 */
export const fuentes = {
  400: 'BricolageGrotesque_400Regular',
  500: 'BricolageGrotesque_500Medium',
  600: 'BricolageGrotesque_600SemiBold',
  700: 'BricolageGrotesque_700Bold',
  800: 'BricolageGrotesque_800ExtraBold',
} as const;
