import { cumpleFiltroIn } from "@/lib/estFiltrosMulti";
import {
  categoriaDeMontoVenta,
  montoVentaEnRango,
  type EstVtasMontoCatItem,
  type RangoMontoVenta,
} from "@/lib/estVtasMontoCat";

/**
 * Una celda ya repartida: el neto del comprobante cae en una sola forma de pago
 * y conserva IVA, punto de venta, titular, forma de pago y cuota. El cliente la reagrupa.
 */
export interface CeldaVtasPtosCobros {
  anio: number;
  mes: number;
  /** Día del mes (1–31), en fecha UTC del comprobante. */
  dia: number;
  /** 1 = lunes … 7 = domingo. */
  diaSemana: number;
  sucursalId: string | null;
  /** Nombre de la sucursal. SIN SUCURSAL si la venta no tiene. */
  sucursal: string;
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
  /**
   * Unidades del comprobante (`cantidad` de los ítems, la NC resta),
   * en la misma proporción que `monto` sobre el neto.
   */
  unidades: number;
}

export const DIMENSIONES_VTAS_PTOS = [
  { id: "sucursal", etiqueta: "SUCURSAL" },
  { id: "formaPago", etiqueta: "FORMA PAGO" },
  { id: "cuotas", etiqueta: "CUOTAS" },
  { id: "catMonto", etiqueta: "CAT. MONTO" },
  { id: "iva", etiqueta: "IVA" },
  { id: "ptoVta", etiqueta: "PTO. VTA." },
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
  id: string,
  categorias: readonly EstVtasMontoCatItem[] = []
): boolean {
  if (dimension === "sucursal") return (celda.sucursalId ?? "sin_sucursal") === id;
  if (dimension === "iva") return celda.iva === id;
  if (dimension === "ptoVta") return celda.ptoVtaId === id;
  if (dimension === "formaPago") return celda.formaPagoId === id;
  if (dimension === "cuotas") return celda.cuotaId === id;
  if (dimension === "catMonto") return categoriaDeMontoVenta(celda.montoVenta, categorias).id === id;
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

/** Eje X del gráfico de tiempo. El default de la pantalla es `meses`. */
export const EJES_TIEMPO_VTAS = [
  { id: "diaSem", etiqueta: "DÍA SEM" },
  { id: "diaMes", etiqueta: "DÍA MES" },
  { id: "meses", etiqueta: "MESES" },
] as const;

export type EjeTiempoVtas = (typeof EJES_TIEMPO_VTAS)[number]["id"];

const ETIQUETAS_DIA_SEM = ["LUN", "MAR", "MIE", "JUE", "VIE", "SAB", "DOM"] as const;

const ETIQUETAS_MES = ["", "ENE", "FEB", "MAR", "ABR", "MAY", "JUN", "JUL", "AGO", "SEP", "OCT", "NOV", "DIC"] as const;

export type TrozoEjeTiempo = {
  id: string;
  etiqueta: string;
  valor: number;
};

export type BarraEjeTiempo = {
  clave: number;
  etiqueta: string;
  valor: number;
  marcado: boolean;
  /** Partes del desglose. Vacío si el gráfico está en SIN DESGLOSE. */
  hijos?: TrozoEjeTiempo[];
};

/** Desglose del gráfico de tiempo: todas las dimensiones, más SIN DESGLOSE. */
export function opcionesDesgloseTiempoVtasPtos(): { value: DesgloseVtasPtos; label: string }[] {
  return [
    { value: "ninguno", label: "SIN DESGLOSE" },
    ...DIMENSIONES_VTAS_PTOS.map((d) => ({ value: d.id, label: d.etiqueta })),
  ];
}

function slotsEjeTiempo(
  eje: EjeTiempoVtas,
  mesMarca: number | null,
  meses: readonly number[]
): { clave: number; etiqueta: string; marcado: boolean }[] {
  if (eje === "diaSem") {
    return ETIQUETAS_DIA_SEM.map((etiqueta, i) => ({
      clave: i + 1,
      etiqueta,
      marcado: false,
    }));
  }
  if (eje === "diaMes") {
    return Array.from({ length: 31 }, (_, i) => ({
      clave: i + 1,
      etiqueta: String(i + 1),
      marcado: false,
    }));
  }
  const elegidos = [...new Set(meses.filter((mes) => mes >= 1 && mes <= 12))].sort((a, b) => a - b);
  const lista = elegidos.length > 0 ? elegidos : [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
  return lista.map((mes) => ({
    clave: mes,
    etiqueta: ETIQUETAS_MES[mes] ?? String(mes),
    marcado: mesMarca === mes,
  }));
}

function claveTiempo(celda: CeldaVtasPtosCobros, eje: EjeTiempoVtas): number {
  if (eje === "diaSem") return celda.diaSemana;
  if (eje === "diaMes") return celda.dia;
  return celda.mes;
}

/**
 * Eje X del gráfico de tiempo sobre celdas ya recortadas por año y mes.
 * En MESES, `meses` deja solo esos meses (vacío = los 12). `mesMarca` resalta
 * el único mes elegido. `desglose` parte cada barra en esa dimensión.
 */
export function agruparCeldasPorEjeTiempo(
  celdas: readonly CeldaVtasPtosCobros[],
  eje: EjeTiempoVtas,
  mesMarca: number | null,
  desglose: DimensionVtasPtos | null = null,
  categorias: readonly EstVtasMontoCatItem[] = [],
  meses: readonly number[] = []
): BarraEjeTiempo[] {
  const slots = slotsEjeTiempo(eje, mesMarca, meses);
  const valores = new Map<number, number>();
  const hijos = new Map<number, Map<string, { etiqueta: string; valor: number }>>();
  for (const slot of slots) {
    valores.set(slot.clave, 0);
    hijos.set(slot.clave, new Map());
  }
  for (const celda of celdas) {
    const clave = claveTiempo(celda, eje);
    if (!valores.has(clave)) continue;
    valores.set(clave, (valores.get(clave) ?? 0) + celda.monto);
    if (!desglose) continue;
    const parte = claveDimension(celda, desglose, categorias);
    const mapa = hijos.get(clave);
    if (!mapa) continue;
    const actual = mapa.get(parte.id) ?? { etiqueta: parte.etiqueta, valor: 0 };
    actual.valor += celda.monto;
    mapa.set(parte.id, actual);
  }
  return slots.map((slot) => ({
    ...slot,
    valor: Math.round((valores.get(slot.clave) ?? 0) * 100) / 100,
    hijos: desglose
      ? [...(hijos.get(slot.clave)?.entries() ?? [])]
          .map(([id, hijo]) => ({
            id,
            etiqueta: hijo.etiqueta,
            valor: Math.round(hijo.valor * 100) / 100,
          }))
          .filter((hijo) => hijo.valor !== 0)
          .sort(
            (a, b) => b.valor - a.valor || a.etiqueta.localeCompare(b.etiqueta, "es", { sensitivity: "base" })
          )
      : undefined,
  }));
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

function claveDimension(
  celda: CeldaVtasPtosCobros,
  dimension: DimensionVtasPtos,
  categorias: readonly EstVtasMontoCatItem[]
): BarraVtasPtos {
  switch (dimension) {
    case "sucursal":
      return {
        id: celda.sucursalId ?? "sin_sucursal",
        etiqueta: celda.sucursal,
        monto: 0,
      };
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
    case "catMonto": {
      const cat = categoriaDeMontoVenta(celda.montoVenta, categorias);
      return { id: cat.id, etiqueta: cat.etiqueta, monto: 0 };
    }
    case "titular":
      return { id: celda.titular, etiqueta: celda.titular, monto: 0 };
  }
}

/** Suma las celdas por la dimensión. Omite las que redondean a cero. Mayor monto primero. */
export function agruparCeldasVtasPtos(
  celdas: readonly CeldaVtasPtosCobros[],
  dimension: DimensionVtasPtos,
  categorias: readonly EstVtasMontoCatItem[] = []
): BarraVtasPtos[] {
  const porId = new Map<string, BarraVtasPtos>();
  for (const celda of celdas) {
    const base = claveDimension(celda, dimension, categorias);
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
  desglose: DimensionVtasPtos,
  categorias: readonly EstVtasMontoCatItem[] = []
): GrupoVtasPtos[] {
  const grupos = new Map<string, GrupoVtasPtos & { hijosPorId: Map<string, BarraVtasPtos> }>();
  for (const celda of celdas) {
    const padre = claveDimension(celda, dimension, categorias);
    const hijo = claveDimension(celda, desglose, categorias);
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
