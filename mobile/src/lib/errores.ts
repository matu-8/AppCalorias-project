import { MENSAJE_ERROR, RespuestaError, type CodigoError } from '@appcalorias/shared';
import { isAxiosError } from 'axios';

/** Códigos del contrato, más SIN_CONEXION para cuando el pedido ni siquiera llega al servidor. */
export type CodigoErrorApp = CodigoError | 'SIN_CONEXION';

/**
 * Error de la API ya interpretado, con el formato del contrato. Las pantallas usan `codigo`
 * para decidir qué hacer, muestran `mensaje` y marcan los campos de `campos`.
 */
export class ErrorApi extends Error {
  readonly codigo: CodigoErrorApp;
  readonly estado: number | null;
  readonly campos: Record<string, string[]>;

  constructor(codigo: CodigoErrorApp, mensaje: string, estado: number | null = null, campos: Record<string, string[]> = {}) {
    super(mensaje);
    this.name = 'ErrorApi';
    this.codigo = codigo;
    this.estado = estado;
    this.campos = campos;
  }

  /** Errores del pedido (400 a 499): reintentarlo igual no cambia el resultado. */
  get esDelPedido(): boolean {
    return this.estado !== null && this.estado >= 400 && this.estado < 500;
  }
}

export const MENSAJE_SIN_CONEXION = 'No hay conexión. Revisá tu internet y probá de nuevo';

/** Convierte cualquier error de un pedido en un ErrorApi. */
export function aErrorApi(error: unknown): ErrorApi {
  if (error instanceof ErrorApi) return error;
  if (isAxiosError(error)) {
    if (!error.response) return new ErrorApi('SIN_CONEXION', MENSAJE_SIN_CONEXION);
    const cuerpo = RespuestaError.safeParse(error.response.data);
    if (cuerpo.success) {
      const { codigo, mensaje, campos } = cuerpo.data.error;
      return new ErrorApi(codigo, mensaje, error.response.status, campos);
    }
    return new ErrorApi('INTERNO', MENSAJE_ERROR.INTERNO, error.response.status);
  }
  return new ErrorApi('INTERNO', MENSAJE_ERROR.INTERNO);
}
