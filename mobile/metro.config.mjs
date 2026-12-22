import { getDefaultConfig } from 'expo/metro-config';
import { withNativewind } from 'nativewind/metro';
import { VARIABLES_DE_COLOR } from './src/theme/colores.ts';

const config = getDefaultConfig(import.meta.dirname);
const resolverBase = config.resolver?.resolveRequest;

// Los colores cambian con el modo del celular (ProveedorTema), así que Nativewind no tiene que
// reemplazarlos por su valor al compilar.
const conNativewind = withNativewind(config, {
  inlineVariables: { exclude: VARIABLES_DE_COLOR },
});

// Nativewind cambia los `import ... from 'react-native'` de las dependencias por su propia versión de
// los componentes (para que acepten className). Esa versión no tiene `AssetRegistry`, que expo-asset
// necesita para cargar fuentes e imágenes: sin esto, en el celular la fuente no carga
// ("Cannot read property 'getAssetByID' of undefined"). expo-asset no dibuja nada, así que recibe
// el react-native original.
const DEPENDENCIAS_SIN_NATIVEWIND = /[\\/]node_modules[\\/]expo-asset[\\/]/;
const resolverNativewind = conNativewind.resolver.resolveRequest;

conNativewind.resolver.resolveRequest = (context, moduleName, platform) => {
  if (moduleName === 'react-native' && DEPENDENCIAS_SIN_NATIVEWIND.test(context.originModulePath)) {
    return (resolverBase ?? context.resolveRequest)(context, moduleName, platform);
  }
  return resolverNativewind(context, moduleName, platform);
};

export default conNativewind;
