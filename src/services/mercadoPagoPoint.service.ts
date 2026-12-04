import "server-only";

import { firstZodErrorMessage } from "@/lib/actionResult";
import {
  consultarOrdenPoint as consultarOrdenPointHttp,
  crearOrdenPoint as crearOrdenPointHttp,
  listarTerminalesPoint as listarTerminalesPointHttp,
  type OrdenPointLeida,
  type TerminalPoint,
} from "@/lib/mercadopago/point";
import {
  consultarOrdenPointSchema,
  crearOrdenPointSchema,
} from "@/lib/validations/mercadoPagoPoint";
import type { ServiceResult } from "@/types/service.types";

export type { OrdenPointLeida, TerminalPoint };

/** Entero en pesos → decimal de la API. `1500` sale `1500.00`. No hay centavos. */
export function montoPesosADecimalMp(pesos: number): string {
  return `${pesos}.00`;
}

/**
 * Lista las terminales de la cuenta de prueba. No las guarda.
 * La entidad `MERCADOPAGO` de cobros no es una terminal.
 */
export async function listarTerminalesPoint(): Promise<
  ServiceResult<{ terminales: TerminalPoint[]; total: number }>
> {
  const res = await listarTerminalesPointHttp();
  if (!res.ok) return { success: false, error: res.error };
  return { success: true, data: { terminales: res.terminales, total: res.total } };
}

/**
 * Crea una order Point y la manda a la terminal indicada.
 * No escribe `tesoreria_movimientos` ni lee el descuento: las cuotas ya vienen resueltas.
 * `cuotas` null con crédito: el cliente elige en la terminal.
 * `qr` no manda cuotas.
 */
export async function crearOrdenPoint(raw: unknown): Promise<ServiceResult<OrdenPointLeida>> {
  const parsed = crearOrdenPointSchema.safeParse(raw);
  if (!parsed.success) {
    return { success: false, error: firstZodErrorMessage(parsed.error) };
  }

  const res = await crearOrdenPointHttp(
    {
      terminalId: parsed.data.terminalId,
      referenciaExterna: parsed.data.referenciaExterna,
      monto: montoPesosADecimalMp(parsed.data.montoPesos),
      medio: parsed.data.medio,
      cuotas: parsed.data.cuotas,
      costoCuotas: parsed.data.costoCuotas,
    },
    crypto.randomUUID()
  );
  if (!res.ok) return { success: false, error: res.error };
  return { success: true, data: res.orden };
}

/** Vuelve a leer la order en Mercado Pago. No usa el cuerpo de un aviso. */
export async function consultarOrdenPoint(raw: unknown): Promise<ServiceResult<OrdenPointLeida>> {
  const parsed = consultarOrdenPointSchema.safeParse(raw);
  if (!parsed.success) {
    return { success: false, error: firstZodErrorMessage(parsed.error) };
  }

  const res = await consultarOrdenPointHttp(parsed.data.orderId);
  if (!res.ok) return { success: false, error: res.error };
  return { success: true, data: res.orden };
}
