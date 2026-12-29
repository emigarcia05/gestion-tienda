import "server-only";

import { createHmac } from "node:crypto";
import { igualesTimingSafe } from "@/lib/igualesTimingSafe";

/** Compara `X-Hub-Signature-256` con el HMAC del cuerpo crudo. */
export function firmaWebhookWhatsappValida(
  cuerpoCrudo: string,
  encabezado: string | null,
  appSecret: string
): boolean {
  if (!encabezado?.startsWith("sha256=")) return false;
  const recibido = encabezado.slice("sha256=".length).trim().toLowerCase();
  if (!/^[0-9a-f]{64}$/.test(recibido)) return false;
  const esperado = createHmac("sha256", appSecret).update(cuerpoCrudo, "utf8").digest("hex");
  return igualesTimingSafe(esperado, recibido);
}

export function verifyTokenWhatsappValido(recibido: string, esperado: string): boolean {
  return igualesTimingSafe(recibido, esperado);
}
