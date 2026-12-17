import {
  buscarPagoPorId,
  etiquetaPagoDesdeItem,
  filtrarPagosMargenContribucion,
  type FinAnaCosFinaPagoItem,
  type FormaPagoMargenContribucion,
} from "@/lib/finAnaCosFinaPagos";
import {
  cxTotalConIvaFinAnaCosFina,
  cxTotalSinIvaFinAnaCosFina,
} from "@/lib/finAnaCosFina";
import { roundPorcentaje0a100 } from "@/lib/format";
import {
  FIN_ANA_MC_FORMULA_DEFAULTS,
  type ParametrosFormulaMargenContribucion,
} from "@/lib/finAnaMcFormulas";
import type { EscalaCategoriaMc } from "@/lib/finAnaMcCategorias";

export type { ParametrosFormulaMargenContribucion } from "@/lib/finAnaMcFormulas";

export const FIN_ANA_MC_FORMULA_PARAMS_DEFAULT: ParametrosFormulaMargenContribucion =
  {
    pxListaCIva: FIN_ANA_MC_FORMULA_DEFAULTS.PX_LISTA_C_IVA.valor,
    ivaAlicuota: FIN_ANA_MC_FORMULA_DEFAULTS.IVA_ALICUOTA.valor,
    iibbAlicuota: FIN_ANA_MC_FORMULA_DEFAULTS.IIBB_ALICUOTA.valor,
    ivaFactor: 1 + FIN_ANA_MC_FORMULA_DEFAULTS.IVA_ALICUOTA.valor,
  };

export type { FormaPagoMargenContribucion } from "@/lib/finAnaCosFinaPagos";

export function idsFormasPagoMargenContribucion(
  pagos: FinAnaCosFinaPagoItem[]
): FormaPagoMargenContribucion[] {
  return filtrarPagosMargenContribucion(pagos).map((p) => p.id);
}

export function etiquetaFormaPagoMargenContribucion(
  formaPagoId: FormaPagoMargenContribucion,
  pagos: FinAnaCosFinaPagoItem[]
): string {
  const item = buscarPagoPorId(pagos, formaPagoId);
  return item ? etiquetaPagoDesdeItem(item) : formaPagoId;
}

/** Filas de datos de la grilla. */
export const FIN_ANA_MC_FILAS_DATO = [
  "PX_LISTA",
  "DESCUENTO",
  "PX_VENTA",
  "IVA",
  "IIBB",
  /** IIBB | IVA en una sola fila (vista compacta). */
  "IMPUESTOS",
  "CX_MERCADERIA",
  "CX_FINANCIERO",
  "MC",
  "MC_PONDERADO",
  /** Mezcla de M.C. CON IVA y SIN IVA según la participación de ventas. */
  "MC_MEZCLA",
  /** Promedio de M.C. PONDERADO entre las formas de pago visibles. */
  "MC_FINAL",
] as const;

export type FilaMargenContribucionDatoId = (typeof FIN_ANA_MC_FILAS_DATO)[number];

export type SeccionMargenContribucionId = "INGRESO" | "COSTOS" | "MARGEN";

export type SeccionMargenContribucion = {
  id: SeccionMargenContribucionId;
  etiqueta: string;
  /** Etiqueta horizontal para secciones de una sola fila (la vertical no entra en 2rem). */
  etiquetaCorta?: string;
  filas: readonly FilaMargenContribucionDatoId[];
};

/**
 * Tres bloques visuales (columna izquierda con etiqueta vertical).
 * Separadores primary entre secciones en la UI.
 */
export const FIN_ANA_MC_SECCIONES: readonly SeccionMargenContribucion[] = [
  {
    id: "INGRESO",
    etiqueta: "INGRESO",
    etiquetaCorta: "ING.",
    /** PX LISTA / PX VENTA se calculan en memoria (base $100) pero no se muestran. */
    filas: ["DESCUENTO"],
  },
  {
    id: "COSTOS",
    etiqueta: "COSTOS",
    filas: ["IMPUESTOS", "CX_MERCADERIA", "CX_FINANCIERO"],
  },
  {
    id: "MARGEN",
    etiqueta: "MARGEN",
    filas: ["MC", "MC_PONDERADO", "MC_MEZCLA", "MC_FINAL"],
  },
];

/** @deprecated Preferir `FIN_ANA_MC_SECCIONES`. Layout plano legacy. */
export type FilaMargenContribucionLayout =
  | { tipo: "dato"; id: FilaMargenContribucionDatoId }
  | { tipo: "subtotal"; id: "SUBTOTAL_COSTOS" }
  | { tipo: "espacio"; id: "SEPARACION" };

/** @deprecated Preferir `FIN_ANA_MC_SECCIONES`. */
export const FIN_ANA_MC_LAYOUT: FilaMargenContribucionLayout[] = [
  { tipo: "dato", id: "PX_LISTA" },
  { tipo: "dato", id: "DESCUENTO" },
  { tipo: "dato", id: "PX_VENTA" },
  { tipo: "espacio", id: "SEPARACION" },
  { tipo: "dato", id: "IVA" },
  { tipo: "dato", id: "IIBB" },
  { tipo: "dato", id: "CX_MERCADERIA" },
  { tipo: "dato", id: "CX_FINANCIERO" },
  { tipo: "dato", id: "MC" },
  { tipo: "dato", id: "MC_PONDERADO" },
];

const ETIQUETAS_FILA: Record<FilaMargenContribucionDatoId, string> = {
  PX_LISTA: "PX LISTA",
  DESCUENTO: "DESCUENTO",
  PX_VENTA: "PX VENTA",
  IVA: "IVA",
  IIBB: "IIBB",
  IMPUESTOS: "IMPUESTOS",
  CX_MERCADERIA: "CX MERCADERÍA",
  CX_FINANCIERO: "CX FINANCIERO",
  MC: "M.C",
  MC_PONDERADO: "M.C. NETO",
  MC_MEZCLA: "M.C. PONDERADO",
  MC_FINAL: "M.C. FINAL",
};

export function etiquetaFilaMargenContribucion(id: FilaMargenContribucionDatoId): string {
  return ETIQUETAS_FILA[id];
}

function fmtAlicuotaAyuda(valor: number): string {
  return valor.toLocaleString("es-AR", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 4,
  });
}

/** Fórmulas de ayuda (UI) para filas de COSTOS y MARGEN. */
export function ayudaFormulaFilaMargenContribucion(
  id: FilaMargenContribucionDatoId,
  params: ParametrosFormulaMargenContribucion = FIN_ANA_MC_FORMULA_PARAMS_DEFAULT
): string | null {
  const iva = fmtAlicuotaAyuda(params.ivaAlicuota);
  const iibb = fmtAlicuotaAyuda(params.iibbAlicuota);
  const mapa: Partial<Record<FilaMargenContribucionDatoId, string>> = {
    IVA: `(Px. Vta. sin IVA × ${iva}) / Px. Vta. C/ IVA`,
    IIBB: `(Px. Vta. sin IVA × ${iibb}) / Px. Vta. C/ IVA`,
    IMPUESTOS: `IIBB = (Px. Vta. sin IVA × ${iibb}) / Px. Vta. C/ IVA | IVA = (Px. Vta. sin IVA × ${iva}) / Px. Vta. C/ IVA`,
    CX_MERCADERIA:
      "((Px. Lista sin IVA) / (1 + porc. utilidad % / 100)) / Px. Vta. C/ IVA",
    CX_FINANCIERO:
      "FACTURA A → CX TOTAL S/ IVA; FACTURA C → CX TOTAL C/ IVA (catálogo terminal × pago).",
    MC: "1 − (IVA + IIBB + CX MERCADERÍA + CX FINANCIERO)",
    MC_PONDERADO: "M.C × Px. Venta C/ IVA",
    MC_MEZCLA:
      "(Ventas con IVA × M.C. con IVA) + (Ventas sin IVA × M.C. sin IVA)",
    MC_FINAL: "Promedio del M.C. PONDERADO de las formas de pago visibles",
  };
  return mapa[id] ?? null;
}

/** Descuento editable por columna (forma de pago). */
export function esFilaDescuentoPorFormaPagoMargenContribucion(
  id: FilaMargenContribucionDatoId
): boolean {
  return id === "DESCUENTO";
}

export function crearDescuentoPctPorFormaPagoVacios(
  formasPago: readonly FormaPagoMargenContribucion[] = []
): Record<FormaPagoMargenContribucion, number> {
  const map = {} as Record<FormaPagoMargenContribucion, number>;
  for (const forma of formasPago) {
    map[forma] = 0;
  }
  return map;
}

export function esFilaPorFormaPagoMargenContribucion(id: FilaMargenContribucionDatoId): boolean {
  return id === "CX_FINANCIERO" || id === "MC" || id === "MC_PONDERADO";
}

/**
 * PX LISTA de referencia del simulador (fallback si aún no hay fila en BD).
 * Preferir `ParametrosFormulaMargenContribucion.pxListaCIva` desde `fin_ana_mc_formulas`.
 */
export const FIN_ANA_MC_PX_LISTA_ESTIMADO_PORC_UTILIDAD =
  FIN_ANA_MC_FORMULA_DEFAULTS.PX_LISTA_C_IVA.valor;

/** Rango del descuento % por forma de pago (entero, puede ser negativo). */
export const FIN_ANA_MC_DESCUENTO_MIN = -100;
export const FIN_ANA_MC_DESCUENTO_MAX = 100;

/** Tipo de comprobante de venta (afecta IVA e IIBB en el simulador). */
export type TipoComprobanteVentaMargenContribucion =
  | "FACTURA_A"
  | "FACTURA_C";

export const FIN_ANA_MC_TIPOS_COMPROBANTE: TipoComprobanteVentaMargenContribucion[] = [
  "FACTURA_A",
  "FACTURA_C",
];

const ETIQUETAS_TIPO_COMPROBANTE: Record<
  TipoComprobanteVentaMargenContribucion,
  string
> = {
  FACTURA_A: "FACTURA A",
  FACTURA_C: "FACTURA C",
};

export function etiquetaTipoComprobanteVentaMargenContribucion(
  tipo: TipoComprobanteVentaMargenContribucion
): string {
  return ETIQUETAS_TIPO_COMPROBANTE[tipo];
}

/** Escenarios que muestra la UI: FACTURA A = CON IVA (resta IVA + IIBB), FACTURA C = SIN IVA. */
const ETIQUETAS_ESCENARIO_IVA: Record<TipoComprobanteVentaMargenContribucion, string> = {
  FACTURA_A: "CON IVA",
  FACTURA_C: "SIN IVA",
};

export function etiquetaEscenarioIvaMargenContribucion(
  tipo: TipoComprobanteVentaMargenContribucion
): string {
  return ETIQUETAS_ESCENARIO_IVA[tipo];
}

/** Rótulo de las celdas de dos escenarios (`fmtParEscenariosMargenContribucion`). */
export const ETIQUETA_PAR_ESCENARIOS_MC = `${ETIQUETAS_ESCENARIO_IVA.FACTURA_A} | ${ETIQUETAS_ESCENARIO_IVA.FACTURA_C}`;

/** Rótulo de la fila IMPUESTOS (`IIBB | IVA`, escenario CON IVA). */
export const ETIQUETA_PAR_IMPUESTOS_MC = "IIBB | IVA";

/** Segunda línea del CONCEPTO para filas que muestran un par de valores `a | b`. */
export function subetiquetaFilaMargenContribucion(
  id: FilaMargenContribucionDatoId
): string | null {
  if (id === "MC" || id === "MC_PONDERADO") return ETIQUETA_PAR_ESCENARIOS_MC;
  if (id === "IMPUESTOS") return ETIQUETA_PAR_IMPUESTOS_MC;
  return null;
}

export function aplicaImpuestosComprobanteMargenContribucion(
  tipo: TipoComprobanteVentaMargenContribucion
): { aplicaIva: boolean; aplicaIibb: boolean } {
  switch (tipo) {
    case "FACTURA_C":
      return { aplicaIva: false, aplicaIibb: false };
    case "FACTURA_A":
    default:
      return { aplicaIva: true, aplicaIibb: true };
  }
}

/** @deprecated Usar `FilaMargenContribucionDatoId`. */
export type FilaMargenContribucionId = FilaMargenContribucionDatoId;

/** @deprecated Usar `FIN_ANA_MC_LAYOUT`. */
export const FIN_ANA_MC_FILAS = FIN_ANA_MC_FILAS_DATO;

/** Precio neto sin IVA desde precio con IVA incluido. */
export function netoSinIvaMargenContribucion(
  precioConIva: number,
  ivaFactor: number = FIN_ANA_MC_FORMULA_PARAMS_DEFAULT.ivaFactor
): number {
  if (!(ivaFactor > 0)) return 0;
  return precioConIva / ivaFactor;
}

/**
 * PX VENTA C/ IVA = PX LISTA C/ IVA × (1 + descuento % / 100).
 * Signo: negativo = descuento (p. ej. −25 → 75); positivo = recargo (p. ej. +10 → 110).
 * El input usa `defaultNegative` (siempre arranca en −).
 */
export function pxVentaMargenContribucion(
  pxLista: number,
  descuentoPct: number
): number {
  if (!(pxLista > 0)) return 0;
  const factor = 1 + descuentoPct / 100;
  return Math.round(pxLista * Math.max(0, factor));
}

/** @deprecated Usar `pxVentaMargenContribucion`. */
export const precioVentaMargenContribucion = pxVentaMargenContribucion;

/**
 * Ratio IVA sobre PX VENTA C/ IVA: `(PX VTA S/ IVA × alícuota) / PX VTA C/ IVA`.
 */
export function ivaRatioMargenContribucion(
  pxVenta: number,
  params: ParametrosFormulaMargenContribucion = FIN_ANA_MC_FORMULA_PARAMS_DEFAULT
): number {
  if (!(pxVenta > 0)) return 0;
  return (
    (netoSinIvaMargenContribucion(pxVenta, params.ivaFactor) *
      params.ivaAlicuota) /
    pxVenta
  );
}

/**
 * Ratio IIBB sobre PX VENTA C/ IVA: `(PX VTA S/ IVA × alícuota) / PX VTA C/ IVA`.
 */
export function iibbRatioMargenContribucion(
  pxVenta: number,
  params: ParametrosFormulaMargenContribucion = FIN_ANA_MC_FORMULA_PARAMS_DEFAULT
): number {
  if (!(pxVenta > 0)) return 0;
  return (
    (netoSinIvaMargenContribucion(pxVenta, params.ivaFactor) *
      params.iibbAlicuota) /
    pxVenta
  );
}

/**
 * CX MERCADERÍA (pesos): `(PX LISTA S/ IVA) / (1 + porc. utilidad % / 100)`.
 */
export function cxMercaderiaPesosDesdePorcUtilidadMargenContribucion(
  pxLista: number,
  porcUtilidadPct: number | null,
  params: ParametrosFormulaMargenContribucion = FIN_ANA_MC_FORMULA_PARAMS_DEFAULT
): number | null {
  if (!(pxLista > 0) || porcUtilidadPct == null || !(porcUtilidadPct >= 0)) {
    return null;
  }
  const netoLista = netoSinIvaMargenContribucion(pxLista, params.ivaFactor);
  const factorUtilidad = 1 + porcUtilidadPct / 100;
  if (!(factorUtilidad > 0)) return null;
  return netoLista / factorUtilidad;
}

/**
 * Ratio CX MERCADERÍA sobre PX VENTA C/ IVA:
 * `((PX LISTA S/ IVA) / (1 + porc. utilidad % / 100)) / PX VTA C/ IVA`.
 */
export function cxMercaderiaRatioMargenContribucion(
  pxLista: number,
  porcUtilidadPct: number | null,
  pxVenta: number,
  params: ParametrosFormulaMargenContribucion = FIN_ANA_MC_FORMULA_PARAMS_DEFAULT
): number | null {
  if (!(pxVenta > 0)) return null;
  const cxPesos = cxMercaderiaPesosDesdePorcUtilidadMargenContribucion(
    pxLista,
    porcUtilidadPct,
    params
  );
  if (cxPesos == null) return null;
  return cxPesos / pxVenta;
}

/** @deprecated Usar `cxMercaderiaPesosDesdePorcUtilidadMargenContribucion`. */
export function cxMercaderiaDesdePorcUtilidadMargenContribucion(
  pxLista: number,
  porcUtilidadPct: number,
  params: ParametrosFormulaMargenContribucion = FIN_ANA_MC_FORMULA_PARAMS_DEFAULT
): number | null {
  const pesos = cxMercaderiaPesosDesdePorcUtilidadMargenContribucion(
    pxLista,
    porcUtilidadPct,
    params
  );
  return pesos == null ? null : Math.round(pesos);
}

/**
 * @deprecated Usar `cxMercaderiaRatioMargenContribucion`.
 */
export function cxMercaderiaMargenContribucion(
  precioVenta: number,
  porcUtilidadPct: number,
  params: ParametrosFormulaMargenContribucion = FIN_ANA_MC_FORMULA_PARAMS_DEFAULT
): number | null {
  return cxMercaderiaDesdePorcUtilidadMargenContribucion(
    precioVenta,
    porcUtilidadPct,
    params
  );
}

export type InputsMargenContribucion = {
  pxLista: number;
  descuentoPct: number;
  /** `null` = PORC. UTILIDAD vacío (CX MERCADERÍA y márgenes sin valor). */
  porcUtilidadPct: number | null;
  tipoComprobante?: TipoComprobanteVentaMargenContribucion;
  formulas?: ParametrosFormulaMargenContribucion;
};

/** Valores calculados: `iva` / `iibb` / `cxMercaderia` son **ratios** sobre PX VENTA (0–1). */
export type ValoresCalculadosMargenContribucion = {
  precioVenta: number;
  iva: number;
  iibb: number;
  cxMercaderia: number | null;
};

export function calcularValoresMargenContribucion(
  inputs: InputsMargenContribucion
): ValoresCalculadosMargenContribucion {
  const formulas = inputs.formulas ?? FIN_ANA_MC_FORMULA_PARAMS_DEFAULT;
  const precioVenta = pxVentaMargenContribucion(
    inputs.pxLista,
    inputs.descuentoPct
  );
  const tipoComprobante = inputs.tipoComprobante ?? "FACTURA_A";
  const { aplicaIva, aplicaIibb } =
    aplicaImpuestosComprobanteMargenContribucion(tipoComprobante);

  return {
    precioVenta,
    iva: aplicaIva ? ivaRatioMargenContribucion(precioVenta, formulas) : 0,
    iibb: aplicaIibb ? iibbRatioMargenContribucion(precioVenta, formulas) : 0,
    cxMercaderia: cxMercaderiaRatioMargenContribucion(
      inputs.pxLista,
      inputs.porcUtilidadPct,
      precioVenta,
      formulas
    ),
  };
}

/** CX FINANCIERO (ratio): % de Costos Financieros / 100. */
export function cxFinancieroRatioMargenContribucion(cxFinPct: number): number {
  if (!(cxFinPct > 0)) return 0;
  return cxFinPct / 100;
}

/** @deprecated Usar `cxFinancieroRatioMargenContribucion` (ya no se expresa en pesos). */
export function cxFinancieroPesosMargenContribucion(
  pxVenta: number,
  cxFinPct: number
): number {
  if (!(pxVenta > 0) || !(cxFinPct > 0)) return 0;
  return Math.round(pxVenta * (cxFinPct / 100));
}

/**
 * Entero hacia abajo. Antes se estabiliza a 6 decimales para que un 19,999999
 * de coma flotante no baje a 19.
 */
function enteroHaciaAbajoMargenContribucion(pct: number): number {
  return Math.floor(Math.round(pct * 1_000_000) / 1_000_000);
}

/**
 * Formato de ratios (0–1 → `N%`). Acepta también montos base-100 (M.C NETO).
 * `escala`: `"ratio"` (default) multiplica ×100; `"base100"` toma el valor tal cual.
 * El entero es hacia abajo.
 */
export function fmtCeldaMontoMargenContribucion(
  valor: number | null | undefined,
  escala: "ratio" | "base100" = "ratio"
): string {
  if (valor == null || Number.isNaN(valor)) return "—";
  const pct = escala === "ratio" ? valor * 100 : valor;
  return `${enteroHaciaAbajoMargenContribucion(pct).toLocaleString("es-AR")}%`;
}

/** Celda con dos valores `a | b` (p. ej. `3% | 17%`); `—` si no hay ninguno. */
export function fmtParCeldaMargenContribucion(
  a: number | null,
  b: number | null,
  escala: "ratio" | "base100" = "ratio"
): string {
  if (a == null && b == null) return "—";
  return `${fmtCeldaMontoMargenContribucion(a, escala)} | ${fmtCeldaMontoMargenContribucion(b, escala)}`;
}

/** Celda de dos escenarios: `CON IVA | SIN IVA` (p. ej. `10% | 31%`); `—` si no hay ninguno. */
export function fmtParEscenariosMargenContribucion(
  conIva: number | null,
  sinIva: number | null,
  escala: "ratio" | "base100" = "ratio"
): string {
  return fmtParCeldaMargenContribucion(conIva, sinIva, escala);
}

/** Suma de costos (ratios): IVA + IIBB + CX MERCADERÍA + CX FINANCIERO. */
export function sumaCostosRatioMargenContribucionPorFormaPago(
  calculados: ValoresCalculadosMargenContribucion,
  cxFinPct: number
): number | null {
  if (!(calculados.precioVenta > 0)) return null;
  if (calculados.cxMercaderia == null) return null;
  const cxFin = cxFinancieroRatioMargenContribucion(cxFinPct);
  return calculados.iva + calculados.iibb + calculados.cxMercaderia + cxFin;
}

/** @deprecated Usar `sumaCostosRatioMargenContribucionPorFormaPago`. */
export function subtotalCostosMargenContribucionPorFormaPago(
  calculados: ValoresCalculadosMargenContribucion,
  cxFinPct: number
): number | null {
  return sumaCostosRatioMargenContribucionPorFormaPago(calculados, cxFinPct);
}

/** M.C (ratio) = 1 − suma de costos. */
export function mcMargenContribucionPorFormaPago(
  calculados: ValoresCalculadosMargenContribucion,
  cxFinPct: number
): number | null {
  const suma = sumaCostosRatioMargenContribucionPorFormaPago(
    calculados,
    cxFinPct
  );
  if (suma == null) return null;
  return 1 - suma;
}

/** M.C. NETO = M.C × PX VENTA (escala base-100 del simulador). Antes, M.C PONDERADO. */
export function mcPonderadoMargenContribucionPorFormaPago(
  calculados: ValoresCalculadosMargenContribucion,
  cxFinPct: number
): number | null {
  const mc = mcMargenContribucionPorFormaPago(calculados, cxFinPct);
  if (mc == null || !(calculados.precioVenta > 0)) return null;
  return mc * calculados.precioVenta;
}

/**
 * M.C. PONDERADO (puntos porcentuales) según la participación de ventas.
 * Usa el M.C. ya llevado al entero hacia abajo que muestra la celda.
 * `participacion*Pct` son enteros que suman 100.
 */
export function mcMezclaVentasPct(
  mcConIva: number | null,
  mcSinIva: number | null,
  participacionConIvaPct: number,
  participacionSinIvaPct: number
): number | null {
  if (mcConIva == null || mcSinIva == null) return null;
  if (!Number.isFinite(mcConIva) || !Number.isFinite(mcSinIva)) return null;
  const con = enteroHaciaAbajoMargenContribucion(mcConIva * 100);
  const sin = enteroHaciaAbajoMargenContribucion(mcSinIva * 100);
  return (
    (participacionConIvaPct / 100) * con + (participacionSinIvaPct / 100) * sin
  );
}

/** Formas habilitadas, descuentos y CX con los que se arma el M.C BRUTO C/ IVA. */
export type ContextoMcBrutoConIva = {
  columnas: readonly {
    id: string;
    cxFinPctPorTipo: Record<TipoComprobanteVentaMargenContribucion, number>;
  }[];
  descuentoPctPorColumna: Readonly<Record<string, number>>;
  pxLista: number;
  formulas: ParametrosFormulaMargenContribucion;
};

/**
 * M.C BRUTO del lado CON IVA (FACTURA A), al entero hacia abajo que muestra la celda.
 */
function mcBrutoConIvaEnteroEnMarcacion(params: {
  pxLista: number;
  descuentoPct: number;
  porcUtilidadPct: number;
  cxFinPctConIva: number;
  formulas: ParametrosFormulaMargenContribucion;
}): number | null {
  const calculados = calcularValoresMargenContribucion({
    pxLista: params.pxLista,
    descuentoPct: params.descuentoPct,
    porcUtilidadPct: params.porcUtilidadPct,
    tipoComprobante: "FACTURA_A",
    formulas: params.formulas,
  });
  const mc = mcMargenContribucionPorFormaPago(calculados, params.cxFinPctConIva);
  if (mc == null) return null;
  return enteroHaciaAbajoMargenContribucion(mc * 100);
}

/**
 * Promedio del M.C BRUTO C/ IVA de todas las formas del contexto, no de la vista filtrada.
 * Cada forma entra con el entero hacia abajo de su celda. % C/ IVA no participa.
 */
export function mcBrutoConIvaPromEnMarcacion(
  ctx: ContextoMcBrutoConIva,
  porcUtilidadPct: number
): number | null {
  if (ctx.columnas.length === 0) return null;
  const valores = ctx.columnas.map((columna) =>
    mcBrutoConIvaEnteroEnMarcacion({
      pxLista: ctx.pxLista,
      descuentoPct: ctx.descuentoPctPorColumna[columna.id] ?? 0,
      porcUtilidadPct,
      cxFinPctConIva: columna.cxFinPctPorTipo.FACTURA_A,
      formulas: ctx.formulas,
    })
  );
  return mcFinalPromedioPct(valores);
}

/** Enteros de M.C BRUTO C/ IVA alcanzables entre marcación 0 y 300. */
export function limitesMcBrutoConIva(
  ctx: ContextoMcBrutoConIva
): { min: number; max: number } | null {
  const bajo = mcBrutoConIvaPromEnMarcacion(ctx, MC_GRAFICO_PORC_UTILIDAD_MIN);
  const alto = mcBrutoConIvaPromEnMarcacion(ctx, MC_GRAFICO_PORC_UTILIDAD_MAX);
  if (bajo == null || alto == null) return null;
  const min = Math.round(Math.min(bajo, alto));
  const max = Math.round(Math.max(bajo, alto));
  if (max <= min) return null;
  return { min, max };
}

/**
 * Marcación entera cuyo M.C BRUTO C/ IVA queda más cerca del objetivo.
 * `null` si no hay formas o el objetivo está fuera de lo que la marcación puede dar.
 */
export function marcacionDeMcBrutoConIva(
  ctx: ContextoMcBrutoConIva,
  mcObjetivo: number
): number | null {
  const bajo = mcBrutoConIvaPromEnMarcacion(ctx, MC_GRAFICO_PORC_UTILIDAD_MIN);
  const alto = mcBrutoConIvaPromEnMarcacion(ctx, MC_GRAFICO_PORC_UTILIDAD_MAX);
  if (bajo == null || alto == null) return null;
  const piso = Math.min(bajo, alto);
  const techo = Math.max(bajo, alto);
  if (mcObjetivo < piso - 0.5 || mcObjetivo > techo + 0.5) return null;
  if (mcObjetivo <= piso) return MC_GRAFICO_PORC_UTILIDAD_MIN;
  if (mcObjetivo >= techo) return MC_GRAFICO_PORC_UTILIDAD_MAX;

  let lo = MC_GRAFICO_PORC_UTILIDAD_MIN;
  let hi = MC_GRAFICO_PORC_UTILIDAD_MAX;
  while (lo < hi) {
    const mid = Math.floor((lo + hi) / 2);
    const prom = mcBrutoConIvaPromEnMarcacion(ctx, mid);
    if (prom == null) return null;
    if (prom < mcObjetivo) lo = mid + 1;
    else hi = mid;
  }
  const promLo = mcBrutoConIvaPromEnMarcacion(ctx, lo);
  const promPrev = lo > 0 ? mcBrutoConIvaPromEnMarcacion(ctx, lo - 1) : null;
  if (promLo == null) return lo;
  if (promPrev == null) return lo;
  return Math.abs(promPrev - mcObjetivo) <= Math.abs(promLo - mcObjetivo)
    ? lo - 1
    : lo;
}

/** Escala del modal: el entero editable es el M.C BRUTO C/ IVA y la marcación es la que se guarda. */
export function escalaCategoriaDesdeMcBrutoConIva(
  ctx: ContextoMcBrutoConIva
): EscalaCategoriaMc | null {
  const limites = limitesMcBrutoConIva(ctx);
  if (!limites) return null;
  return {
    min: limites.min,
    max: limites.max,
    mcDeMarcacion: (marcacion) => {
      const prom = mcBrutoConIvaPromEnMarcacion(ctx, marcacion);
      return prom == null ? Number.NaN : Math.round(prom);
    },
    marcacionDeMc: (mc) => marcacionDeMcBrutoConIva(ctx, mc) ?? Number.NaN,
  };
}

/**
 * M.C. POND. PROM. de una marcación: promedio del M.C. PONDERADO de las formas
 * habilitadas, pesado por el % de participación de cada una, y con el % de venta
 * con IVA / sin IVA. Un decimal, igual que el PROM. de la grilla.
 * `null` si ninguna forma tiene ponderado o si todos los % están en 0.
 */
export function mcPondPromedioDeMarcacion(params: {
  porcUtilidadPct: number;
  columnas: readonly {
    id: string;
    cxFinPctPorTipo: Record<TipoComprobanteVentaMargenContribucion, number>;
  }[];
  descuentoPctPorColumna: Readonly<Record<string, number>>;
  participacionPctPorColumna: Readonly<Record<string, number>>;
  pxLista: number;
  formulas: ParametrosFormulaMargenContribucion;
  participacionConIvaPct: number;
  participacionSinIvaPct: number;
}): number | null {
  const prom = mcPonderadoPromedioPorParticipacion(
    params.columnas.map((columna) => ({
      valor: mcPonderadoEnPorcUtilidadMargenContribucion({
        pxLista: params.pxLista,
        descuentoPct: params.descuentoPctPorColumna[columna.id] ?? 0,
        porcUtilidadPct: params.porcUtilidadPct,
        cxFinPctConIva: columna.cxFinPctPorTipo.FACTURA_A,
        cxFinPctSinIva: columna.cxFinPctPorTipo.FACTURA_C,
        formulas: params.formulas,
        participacionConIvaPct: params.participacionConIvaPct,
        participacionSinIvaPct: params.participacionSinIvaPct,
      }),
      participacionPct: params.participacionPctPorColumna[columna.id] ?? 0,
    }))
  );
  if (prom == null) return null;
  return Math.round(prom * 10) / 10;
}

/** M.C. FINAL: promedio simple de los M.C. PONDERADO con valor. */
export function mcFinalPromedioPct(valores: readonly (number | null)[]): number | null {
  const validos = valores.filter((valor): valor is number => valor != null && Number.isFinite(valor));
  if (validos.length === 0) return null;
  return validos.reduce((acc, valor) => acc + valor, 0) / validos.length;
}

/**
 * PROM. de M.C. POND. con el % de cada forma.
 * Suma (% × M.C. POND.) / suma de los %. Un 0 no entra. Si el total es 0, `null`.
 */
export function mcPonderadoPromedioPorParticipacion(
  filas: readonly { valor: number | null; participacionPct: number }[]
): number | null {
  let peso = 0;
  let suma = 0;
  for (const fila of filas) {
    if (fila.valor == null || !Number.isFinite(fila.valor)) continue;
    if (!Number.isFinite(fila.participacionPct) || fila.participacionPct <= 0) continue;
    peso += fila.participacionPct;
    suma += fila.valor * fila.participacionPct;
  }
  if (peso <= 0) return null;
  return suma / peso;
}

/** Porcentaje con hasta un decimal (`22,6%`). */
export function fmtPctHastaUnDecimalMargenContribucion(valor: number | null | undefined): string {
  if (valor == null || Number.isNaN(valor)) return "—";
  return `${valor.toLocaleString("es-AR", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 1,
  })}%`;
}

export type CxFinancieroPorFormaPago = Record<FormaPagoMargenContribucion, number>;

/** Subconjunto de `FinAnaCosFinaItem` para cálculo en cliente (sin Prisma). */
export type FilaCostosFinancierosMargenContribucion = {
  habilitado: boolean;
  impCheque: boolean;
  terminalId: string | null;
  pagoId: string;
  arancel: number;
  costoFinanciero: number;
};

/** CX FINANCIERO (%) de una fila de Cobros & Cx Financiero: FACTURA A → S/ IVA; FACTURA C → C/ IVA. */
export function cxTotalPorTipoComprobanteMargenContribucion(
  fila: Pick<
    FilaCostosFinancierosMargenContribucion,
    "impCheque" | "arancel" | "costoFinanciero"
  >,
  tipoComprobante: TipoComprobanteVentaMargenContribucion
): number {
  return tipoComprobante === "FACTURA_A"
    ? cxTotalSinIvaFinAnaCosFina(
        fila.impCheque,
        fila.arancel,
        fila.costoFinanciero
      )
    : cxTotalConIvaFinAnaCosFina(
        fila.impCheque,
        fila.arancel,
        fila.costoFinanciero
      );
}

function promedioCxTotalMargenContribucion(
  filas: FilaCostosFinancierosMargenContribucion[],
  tipoComprobante: TipoComprobanteVentaMargenContribucion
): number {
  if (filas.length === 0) return 0;
  const suma = filas.reduce(
    (acc, fila) =>
      acc + cxTotalPorTipoComprobanteMargenContribucion(fila, tipoComprobante),
    0
  );
  return roundPorcentaje0a100(suma / filas.length);
}

/**
 * CX FINANCIERO por forma de pago desde Costos Financieros:
 * - **FACTURA A** → **CX TOTAL S/ IVA**
 * - **FACTURA C** → **CX TOTAL C/ IVA**
 * Si `terminalId` está definido, solo filas de esa terminal habilitadas; si no, promedio entre terminales habilitadas.
 */
export function mapCxFinancieroPorFormaPago(
  filas: FilaCostosFinancierosMargenContribucion[],
  pagosCatalogo: FinAnaCosFinaPagoItem[],
  terminalId?: string,
  tipoComprobante: TipoComprobanteVentaMargenContribucion = "FACTURA_A"
): CxFinancieroPorFormaPago {
  const habilitadas = filas.filter(
    (fila) =>
      fila.habilitado && (terminalId == null || fila.terminalId === terminalId)
  );

  const map = {} as CxFinancieroPorFormaPago;

  for (const pago of filtrarPagosMargenContribucion(pagosCatalogo)) {
    if (pago.enCostosFinancieros) {
      const delPago = habilitadas.filter((fila) => fila.pagoId === pago.id);
      map[pago.id] = promedioCxTotalMargenContribucion(delPago, tipoComprobante);
    } else {
      map[pago.id] = 0;
    }
  }

  return map;
}

/** Rango del gráfico M.C vs PORC. UTILIDAD (eje X) = valores aceptados por el filtro PORC. UTILIDAD. */
export const MC_GRAFICO_PORC_UTILIDAD_MIN = 0;
export const MC_GRAFICO_PORC_UTILIDAD_MAX = 300;
export const MC_GRAFICO_PORC_UTILIDAD_STEP = 5;

export type PuntoMcVsPorcUtilidad = {
  porcUtilidadPct: number;
  /** Valor del eje Y en % de visualización (M.C ratio×100 o M.C PONDERADO base-100). */
  mcPct: number | null;
};

export type MetricaGraficoMcMargenContribucion =
  | "CX_MERCADERIA"
  | "CX_FINANCIERO"
  | "MC"
  | "MC_PONDERADO";

export const FIN_ANA_MC_METRICAS_GRAFICO = [
  "CX_MERCADERIA",
  "CX_FINANCIERO",
  "MC",
  "MC_PONDERADO",
] as const satisfies readonly MetricaGraficoMcMargenContribucion[];

/** Métrica con la que arranca el gráfico y a la que vuelve Limpiar. No se persiste. */
export const METRICA_GRAFICO_MC_INICIAL: MetricaGraficoMcMargenContribucion =
  "MC_PONDERADO";

export const ETIQUETA_METRICA_GRAFICO_MC: Record<
  MetricaGraficoMcMargenContribucion,
  string
> = {
  CX_MERCADERIA: "CX MERCADERÍA",
  CX_FINANCIERO: "CX FINANCIERO",
  MC: "M.C",
  MC_PONDERADO: "M.C. NETO",
};

/** Etiqueta corta para cabecera de columna en checklist del gráfico. */
export const ETIQUETA_CORTA_METRICA_GRAFICO_MC: Record<
  MetricaGraficoMcMargenContribucion,
  string
> = {
  CX_MERCADERIA: "CX MERC.",
  CX_FINANCIERO: "CX FIN.",
  MC: "M.C",
  MC_PONDERADO: "M.C. NETO",
};

function valorYGraficoMcMargenContribucion(
  calculados: ValoresCalculadosMargenContribucion,
  cxFinPct: number,
  metrica: MetricaGraficoMcMargenContribucion
): number | null {
  switch (metrica) {
    case "CX_MERCADERIA":
      if (calculados.cxMercaderia == null) return null;
      return calculados.cxMercaderia * 100;
    case "CX_FINANCIERO":
      return cxFinancieroRatioMargenContribucion(cxFinPct) * 100;
    case "MC_PONDERADO":
      return mcPonderadoMargenContribucionPorFormaPago(calculados, cxFinPct);
    case "MC":
    default: {
      const mc = mcMargenContribucionPorFormaPago(calculados, cxFinPct);
      return mc == null ? null : mc * 100;
    }
  }
}

/**
 * Serie de la métrica elegida variando PORC. UTILIDAD en [min, max].
 * Usa descuento / CX / tipo / fórmulas actuales.
 */
export function serieMcVsPorcUtilidadMargenContribucion(params: {
  pxLista: number;
  descuentoPct: number;
  cxFinPct: number;
  tipoComprobante: TipoComprobanteVentaMargenContribucion;
  formulas: ParametrosFormulaMargenContribucion;
  metrica?: MetricaGraficoMcMargenContribucion;
  porcMin?: number;
  porcMax?: number;
  step?: number;
}): PuntoMcVsPorcUtilidad[] {
  const porcMin = params.porcMin ?? MC_GRAFICO_PORC_UTILIDAD_MIN;
  const porcMax = params.porcMax ?? MC_GRAFICO_PORC_UTILIDAD_MAX;
  const step = params.step ?? MC_GRAFICO_PORC_UTILIDAD_STEP;
  const metrica = params.metrica ?? "MC";
  const puntos: PuntoMcVsPorcUtilidad[] = [];

  for (let porc = porcMin; porc <= porcMax + 1e-9; porc += step) {
    const porcUtilidadPct = Math.round(porc * 100) / 100;
    const calculados = calcularValoresMargenContribucion({
      pxLista: params.pxLista,
      descuentoPct: params.descuentoPct,
      porcUtilidadPct,
      tipoComprobante: params.tipoComprobante,
      formulas: params.formulas,
    });
    puntos.push({
      porcUtilidadPct,
      mcPct: valorYGraficoMcMargenContribucion(
        calculados,
        params.cxFinPct,
        metrica
      ),
    });
  }

  return puntos;
}

/** Valor Y (%) en un PORC. UTILIDAD puntual (misma lógica que la serie). */
export function mcPctEnPorcUtilidadMargenContribucion(params: {
  pxLista: number;
  descuentoPct: number;
  cxFinPct: number;
  tipoComprobante: TipoComprobanteVentaMargenContribucion;
  formulas: ParametrosFormulaMargenContribucion;
  porcUtilidadPct: number;
  metrica?: MetricaGraficoMcMargenContribucion;
}): number | null {
  const calculados = calcularValoresMargenContribucion({
    pxLista: params.pxLista,
    descuentoPct: params.descuentoPct,
    porcUtilidadPct: params.porcUtilidadPct,
    tipoComprobante: params.tipoComprobante,
    formulas: params.formulas,
  });
  return valorYGraficoMcMargenContribucion(
    calculados,
    params.cxFinPct,
    params.metrica ?? "MC"
  );
}

/** M.C. ponderado (mezcla con IVA / sin IVA) en un PORC. UTILIDAD. */
export function mcPonderadoEnPorcUtilidadMargenContribucion(params: {
  pxLista: number;
  descuentoPct: number;
  porcUtilidadPct: number;
  cxFinPctConIva: number;
  cxFinPctSinIva: number;
  formulas: ParametrosFormulaMargenContribucion;
  participacionConIvaPct: number;
  participacionSinIvaPct: number;
}): number | null {
  const mcDe = (
    tipoComprobante: TipoComprobanteVentaMargenContribucion,
    cxFinPct: number
  ) => {
    const calculados = calcularValoresMargenContribucion({
      pxLista: params.pxLista,
      descuentoPct: params.descuentoPct,
      porcUtilidadPct: params.porcUtilidadPct,
      tipoComprobante,
      formulas: params.formulas,
    });
    return mcMargenContribucionPorFormaPago(calculados, cxFinPct);
  };
  return mcMezclaVentasPct(
    mcDe("FACTURA_A", params.cxFinPctConIva),
    mcDe("FACTURA_C", params.cxFinPctSinIva),
    params.participacionConIvaPct,
    params.participacionSinIvaPct
  );
}

/** Serie del gráfico: PORC. UTILIDAD en X, M.C. ponderado en Y. */
export function serieMcPonderadoVsPorcUtilidadMargenContribucion(params: {
  pxLista: number;
  descuentoPct: number;
  cxFinPctConIva: number;
  cxFinPctSinIva: number;
  formulas: ParametrosFormulaMargenContribucion;
  participacionConIvaPct: number;
  participacionSinIvaPct: number;
  porcMin?: number;
  porcMax?: number;
  step?: number;
}): PuntoMcVsPorcUtilidad[] {
  const porcMin = params.porcMin ?? MC_GRAFICO_PORC_UTILIDAD_MIN;
  const porcMax = params.porcMax ?? MC_GRAFICO_PORC_UTILIDAD_MAX;
  const step = params.step ?? MC_GRAFICO_PORC_UTILIDAD_STEP;
  const puntos: PuntoMcVsPorcUtilidad[] = [];

  for (let porc = porcMin; porc <= porcMax + 1e-9; porc += step) {
    const porcUtilidadPct = Math.round(porc * 100) / 100;
    puntos.push({
      porcUtilidadPct,
      mcPct: mcPonderadoEnPorcUtilidadMargenContribucion({
        ...params,
        porcUtilidadPct,
      }),
    });
  }

  return puntos;
}

/** Colores de series del gráfico (tokens de marca / mezclas). */
export const COLORES_SERIE_GRAFICO_MC = [
  "var(--primary)",
  "var(--accent2)",
  "color-mix(in oklab, var(--primary) 65%, black)",
  "color-mix(in oklab, var(--accent2) 55%, black)",
  "color-mix(in oklab, var(--primary) 45%, var(--accent2))",
  "color-mix(in oklab, var(--foreground) 55%, var(--primary))",
  "var(--accent)",
  "color-mix(in oklab, var(--destructive) 80%, var(--primary))",
] as const;
