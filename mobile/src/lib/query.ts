import { QueryClient } from '@tanstack/react-query';
import { aErrorApi } from './errores.ts';

/** Reintenta hasta 2 veces, salvo los errores del pedido: un "Este email está en uso" no se arregla reintentando. */
export function deberiaReintentar(intentosFallidos: number, error: unknown): boolean {
  return intentosFallidos < 2 && !aErrorApi(error).esDelPedido;
}

export const clienteQuery = new QueryClient({
  defaultOptions: {
    queries: { retry: deberiaReintentar },
    mutations: { retry: false },
  },
});
