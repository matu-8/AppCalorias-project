// Imports de imágenes: Metro los convierte en una fuente para <Image>.
declare module '*.png' {
  const fuente: import('react-native').ImageSourcePropType;
  export default fuente;
}
