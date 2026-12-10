/** (débito / crédito − 1), en porcentaje entero. `null` si el crédito es 0. */
export function relacionIvaPct(debito: number, credito: number): number | null {
  if (credito === 0) return null;
  return Math.round((debito / credito - 1) * 100);
}

export interface RangoRelacionObjetivoIva {
  minimoPct: number;
  maximoPct: number;
}

export type EstadoObjetivoRelacionIva = "cumplido" | "fact_mas" | "fact_menos";

export const ETIQUETA_OBJETIVO_RELACION_IVA: Record<EstadoObjetivoRelacionIva, string> = {
  cumplido: "Cumplido",
  fact_mas: "Fact. Más",
  fact_menos: "Fact. Menos",
};

/** `null` si no hay relación o todavía no hay objetivo guardado. */
export function estadoObjetivoRelacionIva(
  relacionPct: number | null,
  objetivo: RangoRelacionObjetivoIva | null
): EstadoObjetivoRelacionIva | null {
  if (relacionPct == null || objetivo == null) return null;
  if (relacionPct < objetivo.minimoPct) return "fact_mas";
  if (relacionPct > objetivo.maximoPct) return "fact_menos";
  return "cumplido";
}
