/**
 * Cobertura de Pedido A Fáb. (fechas, stock y cant. sugerida).
 * El promedio diario es el ritmo por día hábil de cada ítem.
 * Las fechas de llegada y stockeo siguen en días calendario.
 * La demanda de esos días cuenta el peso hábil: domingo y feriado cerrado 0,
 * sábado y feriado a medio día 0,5, lunes a viernes 1.
 */

import {
  addDaysToIsoYmdArgentina,
  dateToIsoYmdArgentina,
  diasNumericosAcreditacionMenosHoyArgentina,
} from "@/lib/fechaArgentina";
import {
  mapaFeriadosProyeccion,
  sumaDiasHabilesSiguientesProyeccion,
  type FeriadoProyeccion,
} from "@/lib/estProyeccionCalendario";
import type { ReposicionFormaPedidoFabrica } from "@/lib/validations/reposicion";

/** STOCK / UN. ACT.: cada sucursal es depósito. */
export function sucursalPedidoAFabricaTieneDeposito(_s: {
  idDeposito: number | null;
}): boolean {
  return true;
}

/** Normaliza `YYYY-MM-DD` de FECHA PEDIDO; vacío/inválido → hoy (AR). */
export function normalizarFechaPedidoPedidoAFabrica(
  fechaPedidoIso: string | null | undefined,
  ahora: Date = new Date()
): string {
  const t = fechaPedidoIso?.trim() ?? "";
  if (/^\d{4}-\d{2}-\d{2}$/.test(t)) return t;
  return dateToIsoYmdArgentina(ahora);
}

/**
 * Fecha Llegada Pedido = FECHA PEDIDO + `tiempo_entrega_en_dias` (null → 0).
 * Devuelve `YYYY-MM-DD` (AR).
 */
export function calcularFechaLlegadaPedidoIso(
  fechaPedidoIso: string,
  tiempoEntregaEnDias: number | null | undefined
): string {
  const base = normalizarFechaPedidoPedidoAFabrica(fechaPedidoIso);
  const entrega =
    tiempoEntregaEnDias != null && Number.isFinite(tiempoEntregaEnDias)
      ? Math.max(0, Math.trunc(tiempoEntregaEnDias))
      : 0;
  return addDaysToIsoYmdArgentina(base, entrega);
}

/**
 * Días de provisión desde hoy (AR) hasta la fecha de llegada del pedido.
 * Si FECHA PEDIDO está vacía/inválida, usa hoy como base.
 * Nunca devuelve negativo.
 */
export function calcularDiasProvisionHastaLlegadaPedidoAFabrica(
  fechaPedidoIso: string | null | undefined,
  tiempoEntregaEnDias: number | null | undefined,
  ahora: Date = new Date()
): number {
  const fechaBase = normalizarFechaPedidoPedidoAFabrica(fechaPedidoIso, ahora);
  const llegadaIso = calcularFechaLlegadaPedidoIso(fechaBase, tiempoEntregaEnDias);
  const diasDesdeHoy = diasNumericosAcreditacionMenosHoyArgentina(llegadaIso);
  if (!Number.isFinite(diasDesdeHoy)) return 0;
  return Math.max(0, Math.trunc(diasDesdeHoy));
}

/**
 * Días hábiles desde mañana hasta la llegada del pedido.
 * El promedio diario es por día hábil, así que la cobertura usa estos pesos.
 */
export function calcularDiasHabilesProvisionHastaLlegadaPedidoAFabrica(
  fechaPedidoIso: string | null | undefined,
  tiempoEntregaEnDias: number | null | undefined,
  feriados: readonly Pick<FeriadoProyeccion, "fechaIso" | "apertura">[],
  ahora: Date = new Date()
): number {
  const diasCalendario = calcularDiasProvisionHastaLlegadaPedidoAFabrica(
    fechaPedidoIso,
    tiempoEntregaEnDias,
    ahora
  );
  return sumaDiasHabilesSiguientesProyeccion({
    desdeIso: dateToIsoYmdArgentina(ahora),
    diasCalendario,
    feriados: mapaFeriadosProyeccion(feriados),
  });
}

/**
 * Días hábiles de **TIEMPO STOCKEO**: los días calendario posteriores a la llegada.
 * `null` si no hay Tiempo Stockeo válido.
 */
export function calcularDiasHabilesStockeoPedidoAFabrica(
  fechaPedidoIso: string,
  tiempoEntregaEnDias: number | null | undefined,
  tiempoStockeo: number | null | undefined,
  feriados: readonly Pick<FeriadoProyeccion, "fechaIso" | "apertura">[]
): number | null {
  if (
    tiempoStockeo == null ||
    !Number.isFinite(tiempoStockeo) ||
    tiempoStockeo < 0
  ) {
    return null;
  }
  const llegada = calcularFechaLlegadaPedidoIso(
    fechaPedidoIso,
    tiempoEntregaEnDias
  );
  return sumaDiasHabilesSiguientesProyeccion({
    desdeIso: llegada,
    diasCalendario: Math.trunc(tiempoStockeo),
    feriados: mapaFeriadosProyeccion(feriados),
  });
}

/**
 * Fecha Stockeo = Fecha Llegada + Tiempo Stockeo (días **calendario**).
 * `null` si no hay Tiempo Stockeo válido.
 */
export function calcularFechaStockeoPedidoIso(
  fechaPedidoIso: string,
  tiempoEntregaEnDias: number | null | undefined,
  tiempoStockeo: number | null | undefined
): string | null {
  if (
    tiempoStockeo == null ||
    !Number.isFinite(tiempoStockeo) ||
    tiempoStockeo < 0
  ) {
    return null;
  }
  const llegada = calcularFechaLlegadaPedidoIso(
    fechaPedidoIso,
    tiempoEntregaEnDias
  );
  return addDaysToIsoYmdArgentina(llegada, Math.trunc(tiempoStockeo));
}

/** Redondeo half-up a 1 decimal, solo para mostrar PROM. VTA. */
export function redondearPromVtaUnDecimal(n: number): number {
  return Math.round(n * 10) / 10;
}

/**
 * Stock actual expresado en días hábiles de venta: stock / prom. vta. diario.
 * `null` si no hay promedio positivo.
 */
export function calcularStockEnDiasPedidoAFabrica(
  stockActual: number | null | undefined,
  promVta: number | null | undefined
): number | null {
  if (
    stockActual == null ||
    promVta == null ||
    !Number.isFinite(stockActual) ||
    !Number.isFinite(promVta) ||
    promVta <= 0
  ) {
    return null;
  }
  return Math.round(stockActual / promVta);
}

/**
 * Stock proyectado al llegar el pedido: stock − (días hábiles hasta la llegada × prom).
 * No requiere **TIEMPO STOCKEO**. `null` si no hay stock numérico.
 */
export function calcularStockAFechaLlegadaPedidoAFabrica(
  stockActual: number | null | undefined,
  promVta: number | null | undefined,
  diasHabilesHastaLlegada: number | null | undefined
): number | null {
  if (stockActual == null || !Number.isFinite(stockActual)) return null;
  const prom =
    promVta != null && Number.isFinite(promVta) ? Math.max(0, promVta) : 0;
  const entrega =
    diasHabilesHastaLlegada != null && Number.isFinite(diasHabilesHastaLlegada)
      ? Math.max(0, diasHabilesHastaLlegada)
      : 0;
  return Math.max(0, stockActual) - entrega * prom;
}

/** Filtro **PEDIDO**: hay **CANT. PED.** (> 0). Vacío, no numérico o ≤ 0 = no. */
export function cantPedidaPedidoAFabricaEsPositiva(
  raw: string | number | null | undefined
): boolean {
  if (raw == null) return false;
  if (typeof raw === "number") return Number.isFinite(raw) && raw > 0;
  const t = raw.trim();
  if (t === "") return false;
  const n = Number(t);
  return Number.isFinite(n) && n > 0;
}

/**
 * STOCK QUEBRADO: ya está en 0 (o menos), o el stock proyectado al llegar
 * el pedido es ≤ 0. Independiente de la fecha de pedido si UN. ACT. ≤ 0.
 */
export function esStockQuebradoPedidoAFabrica(
  stockHastaLlegada: number | null | undefined,
  stockActual?: number | null
): boolean {
  if (stockActual != null && Number.isFinite(stockActual) && stockActual <= 0) {
    return true;
  }
  return (
    stockHastaLlegada != null &&
    Number.isFinite(stockHastaLlegada) &&
    stockHastaLlegada <= 0
  );
}

/** Cant. sugerida calculada &gt; 0 (requiere TIEMPO STOCKEO). */
export function tienePedidoSugeridoPedidoAFabrica(
  cantSugerida: number | null | undefined
): boolean {
  return (
    cantSugerida != null &&
    Number.isFinite(cantSugerida) &&
    cantSugerida > 0
  );
}

export type InputsCantSugeridaPedidoAFabrica = {
  /** Stock actual total (suma sucursales `pedido`). */
  stockActual: number;
  /** Promedio de venta diario total (suma sucursales). */
  promVtaTotal: number;
  /**
   * Días hábiles desde hoy hasta la llegada del pedido.
   * null/undefined → 0.
   */
  tiempoEntregaEnDias: number | null | undefined;
  /**
   * Días hábiles de **TIEMPO STOCKEO**.
   * El filtro sigue en días calendario; acá entra la suma de pesos hábiles.
   * null/undefined/negativo → sin cálculo.
   */
  tiempoStockeo: number | null | undefined;
};

export type ResultadoCantSugeridaPedidoAFabrica = {
  /** Stock proyectado al llegar el pedido: stock − (entrega × prom). */
  stockAFechaLlegadaPedido: number;
  /** Cobertura deseada al stockear: días hábiles de stockeo × prom. */
  stockParaTiempoStockeo: number;
  /**
   * Cantidad cruda (≥ 0, sin redondeo de forma).
   * UNIDAD/BULTO se aplican con `redondearCantSugeridaPorFormaPedidoAFabrica`.
   */
  cantSugerida: number;
};

/**
 * Cant. sugerida Pedido A Fáb. (TOTAL).
 *
 * - Fecha Llegada Pedido = FECHA PEDIDO + `tiempo_entrega_en_dias`
 * - Fecha Stockeo = Fecha Llegada + Tiempo Stockeo (calendario)
 * - Stock a Fecha Llegada = Stock Actual − (días hábiles hasta la llegada × prom vta. total)
 * - Stock Para Tiempo Stockeo = días hábiles de Tiempo Stockeo × prom vta. total
 */
export function calcularCantSugeridaPedidoAFabrica(
  input: InputsCantSugeridaPedidoAFabrica
): ResultadoCantSugeridaPedidoAFabrica | null {
  const { stockActual, promVtaTotal, tiempoEntregaEnDias, tiempoStockeo } =
    input;

  if (
    tiempoStockeo == null ||
    !Number.isFinite(tiempoStockeo) ||
    tiempoStockeo < 0 ||
    !Number.isFinite(stockActual) ||
    !Number.isFinite(promVtaTotal)
  ) {
    return null;
  }

  const stockeoCalendario = Math.max(0, tiempoStockeo);
  const prom = Math.max(0, promVtaTotal);
  const stockAFechaLlegadaPedido =
    calcularStockAFechaLlegadaPedidoAFabrica(
      stockActual,
      promVtaTotal,
      tiempoEntregaEnDias
    ) ?? 0;
  const stockParaTiempoStockeo = stockeoCalendario * prom;

  const crudo =
    stockAFechaLlegadaPedido <= 0
      ? stockParaTiempoStockeo
      : stockParaTiempoStockeo - stockAFechaLlegadaPedido;

  return {
    stockAFechaLlegadaPedido,
    stockParaTiempoStockeo,
    cantSugerida: Math.max(0, crudo),
  };
}

/**
 * Redondeo de CANT. SUGERIDA según FORMA:
 * - UNIDAD → techo al entero siguiente (6,7 → 7).
 * - BULTO → techo al próximo múltiplo de `prod_lista.bulto` (6,7 y bulto 12 → 12).
 *   Sin bulto configurado → `null` (celda vacía).
 */
export function redondearCantSugeridaPorFormaPedidoAFabrica(
  crudo: number,
  forma: ReposicionFormaPedidoFabrica,
  bulto: number | null
): number | null {
  if (!Number.isFinite(crudo) || crudo < 0) return null;
  if (forma === "UNIDADES_FIJAS") {
    return Math.ceil(crudo);
  }
  if (bulto == null || !Number.isFinite(bulto) || bulto < 1) return null;
  if (crudo === 0) return 0;
  return Math.ceil(crudo / bulto) * bulto;
}

/** Crudo de la fórmula + redondeo UNIDAD/BULTO. `null` si no hay Tiempo Stockeo o no se puede redondear. */
export function resolverCantSugeridaPedidoAFabrica(
  input: InputsCantSugeridaPedidoAFabrica,
  forma: ReposicionFormaPedidoFabrica,
  bulto: number | null
): number | null {
  const calc = calcularCantSugeridaPedidoAFabrica(input);
  if (!calc) return null;
  return redondearCantSugeridaPorFormaPedidoAFabrica(
    calc.cantSugerida,
    forma,
    bulto
  );
}
