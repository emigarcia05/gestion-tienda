import { timingSafeEqual } from "node:crypto";

/** Compara dos strings en tiempo constante. Distinta longitud = false. */
export function igualesTimingSafe(a: string, b: string): boolean {
  const izquierda = Buffer.from(a);
  const derecha = Buffer.from(b);
  if (izquierda.length !== derecha.length) return false;
  return timingSafeEqual(izquierda, derecha);
}
