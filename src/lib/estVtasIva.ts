import { cumpleFiltroIn } from "@/lib/estFiltrosMulti";
import { montoVentaEnRango, type RangoMontoVenta } from "@/lib/estVtasMontoCat";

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
  /** `cobros_forma_pago.habilitada`. La nota de crédito sintética queda en false. */
  formaPagoHabilitada: boolean;
  /** Id de `cobros_cuotas`, o `sin_cuotas` si el cobro no tiene cuota. */
  cuotaId: string;
  /** Texto de `cobros_cuotas.cuotas`, o SIN CUOTAS. */
  cuota: string;
  /**
   * Total del comprobante en pesos enteros (`|imp_total × cotización|`).
   * La categoría MONTO VTA mira este número, no el tramo de la forma de pago.
   */
  montoVenta: number;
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

/** Sin desglose, o una dimensión distinta de la del gráfico. */
export type DesgloseVtasPtos = "ninguno" | DimensionVtasPtos;

export interface BarraVtasPtos {
  id: string;
  etiqueta: string;
  monto: number;
}

export interface GrupoVtasPtos {
  id: string;
  etiqueta: string;
  monto: number;
  hijos: BarraVtasPtos[];
}

export interface SeleccionDesgloseVtasPtos {
  categoriaId: string;
  hijoId: string;
}

export function etiquetaDimensionVtasPtos(dimension: DimensionVtasPtos): string {
  return DIMENSIONES_VTAS_PTOS.find((d) => d.id === dimension)?.etiqueta ?? dimension;
}

/** Primera dimensión que no está en `ocupada` (una o varias). */
export function dimensionLibreVtasPtos(
  ocupada: DimensionVtasPtos | readonly DimensionVtasPtos[]
): DimensionVtasPtos {
  const ocupadas = new Set<DimensionVtasPtos>(typeof ocupada === "string" ? [ocupada] : ocupada);
  return DIMENSIONES_VTAS_PTOS.find((d) => !ocupadas.has(d.id))?.id ?? "ptoVta";
}

/** SIN DESGLOSE y el resto de dimensiones, sin la del gráfico ni las ya usadas. */
export function opcionesDesgloseVtasPtos(
  dimension: DimensionVtasPtos,
  excluir: readonly DimensionVtasPtos[] = []
): { value: DesgloseVtasPtos; label: string }[] {
  const ocupadas = new Set<DimensionVtasPtos>([dimension, ...excluir]);
  return [
    { value: "ninguno", label: "SIN DESGLOSE" },
    ...DIMENSIONES_VTAS_PTOS.filter((d) => !ocupadas.has(d.id)).map((d) => ({
      value: d.id,
      label: d.etiqueta,
    })),
  ];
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
  filtro: {
    sucursalId: string | null;
    anios: readonly number[];
    meses: readonly number[];
    /** Si viene, deja solo las formas con ese `habilitada`. */
    formaPagoHabilitada?: boolean;
    /** Vacío = todas. */
    formaPagoIds?: readonly string[];
    /** Vacío = todas. */
    cuotaIds?: readonly string[];
    /** Vacío = SI y NO. */
    ivas?: readonly ("si" | "no")[];
    /**
     * Vacío = sin corte. Si hay rangos, el total del comprobante tiene que caer
     * en alguno (`[desde, hasta)`; la última categoría incluye su hasta).
     */
    rangosMonto?: readonly RangoMontoVenta[];
  }
): CeldaVtasPtosCobros[] {
  const formas = filtro.formaPagoIds ?? [];
  const cuotas = filtro.cuotaIds ?? [];
  const ivas = filtro.ivas ?? [];
  const rangos = filtro.rangosMonto ?? [];
  return celdas.filter((celda) => {
    if (filtro.sucursalId != null && celda.sucursalId !== filtro.sucursalId) return false;
    if (filtro.anios.length > 0 && !filtro.anios.includes(celda.anio)) return false;
    if (filtro.meses.length > 0 && !filtro.meses.includes(celda.mes)) return false;
    if (
      filtro.formaPagoHabilitada != null &&
      celda.formaPagoHabilitada !== filtro.formaPagoHabilitada
    ) {
      return false;
    }
    if (!cumpleFiltroIn(formas, celda.formaPagoId)) return false;
    if (!cumpleFiltroIn(cuotas, celda.cuotaId)) return false;
    if (!cumpleFiltroIn(ivas, celda.iva)) return false;
    if (rangos.length > 0 && !rangos.some((rango) => montoVentaEnRango(celda.montoVenta, rango))) {
      return false;
    }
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
    .sort(compararBarrasVtasPtos);
}

function compararBarrasVtasPtos(a: BarraVtasPtos, b: BarraVtasPtos): number {
  return b.monto - a.monto || a.etiqueta.localeCompare(b.etiqueta, "es", { sensitivity: "base" });
}

/** Parte cada barra de `dimension` en las de `desglose`. El % del hijo es sobre el total, no sobre el padre. */
export function agruparCeldasPorDesglose(
  celdas: readonly CeldaVtasPtosCobros[],
  dimension: DimensionVtasPtos,
  desglose: DimensionVtasPtos
): GrupoVtasPtos[] {
  const grupos = new Map<string, GrupoVtasPtos & { hijosPorId: Map<string, BarraVtasPtos> }>();
  for (const celda of celdas) {
    const padre = claveDimension(celda, dimension);
    const hijo = claveDimension(celda, desglose);
    let grupo = grupos.get(padre.id);
    if (!grupo) {
      grupo = { id: padre.id, etiqueta: padre.etiqueta, monto: 0, hijos: [], hijosPorId: new Map() };
      grupos.set(padre.id, grupo);
    }
    grupo.monto += celda.monto;
    const actual = grupo.hijosPorId.get(hijo.id);
    if (actual) actual.monto += celda.monto;
    else {
      const barra = { id: hijo.id, etiqueta: hijo.etiqueta, monto: celda.monto };
      grupo.hijosPorId.set(hijo.id, barra);
      grupo.hijos.push(barra);
    }
  }
  return [...grupos.values()]
    .map((grupo) => ({
      id: grupo.id,
      etiqueta: grupo.etiqueta,
      monto: Math.round(grupo.monto * 100) / 100,
      hijos: grupo.hijos
        .map((hijo) => ({ ...hijo, monto: Math.round(hijo.monto * 100) / 100 }))
        .filter((hijo) => hijo.monto !== 0)
        .sort(compararBarrasVtasPtos),
    }))
    .filter((grupo) => grupo.monto !== 0)
    .sort(compararBarrasVtasPtos);
}
