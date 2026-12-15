/**
 * Una celda ya repartida: el neto del comprobante cae en una sola forma de pago
 * y conserva IVA, punto de venta, titular, forma de pago y cuota. El cliente la reagrupa.
 */
export interface CeldaVtasPtosCobros {
  anio: number;
  mes: number;
  sucursalId: string | null;
  iva: "si" | "no";
  ptoVtaId: string;
  /** N° de 5 dígitos (`ptos_vtas.pto_venta`). */
  ptoVta: string;
  titular: string;
  formaPagoId: string;
  formaPago: string;
  /** Id de `cobros_cuotas`, o `sin_cuotas` si el cobro no tiene cuota. */
  cuotaId: string;
  /** Texto de `cobros_cuotas.cuotas`, o SIN CUOTAS. */
  cuota: string;
  monto: number;
}

export const DIMENSIONES_VTAS_PTOS = [
  { id: "iva", etiqueta: "IVA" },
  { id: "ptoVta", etiqueta: "PTOS. VTA." },
  { id: "formaPago", etiqueta: "FORMAS DE PAGO" },
  { id: "cuotas", etiqueta: "CUOTAS" },
  { id: "titular", etiqueta: "TITULAR" },
] as const;

export type DimensionVtasPtos = (typeof DIMENSIONES_VTAS_PTOS)[number]["id"];

export interface BarraVtasPtos {
  id: string;
  etiqueta: string;
  monto: number;
}

export function etiquetaDimensionVtasPtos(dimension: DimensionVtasPtos): string {
  return DIMENSIONES_VTAS_PTOS.find((d) => d.id === dimension)?.etiqueta ?? dimension;
}

/** Primera dimensión que no está ocupada por el otro gráfico. */
export function dimensionLibreVtasPtos(ocupada: DimensionVtasPtos): DimensionVtasPtos {
  return DIMENSIONES_VTAS_PTOS.find((d) => d.id !== ocupada)?.id ?? "ptoVta";
}

export function celdaCoincideDimension(
  celda: CeldaVtasPtosCobros,
  dimension: DimensionVtasPtos,
  id: string
): boolean {
  if (dimension === "iva") return celda.iva === id;
  if (dimension === "ptoVta") return celda.ptoVtaId === id;
  if (dimension === "formaPago") return celda.formaPagoId === id;
  if (dimension === "cuotas") return celda.cuotaId === id;
  return celda.titular === id;
}

/**
 * Doce puntos ENE…DIC. Suma el neto en pesos de las celdas ya filtradas.
 * El mes de página no entra en este corte: el gráfico siempre muestra el año.
 */
export function agruparMontosPorMes(
  celdas: readonly CeldaVtasPtosCobros[]
): { mes: number; monto: number }[] {
  const totales = new Map<number, number>();
  for (let mes = 1; mes <= 12; mes++) totales.set(mes, 0);
  for (const celda of celdas) {
    if (celda.mes < 1 || celda.mes > 12) continue;
    totales.set(celda.mes, (totales.get(celda.mes) ?? 0) + celda.monto);
  }
  return Array.from({ length: 12 }, (_, i) => {
    const mes = i + 1;
    return { mes, monto: Math.round(totales.get(mes) ?? 0) };
  });
}

export function filtrarCeldasVtasPtos(
  celdas: readonly CeldaVtasPtosCobros[],
  filtro: { sucursalId: string | null; anios: readonly number[]; meses: readonly number[] }
): CeldaVtasPtosCobros[] {
  return celdas.filter((celda) => {
    if (filtro.sucursalId != null && celda.sucursalId !== filtro.sucursalId) return false;
    if (filtro.anios.length > 0 && !filtro.anios.includes(celda.anio)) return false;
    if (filtro.meses.length > 0 && !filtro.meses.includes(celda.mes)) return false;
    return true;
  });
}

function claveDimension(celda: CeldaVtasPtosCobros, dimension: DimensionVtasPtos): BarraVtasPtos {
  switch (dimension) {
    case "iva":
      return celda.iva === "si"
        ? { id: "si", etiqueta: "SI", monto: 0 }
        : { id: "no", etiqueta: "NO", monto: 0 };
    case "ptoVta":
      return { id: celda.ptoVtaId, etiqueta: celda.ptoVta, monto: 0 };
    case "formaPago":
      return { id: celda.formaPagoId, etiqueta: celda.formaPago, monto: 0 };
    case "cuotas":
      return { id: celda.cuotaId, etiqueta: celda.cuota, monto: 0 };
    case "titular":
      return { id: celda.titular, etiqueta: celda.titular, monto: 0 };
  }
}

/** Suma las celdas por la dimensión. Omite las que redondean a cero. Mayor monto primero. */
export function agruparCeldasVtasPtos(
  celdas: readonly CeldaVtasPtosCobros[],
  dimension: DimensionVtasPtos
): BarraVtasPtos[] {
  const porId = new Map<string, BarraVtasPtos>();
  for (const celda of celdas) {
    const base = claveDimension(celda, dimension);
    const actual = porId.get(base.id) ?? base;
    actual.monto += celda.monto;
    porId.set(base.id, actual);
  }
  return [...porId.values()]
    .map((barra) => ({ ...barra, monto: Math.round(barra.monto * 100) / 100 }))
    .filter((barra) => barra.monto !== 0)
    .sort(
      (a, b) =>
        b.monto - a.monto || a.etiqueta.localeCompare(b.etiqueta, "es", { sensitivity: "base" })
    );
}
