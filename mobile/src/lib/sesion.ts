import type { TokensRespuesta } from '@appcalorias/shared';
import * as SecureStore from 'expo-secure-store';

// Los tokens se guardan en el almacenamiento cifrado del celular (Keychain en iOS, Keystore en Android).
const CLAVE_ACCESO = 'appcalorias.access_token';
const CLAVE_RENOVACION = 'appcalorias.refresh_token';

/** Dónde vive la sesión. El cliente HTTP lo recibe así para poder probarlo sin el celular. */
export interface AlmacenSesion {
  leer(): Promise<TokensRespuesta | null>;
  guardar(tokens: TokensRespuesta): Promise<void>;
  borrar(): Promise<void>;
}

export const sesion: AlmacenSesion = {
  async leer() {
    const [access_token, refresh_token] = await Promise.all([
      SecureStore.getItemAsync(CLAVE_ACCESO),
      SecureStore.getItemAsync(CLAVE_RENOVACION),
    ]);
    return access_token && refresh_token ? { access_token, refresh_token } : null;
  },

  async guardar({ access_token, refresh_token }) {
    await Promise.all([
      SecureStore.setItemAsync(CLAVE_ACCESO, access_token),
      SecureStore.setItemAsync(CLAVE_RENOVACION, refresh_token),
    ]);
  },

  async borrar() {
    await Promise.all([SecureStore.deleteItemAsync(CLAVE_ACCESO), SecureStore.deleteItemAsync(CLAVE_RENOVACION)]);
  },
};
