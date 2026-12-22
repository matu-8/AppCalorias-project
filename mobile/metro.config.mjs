import { getDefaultConfig } from 'expo/metro-config';
import { withNativewind } from 'nativewind/metro';
import { VARIABLES_DE_COLOR } from './src/theme/colores.ts';

const config = getDefaultConfig(import.meta.dirname);

// Los colores cambian con el modo del celular (ProveedorTema), así que Nativewind no tiene que
// reemplazarlos por su valor al compilar.
export default withNativewind(config, {
  inlineVariables: { exclude: VARIABLES_DE_COLOR },
});
