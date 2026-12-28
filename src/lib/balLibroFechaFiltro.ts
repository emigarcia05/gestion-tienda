/** Mes de filtro de libro (1–12). Inválido o ausente → `null`. */
export function parseMesFiltroLibro(raw: string | undefined): number | null {
  if (!raw) return null;
  const n = Number(raw);
  return Number.isInteger(n) && n >= 1 && n <= 12 ? n : null;
}

/** Año de filtro de libro (1900–2200). Inválido o ausente → `null`. */
export function parseAnioFiltroLibro(raw: string | undefined): number | null {
  if (!raw) return null;
  const n = Number(raw);
  return Number.isInteger(n) && n >= 1900 && n <= 2200 ? n : null;
}

/** Años entre la primera fecha del libro y la última (o el año actual, si es posterior). */
export function aniosFiltroLibro(
  minFecha: Date | null,
  maxFecha: Date | null,
  actualAnio: number
): number[] {
  const min = minFecha ? minFecha.getUTCFullYear() : actualAnio;
  const maxData = maxFecha ? maxFecha.getUTCFullYear() : actualAnio;
  const hasta = Math.max(min, maxData, actualAnio);
  const desde = Math.min(min, maxData, actualAnio);
  const out: number[] = [];
  for (let anio = hasta; anio >= desde; anio -= 1) out.push(anio);
  return out;
}
