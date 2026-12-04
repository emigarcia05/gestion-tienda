import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";

function iguales(a: string, b: string): boolean {
  const izquierda = Buffer.from(a);
  const derecha = Buffer.from(b);
  if (izquierda.length !== derecha.length) return false;
  return timingSafeEqual(izquierda, derecha);
}

function valorFirma(header: string, clave: "ts" | "v1"): string | null {
  for (const parte of header.split(",")) {
    const i = parte.indexOf("=");
    if (i < 0) continue;
    if (parte.slice(0, i).trim() !== clave) continue;
    const valor = parte.slice(i + 1).trim();
    if (valor) return valor;
  }
  return null;
}

/**
 * Manifest `id:<data.id>;request-id:<x-request-id>;ts:<ts>;`.
 * `data.id` entra tal cual llega. Si falta un valor, esa parte no entra.
 */
export function manifestWebhookPoint(input: {
  dataId: string | null;
  requestId: string | null;
  ts: string | null;
}): string {
  const partes: string[] = [];
  const id = input.dataId?.trim();
  const requestId = input.requestId?.trim();
  const ts = input.ts?.trim();
  if (id) partes.push(`id:${id};`);
  if (requestId) partes.push(`request-id:${requestId};`);
  if (ts) partes.push(`ts:${ts};`);
  return partes.join("");
}

/** HMAC-SHA256 hex de `x-signature` (`ts` y `v1`) contra el secret de la aplicación. */
export function firmaWebhookPointValida(input: {
  xSignature: string | null;
  xRequestId: string | null;
  dataId: string | null;
  secret: string;
}): boolean {
  if (!input.xSignature) return false;
  const ts = valorFirma(input.xSignature, "ts");
  const v1 = valorFirma(input.xSignature, "v1");
  if (!v1 || !/^[0-9a-f]{64}$/i.test(v1)) return false;
  const recibido = v1.toLowerCase();
  const id = input.dataId?.trim() ?? "";
  const ids = id && id !== id.toLowerCase() ? [id, id.toLowerCase()] : [id];
  return ids.some((dataId) => {
    const mensaje = manifestWebhookPoint({
      dataId: dataId || null,
      requestId: input.xRequestId,
      ts,
    });
    const esperado = createHmac("sha256", input.secret).update(mensaje, "utf8").digest("hex");
    return iguales(esperado, recibido);
  });
}
