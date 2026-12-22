// Rutas de la API del tramo 1. El backend las usa tal cual en Express (con los :parametros)
// y la app arma la dirección con rellenarRuta().

export const PREFIJO_API = '/api/v1';

export const RUTAS = {
  registro: '/auth/registro', //            POST  público
  login: '/auth/login', //                  POST  público
  refresh: '/auth/refresh', //              POST  público (con refresh_token)
  logout: '/auth/logout', //                POST  público (con refresh_token)
  disponibilidad: '/auth/disponibilidad', // GET   público
  yo: '/yo', //                             GET   con sesión
  onboarding: '/onboarding', //             POST  alumno
  vinculos: '/vinculos', //                 GET   con sesión · POST coach
  desvincular: '/vinculos/:vinculo_id/desvincular', // POST coach o alumno del vínculo
  pesajes: '/alumnos/:alumno_id/pesajes', //          GET, POST el alumno o su coach
  pesaje: '/alumnos/:alumno_id/pesajes/:pesaje_id', // PATCH el alumno o su coach
} as const;

export type Ruta = (typeof RUTAS)[keyof typeof RUTAS];

/** Reemplaza los :parametros, por ejemplo rellenarRuta(RUTAS.pesajes, { alumno_id: id }). */
export function rellenarRuta(ruta: Ruta, parametros: Record<string, string> = {}): string {
  return ruta.replace(/:([a-z_]+)/g, (_, nombre: string) => {
    const valor = parametros[nombre];
    if (valor === undefined) throw new Error(`Falta el parámetro "${nombre}" para ${ruta}`);
    return encodeURIComponent(valor);
  });
}
