/**
 * Costos Variables del Balance mensual que salen de libros automáticos (no de Gastos):
 * Cx Merc. Vend., Cx Fin Cobros, Balance IVA y Balance IIBB.
 */

/** Tipo de gasto bajo el que se suman (debe contener `VARIABLE`: ver `partCostosVariablesFijos`). */
export const TIPO_GASTO_LIBROS_BALANCE = "GASTO VARIABLE";

export const LIBROS_BALANCE_MENSUAL = {
  cxMercaderia: { gasto: "CX MERCADERÍA", rubro: "MERCADERÍA", fuente: "CX MERC. VEND." },
  cxFinanciero: { gasto: "CX FIN. COBRO", rubro: "MERCADERÍA", fuente: "CX FIN COBROS" },
  iva: { gasto: "IVA", rubro: "IMPUESTOS", fuente: "BALANCE IVA" },
  iibb: { gasto: "IIBB", rubro: "IMPUESTOS", fuente: "BALANCE IIBB" },
} as const;

export type LibroBalanceMensual = keyof typeof LIBROS_BALANCE_MENSUAL;

/** Sucursal ficticia de los movimientos sin sucursal (compras, ajustes): se reparte en partes iguales. */
export const SUCURSAL_REPARTO_LIBROS = "SIN SUCURSAL (REPARTO)";

function normalizarNombreGasto(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toUpperCase();
}

/** Gastos del catálogo que antes se cargaban a mano y ahora reemplaza un libro (comparación sin tildes). */
const GASTOS_CATALOGO_REEMPLAZADOS = new Set(
  ["IVA", "IIBB", "MERCADERÍA", "COSTOS FIN. COBRO"].map(normalizarNombreGasto)
);

/** IVA o IIBB del libro (`IVA` / `IIBB`). `null` si el gasto es otro. */
export function claveImpuestoBalance(gastoNombre: string): "iva" | "iibb" | null {
  const n = normalizarNombreGasto(gastoNombre);
  if (n === "IVA") return "iva";
  if (n === "IIBB") return "iibb";
  return null;
}

/** IVA o IIBB del libro. En el balance van siempre sin sucursal y se reparten según las ventas. */
export function esImpuestoIvaIibbBalance(gastoNombre: string): boolean {
  return claveImpuestoBalance(gastoNombre) !== null;
}

/**
 * Composición del mes para el detalle de la fila. No se suma al resultado:
 * el costo que entra a la grilla sigue siendo el de `ivaTotalSinSucursal` / IIBB.
 */
export interface ComposicionIvaBalanceMensual {
  /** Σ `debito` de `bal_iva` del mes con `origen = VENTA`. Puede ser negativo. */
  debito: number;
  /** Σ crédito de `bal_iva` del mes (libro). No entra al costo. */
  credito: number;
  /** `debito` redondeado al peso, también si es negativo. Es el costo de la grilla. */
  costoGrilla: number;
  /** Σ débito − Σ crédito del libro hasta el fin de este mes. No es el costo del mes. */
  saldoAcumulado: number;
}

export interface ComposicionIibbBalanceMensual {
  /** Σ débito del mes, redondeado como la fila de la grilla. Es lo que se reparte. */
  debito: number;
}

export interface ComposicionImpuestosBalanceMensual {
  iva: ComposicionIvaBalanceMensual;
  iibb: ComposicionIibbBalanceMensual;
}

export const LEYENDA_SALDO_ACUMULADO_NO_ES_COSTO_BALANCE =
  "El saldo acumulado no es el costo del mes.";

export const LEYENDA_CREDITO_IVA_LIBRO_NO_ES_COSTO =
  "El crédito del mes es un dato del libro y no forma parte del costo.";

export const LEYENDA_REPARTO_IMPUESTOS_BALANCE =
  "Costo de la empresa, repartido según las ventas del mes, no según la letra del comprobante de la sucursal.";

/** `true` si el gasto de catálogo (tipo variable) ya no se carga ni suma al Balance mensual. */
export function esGastoReemplazadoPorLibro(tipoGastoNombre: string, gastoNombre: string): boolean {
  return (
    normalizarNombreGasto(tipoGastoNombre).includes("VARIABLE") &&
    GASTOS_CATALOGO_REEMPLAZADOS.has(normalizarNombreGasto(gastoNombre))
  );
}

export const MENSAJE_GASTO_REEMPLAZADO_POR_LIBRO =
  "Este gasto ya no se carga a mano: el Balance mensual lo toma de su libro (Cx Merc. Vend., Cx Fin Cobros, Balance IVA o Balance IIBB).";
