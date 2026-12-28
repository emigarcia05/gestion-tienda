/** Trim, espacios internos a uno y MAYÚSCULAS `es-AR`. */
export function normalizarTextoMayusculasEsAr(texto: string): string {
  return texto.trim().replace(/\s+/g, " ").toLocaleUpperCase("es-AR");
}
