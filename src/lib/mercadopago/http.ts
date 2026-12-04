import "server-only";

import { z } from "zod";
import { leerMercadoPagoEnv } from "@/lib/mercadopago/env";

const HOST = "https://api.mercadopago.com";
const TIMEOUT_MS = 20_000;

const codigoSchema = z.string().regex(/^[a-z0-9_]{1,80}$/);

const errorBodySchema = z.object({
  error: z.string().optional(),
  code: z.string().optional(),
  errors: z.array(z.object({ code: z.string().optional() })).optional(),
  cause: z.array(z.object({ code: z.union([z.string(), z.number()]).optional() })).optional(),
});

export type MpHttpOk = { ok: true; json: unknown };
export type MpHttpFail = { ok: false; error: string };

function codigoDe(json: unknown): string | null {
  const parsed = errorBodySchema.safeParse(json);
  if (!parsed.success) return null;
  const candidatos = [
    parsed.data.code,
    parsed.data.error,
    parsed.data.errors?.[0]?.code,
    parsed.data.cause?.[0]?.code != null ? String(parsed.data.cause[0].code) : undefined,
  ];
  for (const candidato of candidatos) {
    if (codigoSchema.safeParse(candidato).success && candidato) return candidato;
  }
  return null;
}

function mensajeMercadoPago(status: number, code: string | null): string {
  if (status === 401 || status === 403) {
    return "La credencial de prueba no autorizó el pedido.";
  }
  if (code === "missing_installments_cost") {
    return "Falta indicar quién asume el costo de las cuotas.";
  }
  if (code === "invalid_installments_cost_config") {
    return "La configuración de cuotas no es válida para esa cantidad.";
  }
  if (code === "invalid_payment_method_for_installments") {
    return "Las cuotas solo se envían con tarjeta de crédito.";
  }
  if (status === 400) return "Mercado Pago no aceptó la orden.";
  if (status === 404) return "Mercado Pago no encontró ese recurso.";
  return "Mercado Pago no respondió como se esperaba.";
}

/** HTTP de la API. El token no se loguea ni vuelve en el error. */
export async function mpRequest(input: {
  path: string;
  method: "GET" | "POST";
  body?: unknown;
  idempotencyKey?: string;
  expectedStatus: number;
}): Promise<MpHttpOk | MpHttpFail> {
  const env = leerMercadoPagoEnv();
  if ("error" in env) return { ok: false, error: env.error };

  const headers: Record<string, string> = {
    Authorization: `Bearer ${env.accessToken}`,
    Accept: "application/json",
  };
  if (input.method === "POST") headers["Content-Type"] = "application/json";
  if (input.idempotencyKey) headers["X-Idempotency-Key"] = input.idempotencyKey;

  let response: Response;
  try {
    response = await fetch(`${HOST}${input.path}`, {
      method: input.method,
      headers,
      body: input.body === undefined ? undefined : JSON.stringify(input.body),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (e) {
    console.error("[mercadopago][http] red", e instanceof Error ? e.name : "error");
    return { ok: false, error: "No se pudo conectar con Mercado Pago." };
  }

  let json: unknown = null;
  try {
    json = await response.json();
  } catch {
    json = null;
  }

  if (response.status !== input.expectedStatus) {
    const code = codigoDe(json);
    console.error("[mercadopago][http]", { http: response.status, code });
    return { ok: false, error: mensajeMercadoPago(response.status, code) };
  }

  if (json == null) {
    console.error("[mercadopago][http] cuerpo vacío", { http: response.status });
    return { ok: false, error: "Mercado Pago respondió de una forma que no se pudo leer." };
  }

  return { ok: true, json };
}
