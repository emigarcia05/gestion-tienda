/** Si la opción elegida no viene en el catálogo filtrado, la deja al frente. */
export function conservarOpcionSeleccionada<T>(
  prev: readonly T[],
  next: readonly T[],
  seleccionado: string,
  coincide: (item: T, seleccionado: string) => boolean
): T[] {
  if (!seleccionado) return [...next];
  const selected = prev.find((item) => coincide(item, seleccionado));
  if (selected && !next.some((item) => coincide(item, seleccionado))) {
    return [selected, ...next];
  }
  return [...next];
}
