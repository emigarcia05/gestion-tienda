import { matchByMultiTerm } from "@/lib/busqueda";
import { ultimosDigitosNroComprobante } from "@/lib/facturaFiscal";

function esTokenNro(token: string): boolean {
  return /\d/.test(token) && !/\p{L}/u.test(token);
}

/** La consulta no tiene letras: es un N° (con o sin guión y ceros). */
export function consultaListadoEsNumero(consulta: string): boolean {
  const texto = consulta.trim();
  return texto.length > 0 && !/\p{L}/u.test(texto);
}

/**
 * El listado muestra los últimos 5 dígitos. El guardado es `pto-00000123`.
 * `123`, `00123` y `4-00000123` tienen que encontrar ese comprobante.
 */
export function coincideNroComprobante(nro: string, token: string): boolean {
  const consulta = token.replace(/\D/g, "");
  if (!consulta || !nro) return false;
  const completo = nro.replace(/\D/g, "");
  if (completo.includes(consulta)) return true;
  return ultimosDigitosNroComprobante(nro, 5).includes(consulta);
}

/**
 * Cada palabra tiene que aparecer en el cliente (u otros textos).
 * Cada token de N° tiene que caer en el comprobante, no en el nombre.
 */
export function coincideBusquedaListadoComprobante(
  camposTexto: readonly (string | null | undefined)[],
  nroComprobante: string,
  consulta: string
): boolean {
  const terms = consulta
    .trim()
    .split(/\s+/)
    .map((term) => term.trim())
    .filter(Boolean);
  if (terms.length === 0) return true;
  const nros = terms.filter(esTokenNro);
  const textos = terms.filter((term) => !esTokenNro(term));
  if (nros.some((token) => !coincideNroComprobante(nroComprobante, token))) return false;
  if (textos.length === 0) return true;
  return matchByMultiTerm([...camposTexto], textos.join(" "));
}
