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
  cumplido: "EQUILIBRO",
  fact_mas: "FALTANTE IVA",
  fact_menos: "EXCESO IVA",
};

/** IVA 21 % incluido en el total de la mercadería. */
const FACTOR_MERCADERIA_CON_IVA_21 = 1.21 / 0.21;

export type AccionEquilibrioRelacionIva = {
  etiqueta: "COMPRAR MERC." | "FACT. VENTAS";
  /** Total con IVA 21 % de la mercadería, en pesos enteros. */
  monto: number;
};

/**
 * Mercadería para que la relación toque el borde del rango.
 * Debajo del mínimo falta débito (FALTANTE IVA): facturar ventas hasta el mínimo.
 * Encima del máximo sobra débito (EXCESO IVA): comprar mercadería hasta el máximo.
 * `null` en equilibrio, sin relación o si el ajuste no es un monto positivo.
 */
export function accionEquilibrioRelacionIva(
  debito: number,
  credito: number,
  objetivo: RangoRelacionObjetivoIva | null
): AccionEquilibrioRelacionIva | null {
  const estado = estadoObjetivoRelacionIva(relacionIvaPct(debito, credito), objetivo);
  if (estado == null || estado === "cumplido" || objetivo == null || credito === 0) return null;

  const factor = (pct: number) => 1 + pct / 100;
  if (estado === "fact_mas") {
    const debitoObjetivo = credito * factor(objetivo.minimoPct);
    const deltaDebito = debitoObjetivo - debito;
    if (deltaDebito <= 0) return null;
    return {
      etiqueta: "FACT. VENTAS",
      monto: Math.round(deltaDebito * FACTOR_MERCADERIA_CON_IVA_21),
    };
  }

  const factorMax = factor(objetivo.maximoPct);
  if (factorMax <= 0) return null;
  const creditoObjetivo = debito / factorMax;
  const deltaCredito = creditoObjetivo - credito;
  if (deltaCredito <= 0) return null;
  return {
    etiqueta: "COMPRAR MERC.",
    monto: Math.round(deltaCredito * FACTOR_MERCADERIA_CON_IVA_21),
  };
}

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
