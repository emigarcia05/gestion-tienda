import "server-only";

import { z } from "zod";
import { mpRequest } from "@/lib/mercadopago/http";

const ordenSchema = z.object({
  id: z.string().min(1),
  status: z.string().min(1),
  status_detail: z.string().min(1),
  external_reference: z.string(),
  transactions: z.object({
    payments: z
      .array(
        z.object({
          id: z.string().min(1),
          amount: z.string(),
          status: z.string(),
        })
      )
      .min(1),
  }),
});

const listadoSchema = z.object({
  data: z.object({
    terminals: z.array(
      z.object({
        id: z.string().min(1),
        pos_id: z.union([z.string(), z.number()]).nullish(),
        store_id: z.union([z.string(), z.number()]).nullish(),
        external_pos_id: z.string().nullish(),
        operating_mode: z.string().nullish(),
      })
    ),
  }),
  paging: z
    .object({
      total: z.number().int().nonnegative().optional(),
    })
    .optional(),
});

export type OrdenPointLeida = {
  orderId: string;
  status: string;
  statusDetail: string;
  referenciaExterna: string;
  pagoId: string;
  pagoStatus: string;
  monto: string;
};

export type TerminalPoint = {
  id: string;
  posId: string | null;
  storeId: string | null;
  externalPosId: string | null;
  operatingMode: string | null;
};

export type OrdenPointCrear = {
  terminalId: string;
  referenciaExterna: string;
  monto: string;
  medio: "debit_card" | "credit_card" | "qr";
  cuotas: number | null;
  costoCuotas: "seller" | "buyer" | null;
};

function aOrden(json: unknown): OrdenPointLeida | null {
  const parsed = ordenSchema.safeParse(json);
  if (!parsed.success) return null;
  const pago = parsed.data.transactions.payments[0];
  if (!pago) return null;
  return {
    orderId: parsed.data.id,
    status: parsed.data.status,
    statusDetail: parsed.data.status_detail,
    referenciaExterna: parsed.data.external_reference,
    pagoId: pago.id,
    pagoStatus: pago.status,
    monto: pago.amount,
  };
}

function idTexto(value: string | number | null | undefined): string | null {
  if (value == null) return null;
  const texto = String(value).trim();
  return texto.length > 0 ? texto : null;
}

/** GET /terminals/v1/list. Primera página, hasta 50. No guarda nada. */
export async function listarTerminalesPoint(): Promise<
  { ok: true; terminales: TerminalPoint[]; total: number } | { ok: false; error: string }
> {
  const res = await mpRequest({
    path: "/terminals/v1/list?limit=50&offset=0",
    method: "GET",
    expectedStatus: 200,
  });
  if (!res.ok) return res;

  const parsed = listadoSchema.safeParse(res.json);
  if (!parsed.success) {
    console.error("[mercadopago][point][listar] respuesta");
    return { ok: false, error: "Mercado Pago respondió de una forma que no se pudo leer." };
  }

  const terminales = parsed.data.data.terminals.map((terminal) => ({
    id: terminal.id,
    posId: idTexto(terminal.pos_id),
    storeId: idTexto(terminal.store_id),
    externalPosId: terminal.external_pos_id ?? null,
    operatingMode: terminal.operating_mode ?? null,
  }));

  return {
    ok: true,
    terminales,
    total: parsed.data.paging?.total ?? terminales.length,
  };
}

/** POST /v1/orders type point. Un UUID nuevo por intento. */
export async function crearOrdenPoint(
  input: OrdenPointCrear,
  idempotencyKey: string
): Promise<{ ok: true; orden: OrdenPointLeida } | { ok: false; error: string }> {
  const paymentMethod: {
    default_type: OrdenPointCrear["medio"];
    default_installments?: number;
    installments_cost?: "seller" | "buyer";
  } = { default_type: input.medio };

  if (input.medio === "credit_card" && input.cuotas != null) {
    paymentMethod.default_installments = input.cuotas;
    if (input.cuotas > 1 && input.costoCuotas) {
      paymentMethod.installments_cost = input.costoCuotas;
    }
  }

  const res = await mpRequest({
    path: "/v1/orders",
    method: "POST",
    expectedStatus: 201,
    idempotencyKey,
    body: {
      type: "point",
      external_reference: input.referenciaExterna,
      transactions: { payments: [{ amount: input.monto }] },
      config: {
        point: { terminal_id: input.terminalId },
        payment_method: paymentMethod,
      },
    },
  });
  if (!res.ok) return res;

  const orden = aOrden(res.json);
  if (!orden) {
    console.error("[mercadopago][point][crear] respuesta");
    return { ok: false, error: "Mercado Pago respondió de una forma que no se pudo leer." };
  }
  return { ok: true, orden };
}

/** GET /v1/orders/{order_id}. Confirma el estado en la API. */
export async function consultarOrdenPoint(
  orderId: string
): Promise<{ ok: true; orden: OrdenPointLeida } | { ok: false; error: string }> {
  const res = await mpRequest({
    path: `/v1/orders/${encodeURIComponent(orderId)}`,
    method: "GET",
    expectedStatus: 200,
  });
  if (!res.ok) return res;

  const orden = aOrden(res.json);
  if (!orden) {
    console.error("[mercadopago][point][consultar] respuesta");
    return { ok: false, error: "Mercado Pago respondió de una forma que no se pudo leer." };
  }
  return { ok: true, orden };
}
