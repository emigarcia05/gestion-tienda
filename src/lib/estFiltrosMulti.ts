/** Recorte de selección múltiple: vacío = sin filtro (todas las opciones). */

/** Misma selección de años o meses, sin importar el orden. */
export function mismosNumeros(a: readonly number[], b: readonly number[]): boolean {
  if (a.length !== b.length) return false;
  const sa = [...a].sort((x, y) => x - y);
  const sb = [...b].sort((x, y) => x - y);
  return sa.every((v, i) => v === sb[i]);
}

/** Etiqueta del filtro AÑO: vacío = AÑO; uno = el número; varios unidos con ` · `. */
export function etiquetaAniosSeleccionados(aniosSel: readonly number[]): string {
  if (aniosSel.length === 0) return "AÑO";
  const sorted = [...aniosSel].sort((a, b) => a - b);
  if (sorted.length === 1) return String(sorted[0]);
  return sorted.join(" · ");
}

export function pruneSelected(
  selected: readonly string[],
  valid: readonly string[]
): string[] {
  const set = new Set(valid);
  const next = selected.filter((v) => set.has(v));
  if (
    next.length === selected.length &&
    next.every((v, i) => v === selected[i])
  ) {
    return selected as string[];
  }
  return next;
}

/** OR dentro de la dimensión. Array vacío = no filtra. */
export function cumpleFiltroIn(
  selected: readonly string[],
  valor: string
): boolean {
  return selected.length === 0 || selected.includes(valor);
}

/**
 * OR de valores del ítem, más un sentinel de “sin dato”
 * (SIN COLOR / SIN TERMINACION / SIN PRESENTACION).
 */
export function cumpleFiltroListaOSentinel(
  selected: readonly string[],
  valoresItem: readonly string[],
  sentinelVacio: string
): boolean {
  if (selected.length === 0) return true;
  const vacio = valoresItem.length === 0;
  if (selected.includes(sentinelVacio) && vacio) return true;
  return valoresItem.some((v) => selected.includes(v));
}
