/**
 * Constantes del módulo Factura (área Facturación).
 * Persistencia en `vtas_comprobantes`; fiscal vía WSAA + WSFEv1.
 */

import {
  CLIENTE_CTA_CORRIENTE_PLAZO_DEFAULT,
  type ClienteListaItem,
} from "@/lib/envios";
import { matchByMultiTerm } from "@/lib/busqueda";
import {
  addDaysToIsoYmdArgentina,
  diffCalendarDaysIsoYmdArgentina,
} from "@/lib/fechaArgentina";
import type { CobrosCuotaItem } from "@/lib/cobrosCuotas";
import {
  descuentoPctPorPrioridad,
  etiquetaFormaPagoCuotaDescPromo,
  type DescPromoCandidataFactura,
  type DescPromoFormaPagoRef,
} from "@/lib/descPromo";
import type { GrupoFacturaPtoVta } from "@/lib/ptoVtaFactura";

export const FACTURA_TIPOS = [
  "presupuesto",
  "factura_no_fiscal",
  "factura_fiscal",
  "nota_credito_no_fiscal",
  "nota_credito_fiscal",
] as const;

export type FacturaTipo = (typeof FACTURA_TIPOS)[number];

export const FACTURA_TIPO_LABELS: Record<FacturaTipo, string> = {
  presupuesto: "PRESUPUESTO",
  factura_no_fiscal: "FACTURA NO FISCAL",
  factura_fiscal: "FACTURA FISCAL",
  nota_credito_no_fiscal: "NOTA CRÉDITO NO FISCAL",
  nota_credito_fiscal: "NOTA CRÉDITO FISCAL",
};

/** Etiqueta de columna TIPO en Lista Comprobantes. Fiscal y no fiscal se muestran igual. */
export function etiquetaTipoListaComprobantes(tipo: FacturaTipo): string {
  if (tipo === "factura_fiscal" || tipo === "factura_no_fiscal") {
    return "FACTURA";
  }
  if (tipo === "nota_credito_fiscal" || tipo === "nota_credito_no_fiscal") {
    return "NOTA CRÉDITO";
  }
  return FACTURA_TIPO_LABELS[tipo];
}

/** Tipos de Lista Comprobantes (sin presupuesto). */
export const FACTURA_TIPOS_LISTA_COMPROBANTES = FACTURA_TIPOS.filter(
  (t): t is Exclude<FacturaTipo, "presupuesto"> => t !== "presupuesto"
);

/** Valor inicial del select en Crear si no hay `?clase=` ni borrador. */
export const FACTURA_TIPO_DEFAULT: FacturaTipo = "factura_no_fiscal";

/** Clase de comprobante en la UI de Crear (el persistido sigue siendo `FacturaTipo`). */
export const FACTURA_CLASES = ["presupuesto", "venta", "nota_credito"] as const;
export type FacturaClase = (typeof FACTURA_CLASES)[number];

export const FACTURA_CLASE_LABELS: Record<FacturaClase, string> = {
  presupuesto: "PRESUPUESTO",
  venta: "VENTA",
  nota_credito: "NOTA DE CRÉDITO",
};

export const FACTURA_CONDICIONES_FISCALES = ["fiscal", "no_fiscal"] as const;
export type FacturaCondicionFiscal = (typeof FACTURA_CONDICIONES_FISCALES)[number];

export const FACTURA_CONDICION_FISCAL_LABELS: Record<FacturaCondicionFiscal, string> = {
  fiscal: "FISCAL",
  no_fiscal: "NO FISCAL",
};

export function claseDesdeFacturaTipo(tipo: FacturaTipo): FacturaClase {
  if (tipo === "presupuesto") return "presupuesto";
  if (tipo === "nota_credito_fiscal" || tipo === "nota_credito_no_fiscal") {
    return "nota_credito";
  }
  return "venta";
}

export function condicionFiscalDesdeFacturaTipo(
  tipo: FacturaTipo
): FacturaCondicionFiscal | null {
  if (tipo === "presupuesto") return null;
  if (tipo === "factura_fiscal" || tipo === "nota_credito_fiscal") return "fiscal";
  return "no_fiscal";
}

export function parseFacturaClaseQuery(raw: string | undefined): FacturaClase | null {
  if (raw === "presupuesto" || raw === "venta" || raw === "nota_credito") {
    return raw;
  }
  return null;
}

export function facturaTipoDesdeClaseYFiscal(
  clase: FacturaClase,
  fiscal: FacturaCondicionFiscal
): FacturaTipo {
  if (clase === "presupuesto") return "presupuesto";
  if (clase === "venta") {
    return fiscal === "fiscal" ? "factura_fiscal" : "factura_no_fiscal";
  }
  return fiscal === "fiscal" ? "nota_credito_fiscal" : "nota_credito_no_fiscal";
}

export const MENSAJE_CLIENTE_TOPE_CTA_CORRIENTE =
  "El cliente superó el monto máximo de cuenta corriente. No se pueden emitir más facturas.";

export const MENSAJE_PERSONAL_SESION_REQUERIDO =
  "Elegí un usuario en el slidenav.";

export const MENSAJE_PERSONAL_SIN_SUCURSAL =
  "El usuario no tiene sucursal asignada.";

export const MENSAJE_PTO_VTA_SUCURSAL_USUARIO =
  "No hay punto de venta activo para la sucursal del usuario.";

/** Forma de pago sintética para imputar una NC como cobro de una venta. */
export const FACTURA_COBRO_NOTA_CREDITO_LABEL = "NOTA DE CRÉDITO";

function normalizarNombreCobro(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLocaleUpperCase("es-AR");
}

export type FacturaNcCobroAsignacion = {
  id: string;
  comprobanteId: string;
  comprobanteNro: string;
  createdAtIso: string;
  montoCents: number;
  personalNombre: string;
};

export type FacturaNcCobroVentaOption = {
  id: string;
  nroComprobante: string;
  fechaIso: string;
  saldoPendiente: number;
};

/** Cobros de una NC: imputaciones, ventas con saldo y excedente a devolver. */
export type FacturaNcCobroVista = {
  asignaciones: FacturaNcCobroAsignacion[];
  devoluciones: FacturaComprobanteCobroItem[];
  saldoDisponible: number;
  /** Crédito que no cubre ventas pendientes: se registra como cobro = devolución. */
  saldoADevolver: number;
  ventas: FacturaNcCobroVentaOption[];
};

/** Devolución en el modal de NC: no quedan ventas para imputar y hay crédito libre. */
export function ncPermiteDevolucion(vista: FacturaNcCobroVista): boolean {
  return vista.ventas.length === 0 && vista.saldoDisponible > 0;
}

export function esCobroNotaCreditoNombre(value: string): boolean {
  return (
    normalizarNombreCobro(value) ===
    normalizarNombreCobro(FACTURA_COBRO_NOTA_CREDITO_LABEL)
  );
}

/** True si hay tope configurado y el saldo CC ya lo supera (no se emite venta). */
export function clienteSuperaTopeCtaCorriente(
  saldo: number,
  tope: number | null | undefined
): boolean {
  if (tope == null) return false;
  return saldo > tope;
}

/** Entero 1–365 o null si el texto está vacío / inválido. */
export function parseDiasVencimiento(raw: string): number | null {
  const t = raw.trim();
  if (!t || !/^\d+$/.test(t)) return null;
  const n = Number.parseInt(t, 10);
  if (!Number.isInteger(n) || n < 1 || n > 365) return null;
  return n;
}

/**
 * Vencimiento de una venta a crédito: `clientes.cta_corriente_plazo`.
 * Sin plazo válido (CF u omisión) → default 1.
 */
export function diasVencimientoDesdePlazoCliente(
  plazo: number | null | undefined
): number {
  if (plazo == null || !Number.isInteger(plazo) || plazo < 1 || plazo > 365) {
    return CLIENTE_CTA_CORRIENTE_PLAZO_DEFAULT;
  }
  return plazo;
}

/** Suma de cobros del modal, en pesos (2 decimales). */
export function impCobradoDesdeCobros(
  cobros: readonly { montoCents: number }[]
): number {
  const cents = cobros.reduce((acc, c) => acc + c.montoCents, 0);
  return Math.round(cents) / 100;
}

/**
 * Si la venta queda con saldo, `dias_vencimiento` = plazo del cliente.
 * Pagado o no venta → null.
 */
export function diasVencimientoPorSaldoPendiente(args: {
  esVenta: boolean;
  impTotal: number;
  impCobrado: number;
  plazoCliente: number | null | undefined;
}): number | null {
  if (!args.esVenta) return null;
  if (saldoPendienteTrasCobro(args.impTotal, args.impCobrado) <= 0) return null;
  return diasVencimientoDesdePlazoCliente(args.plazoCliente);
}

/** `imp_total` − `imp_cobrado`, piso 0 (2 decimales). */
export function saldoPendienteTrasCobro(
  impTotal: number,
  impCobrado: number
): number {
  const restante = Math.round((impTotal - impCobrado) * 100) / 100;
  return restante > 0 ? restante : 0;
}

/** Saldo de una venta si ya venció el plazo (`hoy AR` > fecha + `dias_vencimiento`). */
export function montoSaldoVencidoVenta(args: {
  saldoPendiente: number;
  fechaIso: string;
  diasVencimiento: number | null;
  hoyIso: string;
}): number {
  if (args.saldoPendiente <= 0.009 || args.diasVencimiento == null) return 0;
  const venceIso = addDaysToIsoYmdArgentina(args.fechaIso, args.diasVencimiento);
  const dias = diffCalendarDaysIsoYmdArgentina(venceIso, args.hoyIso);
  return dias != null && dias > 0 ? args.saldoPendiente : 0;
}

/** Fila de Cuenta Corrientes · CLIENTES CON SALDO (orden saldo mayor → menor). */
export type ClienteConSaldoCuentaCorriente = {
  id: string;
  etiqueta: string;
  saldo: number;
  saldoVencido: number;
};

/** Venta con saldo para Pago Cuenta Corriente (FIFO). */
export type FacturaVentaPendientePago = {
  id: string;
  nroComprobante: string;
  fechaIso: string;
  saldoPendiente: number;
};

export type FacturaImputacionFifo = FacturaVentaPendientePago & {
  asignado: number;
};

function round2Pesos(n: number): number {
  return Math.round(n * 100) / 100;
}

/** Imputa `montoPesos` de más antiguo a más nuevo, sin pasarse del saldo de cada venta. */
export function imputarPagoFifoVentas(
  ventas: readonly FacturaVentaPendientePago[],
  montoPesos: number
): FacturaImputacionFifo[] {
  let resto = round2Pesos(Math.max(0, montoPesos));
  return ventas.map((venta) => {
    const saldo = round2Pesos(Math.max(0, venta.saldoPendiente));
    const asignado = round2Pesos(Math.min(saldo, resto));
    resto = round2Pesos(resto - asignado);
    return { ...venta, asignado };
  });
}

/**
 * Imputa el saldo completo de cada venta elegida.
 * `null` si un id no está entre las pendientes o está repetido.
 */
export function imputarPagoVentasSeleccionadas(
  ventas: readonly FacturaVentaPendientePago[],
  ventaIds: readonly string[]
): FacturaImputacionFifo[] | null {
  if (ventaIds.length === 0) return null;
  const porId = new Map(ventas.map((venta) => [venta.id, venta]));
  const elegidas = new Set<string>();
  for (const id of ventaIds) {
    if (elegidas.has(id) || !porId.has(id)) return null;
    elegidas.add(id);
  }
  return ventas.map((venta) => {
    const saldo = round2Pesos(Math.max(0, venta.saldoPendiente));
    return {
      ...venta,
      asignado: elegidas.has(venta.id) ? saldo : 0,
    };
  });
}

/** Centavos de saldo de las ventas elegidas. `null` si la selección no es válida. */
export function sumaCentsSaldosVentasSeleccionadas(
  ventas: readonly FacturaVentaPendientePago[],
  ventaIds: readonly string[]
): number | null {
  const filas = imputarPagoVentasSeleccionadas(ventas, ventaIds);
  if (!filas) return null;
  return filas.reduce((acc, fila) => acc + Math.round(fila.asignado * 100), 0);
}

export function leftoverClienteCobroPesos(
  montoCents: number,
  imputaciones: readonly { montoCents: number }[]
): number {
  const usado = imputaciones.reduce((acc, fila) => acc + fila.montoCents, 0);
  return Math.round(Math.max(0, montoCents - usado)) / 100;
}

export function totalSaldoVentasPendientes(
  ventas: readonly FacturaVentaPendientePago[]
): number {
  return round2Pesos(
    ventas.reduce((acc, v) => acc + Math.max(0, v.saldoPendiente), 0)
  );
}

/** Texto de visor: `PRESUPUESTO` o `VENTA - FISCAL`. */
export function etiquetaFacturaTipoVisor(tipo: FacturaTipo): string {
  const clase = claseDesdeFacturaTipo(tipo);
  const fiscal = condicionFiscalDesdeFacturaTipo(tipo);
  if (fiscal == null) return FACTURA_CLASE_LABELS[clase];
  return `${FACTURA_CLASE_LABELS[clase]} - ${FACTURA_CONDICION_FISCAL_LABELS[fiscal]}`;
}

export function esFacturaTipo(value: string): value is FacturaTipo {
  return (FACTURA_TIPOS as readonly string[]).includes(value);
}

/** Tipos que autorizan CAE vía WSFEv1. */
export function esFacturaTipoFiscal(
  tipo: FacturaTipo
): tipo is "factura_fiscal" | "nota_credito_fiscal" {
  return tipo === "factura_fiscal" || tipo === "nota_credito_fiscal";
}

/** Borrar en listado: presupuesto y no fiscales. Los fiscales (con o sin CAE) no se eliminan. */
export function puedeEliminarComprobante(tipo: FacturaTipo): boolean {
  return !esFacturaTipoFiscal(tipo);
}

/** Destino fiscal al convertir un comprobante no fiscal (venta o NC). */
export function tipoFiscalDesdeNoFiscal(
  tipo: FacturaTipo
): "factura_fiscal" | "nota_credito_fiscal" | null {
  if (tipo === "factura_no_fiscal") return "factura_fiscal";
  if (tipo === "nota_credito_no_fiscal") return "nota_credito_fiscal";
  return null;
}

export function puedeConvertirComprobanteEnFiscal(tipo: FacturaTipo): boolean {
  return tipoFiscalDesdeNoFiscal(tipo) != null;
}

export function esFacturaTipoNotaCredito(tipo: FacturaTipo): boolean {
  return tipo === "nota_credito_no_fiscal" || tipo === "nota_credito_fiscal";
}

/** Ventas (fiscal y no fiscal): el modal post-emisión muestra sección cobro. */
export function esFacturaTipoVenta(
  tipo: FacturaTipo
): tipo is "factura_fiscal" | "factura_no_fiscal" {
  return tipo === "factura_fiscal" || tipo === "factura_no_fiscal";
}

/** NC con la misma condición fiscal que la venta origen. */
export function tipoNotaCreditoDesdeVenta(
  tipo: FacturaTipo
): "nota_credito_fiscal" | "nota_credito_no_fiscal" | null {
  if (tipo === "factura_fiscal") return "nota_credito_fiscal";
  if (tipo === "factura_no_fiscal") return "nota_credito_no_fiscal";
  return null;
}

export type FacturaEfectoStock = "salida" | "ingreso" | "ninguno";

/** Regla de stock por tipo (se persiste en `efecto_stock`). */
export function efectoStockPorTipo(tipo: FacturaTipo): FacturaEfectoStock {
  switch (tipo) {
    case "factura_no_fiscal":
    case "factura_fiscal":
      return "salida";
    case "nota_credito_no_fiscal":
    case "nota_credito_fiscal":
      return "ingreso";
    case "presupuesto":
      return "ninguno";
  }
}

/** Nombre persistido / PDF cuando el cliente es Consumidor Final. */
export const FACTURA_CLIENTE_CONSUMIDOR_FINAL = "CONSUMIDOR FINAL";

export const FACTURA_BOTON_CLIENTE_CONSUMIDOR_FINAL = "CONSUMIDOR FINAL";

export const FACTURA_CLIENTE_SIN_DEFINIR = "CLIENTE SIN DEFINIR";

/** Visor cabecera: CF, nombre de cliente elegido, o sin definir. */
export function etiquetaClienteVisorFactura(
  raw: string,
  clienteId: string | null | undefined
): string {
  if (esClienteConsumidorFinalCargado(raw)) {
    return FACTURA_CLIENTE_CONSUMIDOR_FINAL;
  }
  if (clienteId) {
    const nombre = raw.trim().toLocaleUpperCase("es-AR");
    return nombre || FACTURA_CLIENTE_SIN_DEFINIR;
  }
  return FACTURA_CLIENTE_SIN_DEFINIR;
}

export function nombreClienteFactura(raw: string): string {
  const nombre = raw.trim().toLocaleUpperCase("es-AR");
  return nombre || FACTURA_CLIENTE_CONSUMIDOR_FINAL;
}

export function esClienteFacturaVacio(raw: string): boolean {
  return raw.trim() === "";
}

export function esClienteConsumidorFinalCargado(raw: string): boolean {
  return (
    raw.trim().toLocaleUpperCase("es-AR") === FACTURA_CLIENTE_CONSUMIDOR_FINAL
  );
}

/**
 * «CONSUMIDOR FINAL» explícito no exige ítem del catálogo.
 * Vacío no cuenta: hay que cargar CF o elegir un cliente.
 * Cualquier otro texto (p. ej. «MAT») sí: hay que elegir de la lista.
 */
export function clienteFacturaRequiereCatalogo(raw: string): boolean {
  if (esClienteFacturaVacio(raw) || esClienteConsumidorFinalCargado(raw)) {
    return false;
  }
  return true;
}

export const MENSAJE_CLIENTE_FACTURA_NO_SELECCIONADO =
  "Seleccioná un cliente de la lista.";

export const MENSAJE_CLIENTE_FACTURA_VACIO =
  "Seleccioná un cliente o CONSUMIDOR FINAL.";

/** Null si se puede emitir; mensaje si falta CF explícito o `clienteId`. */
export function mensajeClienteFacturaNoSeleccionado(
  raw: string,
  clienteId: string | null | undefined
): string | null {
  if (esClienteFacturaVacio(raw) && !clienteId) {
    return MENSAJE_CLIENTE_FACTURA_VACIO;
  }
  if (!clienteFacturaRequiereCatalogo(raw)) return null;
  if (clienteId) return null;
  return MENSAJE_CLIENTE_FACTURA_NO_SELECCIONADO;
}

/**
 * Código de tienda que representa un Px Sugerido en el remito.
 * El comentario y el PX. LISTA salen de la fila elegida, no de este ítem.
 */
export const COD_TIENDA_LINEA_PX_SUGERIDO = "1503";

/** Máximo de sugerencias en el typeahead de productos (Crear). */
export const FACTURA_BUSQUEDA_PRODUCTOS_TAKE = 10;

/** Mínimo de caracteres (trim) para disparar la búsqueda de productos. */
export const FACTURA_BUSQUEDA_PRODUCTOS_MIN_CHARS = 3;

/** Máximo de sugerencias en el typeahead de clientes (Crear). */
export const FACTURA_BUSQUEDA_CLIENTES_TAKE = 10;

/** Mínimo de caracteres (trim) para disparar la búsqueda de clientes. */
export const FACTURA_BUSQUEDA_CLIENTES_MIN_CHARS = 3;

/** Movimientos del submódulo Cuenta Corrientes. */
export const CUENTA_CORRIENTE_MOVIMIENTO_TIPOS = [
  "cobro",
  "venta",
  "nota_credito",
] as const;

export type CuentaCorrienteMovimientoTipo =
  (typeof CUENTA_CORRIENTE_MOVIMIENTO_TIPOS)[number];

export const CUENTA_CORRIENTE_MOVIMIENTO_LABELS: Record<
  CuentaCorrienteMovimientoTipo,
  string
> = {
  cobro: "COBRO",
  venta: "VENTA",
  nota_credito: "NOTA CRÉDITO",
};

export type CuentaCorrienteClienteMovimiento = {
  id: string;
  tipo: CuentaCorrienteMovimientoTipo;
  fechaIso: string;
  createdAtIso: string;
  comprobanteId: string;
  nroComprobante: string;
  /** Segunda línea: nro (venta/NC) o forma de pago (cobro). */
  detalle: string;
  monto: number;
  /** Saldo del documento (venta/NC) o saldo sin aplicar del cobro. */
  saldoComprobante: number;
  /** SALDO CC tras el evento (cálculo cronológico; el array llega más reciente primero). */
  saldoCc: number;
  /**
   * false = cobro `es_cuenta_corriente` (forma de pago, no dinero recibido)
   * o cobro `NOTA DE CRÉDITO` (la NC ya mueve el SALDO CC).
   */
  afectaSaldo: boolean;
  /**
   * true = baja el PENDIENTE de esa venta (`imp_cobrado`).
   * Los cobros `es_cuenta_corriente` no cuentan; la imputación de NC sí.
   */
  cuentaComoPago: boolean;
  /** Venta con saldo y plazo vencido (filtro SALDO VENCIDO). */
  ventaVencida?: boolean;
  /** FK `clientes_proyectos`; null en cobros de cliente sin comprobante. */
  proyectoId: string | null;
};

export type CuentaCorrienteProductoTipo = "venta" | "nota_credito";

export const CUENTA_CORRIENTE_PRODUCTO_TIPO_LABELS: Record<
  CuentaCorrienteProductoTipo,
  string
> = {
  venta: "VENTA",
  nota_credito: "NOTA DE CRÉDITO",
};

export type CuentaCorrienteProductoLinea = {
  id: string;
  comprobanteId: string;
  fechaIso: string;
  createdAtIso: string;
  tipo: CuentaCorrienteProductoTipo;
  descripcion: string;
  cantidad: number;
  marca: string;
  rubro: string;
  proyectoId: string | null;
};

/** Cuenta elegible en CLIENTES: el pintor (primero) o un asociado. */
export type CuentaCorrienteAlcancePintor = {
  id: string;
  etiqueta: string;
};

export type CuentaCorrienteClienteDatos = {
  cliente: ClienteListaItem;
  movimientos: CuentaCorrienteClienteMovimiento[];
  productos: CuentaCorrienteProductoLinea[];
  /**
   * Pintor primero y sus asociados. Null si el cliente no es pintor
   * o no tiene asociados.
   */
  alcancePintor: CuentaCorrienteAlcancePintor[] | null;
};

export type CuentaCorrienteTotalPorItem = {
  descripcion: string;
  cantidad: number;
};

/** Cantidad neta por descripción (venta +, NC −) sobre el lote ya filtrado. */
export function totalesPorItemCuentaCorriente(
  productos: readonly CuentaCorrienteProductoLinea[]
): CuentaCorrienteTotalPorItem[] {
  const map = new Map<string, CuentaCorrienteTotalPorItem>();
  for (const p of productos) {
    const descripcion = p.descripcion.trim();
    const key = descripcion.toLocaleUpperCase("es-AR");
    if (!key) continue;
    const signo = p.tipo === "nota_credito" ? -1 : 1;
    const prev = map.get(key);
    map.set(key, {
      descripcion: prev?.descripcion ?? descripcion,
      cantidad: (prev?.cantidad ?? 0) + signo * p.cantidad,
    });
  }
  return [...map.values()].sort((a, b) =>
    a.descripcion.localeCompare(b.descripcion, "es-AR")
  );
}

/** Tope de % de descuento en máscara (100,00 %). */
export const FACTURA_DESCUENTO_MAX_CENTS = 10_000;

export type FacturaComprobanteEstado = "borrador" | "autorizado" | "rechazado";

/** Opción del filtro CLIENTE en Lista Comprobantes (catálogo, no texto libre). */
export type FacturaComprobanteListItem = {
  id: string;
  tipo: FacturaTipo;
  letra: string | null;
  fechaIso: string;
  /** ISO-8601 de `created_at` (hora de emisión; `fecha` es solo calendario). */
  createdAtIso: string;
  nroComprobante: string;
  cliente: string;
  /** FK `clientes`. Null en consumidor final o filas sin catálogo. */
  clienteId: string | null;
  /** FK `clientes_proyectos`. Null si el comprobante no tiene proyecto. */
  proyectoId: string | null;
  impTotal: number;
  /**
   * Venta: `imp_total` − `imp_cobrado`. NC: `imp_total` − imputado a ventas − devoluciones
   * (cobros en la propia NC). `null` si no hay resto o el tipo no aplica.
   */
  saldoPendiente: number | null;
  /** Días vencido (`hoy AR` − (`fecha` + `dias_vencimiento`)); `null` si no está vencido. */
  diasVencido: number | null;
  /** Códigos de `sucursales` asociadas al pto. vta. del comprobante (`pto_vta_sucursales`). */
  sucursalCodigos: string[];
  /** Nombres de sucursal del pto. vta. (MAYÚSCULAS). */
  sucursalNombres: string[];
  /** Nombre de `personal` que emitió; vacío si `personal_id` es null. */
  usuarioNombre: string;
  cae: string | null;
  caeVtoIso: string | null;
  resultado: string | null;
  estado: FacturaComprobanteEstado;
  ambiente: string;
  puedeNc: boolean;
  /** `personal.id_personal` de quien generó; null en filas viejas. */
  personalId: number | null;
};

/**
 * Pie de Lista Comprobantes, sobre las filas del filtro (sin tope).
 * TOTAL VENDIDO = `impTotal` de ventas − NC, cobradas o no. Sin rechazados.
 * PENDIENTE DE COBRO = suma de `saldoPendiente` de esas ventas.
 */
export function resumenIndicadoresListaComprobantes(
  items: readonly FacturaComprobanteListItem[]
): {
  cantComprobantes: number;
  totalVendido: number;
  pendienteDeCobro: number;
} {
  let ventas = 0;
  let notasCredito = 0;
  let pendienteDeCobro = 0;
  for (const item of items) {
    if (item.estado === "rechazado") continue;
    if (esFacturaTipoVenta(item.tipo)) {
      ventas += item.impTotal;
    } else if (esFacturaTipoNotaCredito(item.tipo)) {
      notasCredito += item.impTotal;
    }
    if (item.saldoPendiente != null && esFacturaTipoVenta(item.tipo)) {
      pendienteDeCobro += item.saldoPendiente;
    }
  }
  const round2 = (n: number) => Math.round(n * 100) / 100;
  return {
    cantComprobantes: items.length,
    totalVendido: round2(ventas - notasCredito),
    pendienteDeCobro: round2(pendienteDeCobro),
  };
}

/**
 * Pie de Cuenta Corrientes: recuento y montos según los movimientos visibles.
 * El ledger llega más reciente primero; PENDIENTE DE COBRO = `saldoCc` de esa fila.
 */
export function resumenIndicadoresCuentaCorriente(
  movimientos: readonly CuentaCorrienteClienteMovimiento[]
): {
  cantComprobantes: number;
  totalVendido: number;
  pendienteDeCobro: number;
} {
  const round2 = (n: number) => Math.round(n * 100) / 100;
  const idsComprobantes = new Set<string>();
  let ventas = 0;
  let notasCredito = 0;
  for (const mov of movimientos) {
    if (mov.tipo === "venta") {
      idsComprobantes.add(mov.comprobanteId);
      ventas += mov.monto;
    } else if (mov.tipo === "nota_credito") {
      idsComprobantes.add(mov.comprobanteId);
      notasCredito += mov.monto;
    }
  }
  const masReciente = movimientos[0];
  return {
    cantComprobantes: idsComprobantes.size,
    totalVendido: round2(ventas - notasCredito),
    pendienteDeCobro: round2(masReciente?.saldoCc ?? 0),
  };
}

export type FiltroPeriodoCuentaCorriente = "todos" | "rango";
export type FiltroTipoCuentaCorriente = "todos" | CuentaCorrienteMovimientoTipo;
/** Máscara SALDO: CON SALDO = venta con resto; SIN SALDO = venta pagada. */
export type FiltroSaldoCuentaCorriente = "todos" | "con_saldo" | "sin_saldo";
/** Máscara SALDO VENCIDO: SI = solo ventas / clientes con saldo vencido. */
export type FiltroSaldoVencidoCuentaCorriente = "todos" | "si";

/** Estado de cobro de cada venta del ledger (`saldoComprobante` de la venta). */
export function mapaEstadoPagoVentasCc(
  movimientos: readonly CuentaCorrienteClienteMovimiento[]
): Map<string, "pendiente" | "pagado"> {
  const out = new Map<string, "pendiente" | "pagado">();
  for (const mov of movimientos) {
    if (mov.tipo !== "venta") continue;
    out.set(mov.comprobanteId, mov.saldoComprobante > 0.009 ? "pendiente" : "pagado");
  }
  return out;
}

/** Filtro por producto (MARCA / RUBRO / DESCRIPCIÓN) de Cuenta Corrientes. */
export type FiltroProductoCuentaCorriente = {
  marca: string;
  rubro: string;
  q: string;
};

export function filtroProductoCuentaCorrienteActivo(
  filtro: FiltroProductoCuentaCorriente
): boolean {
  return Boolean(filtro.marca || filtro.rubro || filtro.q.trim());
}

/** DESCRIPCIÓN busca multi-término sobre descripción + marca (`Colorin Emocion`). */
export function lineaProductoCoincideFiltroCc(
  linea: CuentaCorrienteProductoLinea,
  filtro: FiltroProductoCuentaCorriente
): boolean {
  if (filtro.marca && linea.marca.trim() !== filtro.marca) return false;
  if (filtro.rubro && linea.rubro.trim() !== filtro.rubro) return false;
  if (!filtro.q.trim()) return true;
  return matchByMultiTerm([linea.descripcion, linea.marca], filtro.q);
}

/**
 * Ids de comprobantes (venta / NC) con al menos un ítem que cumple el filtro.
 * `null` = filtro inactivo (no restringe).
 */
export function comprobantesConProductoCuentaCorriente(
  productos: readonly CuentaCorrienteProductoLinea[],
  filtro: FiltroProductoCuentaCorriente
): Set<string> | null {
  if (!filtroProductoCuentaCorrienteActivo(filtro)) return null;
  const out = new Set<string>();
  for (const linea of productos) {
    if (lineaProductoCoincideFiltroCc(linea, filtro)) out.add(linea.comprobanteId);
  }
  return out;
}

/** Filtros de Cuenta Corrientes sobre el ledger ya cargado (fecha / tipo / saldo / producto). */
export function filtrarMovimientosCuentaCorriente(
  movimientos: readonly CuentaCorrienteClienteMovimiento[],
  filtros: {
    periodo: FiltroPeriodoCuentaCorriente;
    rangoDesde: string;
    rangoHasta: string;
    tipo: FiltroTipoCuentaCorriente;
    saldo: FiltroSaldoCuentaCorriente;
    saldoVencido: FiltroSaldoVencidoCuentaCorriente;
    proyectoId: string | null;
    /** Solo ventas / NC con estos ids (ver `comprobantesConProductoCuentaCorriente`). */
    comprobantesConProducto?: ReadonlySet<string> | null;
  }
): CuentaCorrienteClienteMovimiento[] {
  const estadoPorVenta = mapaEstadoPagoVentasCc(movimientos);
  return movimientos.filter((mov) => {
    if (filtros.proyectoId && mov.proyectoId !== filtros.proyectoId) {
      return false;
    }
    if (filtros.comprobantesConProducto) {
      if (mov.tipo !== "venta" && mov.tipo !== "nota_credito") return false;
      if (!filtros.comprobantesConProducto.has(mov.comprobanteId)) return false;
    }
    if (filtros.periodo === "rango") {
      if (!filtros.rangoDesde || !filtros.rangoHasta) return false;
      if (mov.fechaIso < filtros.rangoDesde || mov.fechaIso > filtros.rangoHasta) {
        return false;
      }
    }
    if (filtros.tipo !== "todos" && mov.tipo !== filtros.tipo) return false;
    if (filtros.saldoVencido === "si") {
      if (mov.tipo !== "venta" || !mov.ventaVencida) return false;
    }
    if (filtros.saldo !== "todos") {
      if (mov.tipo === "nota_credito") return false;
      if (mov.tipo === "cobro" && !mov.comprobanteId) {
        const conSaldo = mov.saldoComprobante > 0.009;
        if (filtros.saldo === "con_saldo" && !conSaldo) return false;
        if (filtros.saldo === "sin_saldo" && conSaldo) return false;
        return true;
      }
      const estado = estadoPorVenta.get(mov.comprobanteId);
      if (estado == null) return false;
      if (filtros.saldo === "con_saldo" && estado !== "pendiente") {
        return false;
      }
      if (filtros.saldo === "sin_saldo" && estado !== "pagado") {
        return false;
      }
    }
    return true;
  });
}

export type FacturaComprobanteCobroItem = {
  id: string;
  /** ISO del `created_at` del cobro (hora de registro). */
  createdAtIso: string;
  pagoNombre: string;
  entidadNombre: string;
  cuotaEtiqueta: string | null;
  metodoNombre?: string | null;
  montoCents: number;
  esCuentaCorriente: boolean;
  plazoDias: number | null;
  /** Nombre MAYÚSCULAS del `personal` de la cabecera; vacío si no hay FK. */
  personalNombre: string;
  /** Si el cobro es NOTA DE CRÉDITO, id de esa NC (`entidad_nombre` = nro). */
  notaCreditoId: string | null;
};

/** Detalle de un cobro (Cuenta Corrientes · Cobro). */
export type FacturaCobroDetalle = {
  cobro: FacturaComprobanteCobroItem;
  comprobantes: { id: string; nroComprobante: string }[];
  saldoDisponible: number;
  ventasPendientes: FacturaVentaPendientePago[];
  /** true = cobro de cliente (`clientes_cobros`); se puede imputar el resto. */
  esClienteCobro: boolean;
};

/** Líneas de FORMA PAGO en el modal de cobros (2.ª fila = cuota / plazo). */
export function lineasFormaPagoCobro(item: FacturaComprobanteCobroItem): {
  linea1: string;
  linea2: string;
} {
  const entidad = item.entidadNombre.trim();
  const linea1 = entidad ? `${item.pagoNombre} - ${entidad}` : item.pagoNombre;
  const extras: string[] = [];
  const cuota = item.cuotaEtiqueta?.trim() ?? "";
  if (cuota) extras.push(cuota);
  const metodo = item.metodoNombre?.trim() ?? "";
  if (metodo) extras.push(metodo);
  if (item.esCuentaCorriente && item.plazoDias != null) {
    extras.push(`${item.plazoDias} DÍAS`);
  }
  return { linea1, linea2: extras.join(" · ") };
}

/** Opción del filtro SUCURSAL en Lista Comprobantes / Presupuestos. */
export type FacturaSucursalFiltroOption = {
  codigo: string;
  nombre: string;
};

/** Opción del filtro USUARIO en Lista Comprobantes / Presupuestos. */
export type FacturaUsuarioFiltroOption = {
  idPersonal: number;
  nombrePersonal: string;
};

export type FacturaPtoVtaOpcion = {
  id: string;
  ptoVenta: string;
  titular: string;
  cuit: string | null;
  iiBb: string | null;
  domicilioComercial: string | null;
  /** `YYYY-MM-DD` o null. */
  inicioActividades: string | null;
  condicionIva: number | null;
  condicionIvaDescripcion: string | null;
  /** Códigos de `sucursales` vía `pto_vta_sucursales`. */
  sucursalCodigos: string[];
  /** Datos de cada sucursal del punto de venta para el pie del PDF. */
  sucursalesWhatsapp: {
    codigo: string;
    whatsapp: string | null;
    direccion: string | null;
    maps: string | null;
    /** Texto de lun a vie, sábado y domingo. */
    horario: string | null;
  }[];
  /** Sucursal × grupo en que está configurado (`sucursal_ptos_vtas_factura`). */
  gruposFactura: { sucursalCodigo: string; grupo: GrupoFacturaPtoVta }[];
};

/**
 * Pto. vta. de la sucursal del usuario; si no hay, el primero activo.
 * Con `grupo` (comprobante fiscal): solo el configurado para sucursal × grupo; `""` si no hay.
 */
export function ptoVtaIdParaSucursal(
  ptoVtas: readonly FacturaPtoVtaOpcion[],
  sucursalCodigo: string | null | undefined,
  grupo?: GrupoFacturaPtoVta | null
): string {
  if (grupo) {
    if (!sucursalCodigo) return "";
    const configurado = ptoVtas.find((p) =>
      p.gruposFactura.some((g) => g.sucursalCodigo === sucursalCodigo && g.grupo === grupo)
    );
    return configurado?.id ?? "";
  }
  if (sucursalCodigo) {
    const propio = ptoVtas.find((p) => p.sucursalCodigos.includes(sucursalCodigo));
    if (propio) return propio.id;
  }
  return ptoVtas[0]?.id ?? "";
}

export type FacturaEmitirResultado = {
  id: string;
  nroComprobante: string;
  cae: string | null;
  caeVtoIso: string | null;
  resultado: string | null;
  estado: FacturaComprobanteEstado;
  tipo: FacturaTipo;
  letra: string | null;
};

/** Línea local del remito en Crear. */
export type FacturaLineaLocal = {
  /** Clave estable en la grilla (permite el mismo cod en varias filas). */
  key: string;
  codTienda: string;
  descripcion: string;
  cantidad: number;
  pxLista: number;
  /** `prod_lista.precio_editable`: la celda PX. LISTA del remito es un importe. */
  precioEditable: boolean;
  /**
   * Descuento especial de la línea.
   * `null` = hereda el % global del pie; número = override (p. ej. 20 con global 25).
   */
  descuentoPctEspecial: number | null;
  /** Comentario de línea (MAYÚSCULAS); vacío = sin comentario. */
  comentario: string;
  /** COD. COLOR de ítems tintométricos; la grilla muestra `descripcionConCodColor`. */
  codColor: string | null;
  /** Marca del COD. COLOR (puede diferir de la marca del producto). */
  codColorIdMarca: string | null;
  /** FK `prod_lista.id_marca` para alcance MARCA / MARCA_RUBRO de `desc_promo`. */
  idMarca: string | null;
  /** FK `prod_lista.id_rubro`; null si el ítem no tiene rubro (p. ej. duplicado sin match). */
  idRubro: string | null;
  /** FK `prod_lista.id_sub_rubro`; null = sin sub-rubro. */
  idSubRubro: string | null;
};

/**
 * Descuento de comprobante (Crear, estado local).
 * - `porcentaje`: aplica el % a todos los PX. LISTA (salvo override de línea).
 * - `total_fac`: mantiene un TOTAL C/ DESC. objetivo y recalcula el % si cambian líneas/cantidades.
 * - `promo_forma_pago`: el cajero eligió una forma de pago o una regla; cada línea
 *   toma la de menor `prioridad` (1 = máxima) cuyo alcance matchea (sin match = 0 %).
 */
export type FacturaDescuentoEstado = {
  fuente: "porcentaje" | "total_fac" | "promo_forma_pago";
  /** 0–100; en `promo_forma_pago` no se usa como % global (va por línea). */
  porcentaje: number;
  /** Objetivo de TOTAL C/ DESC. cuando `fuente === "total_fac"`. */
  totalFacObjetivo: number | null;
  /** Vista del modal al aplicar (`forma_pago`; `descuento`/`alcance` quedan por estados viejos). */
  promoAgrupacion?: "descuento" | "forma_pago" | "alcance";
  /** Snapshot de reglas aplicables. */
  promoCandidatas?: DescPromoCandidataFactura[];
  /** Columna de forma de pago elegida en la vista POR FORMA PAGO (cálculo); el cobro usa `promoVinculos`. */
  promoPagoIdSeleccionado?: string | null;
  /** Cuota de esa columna (`null` = forma sin CANT. CUOTAS). */
  promoCuotaIdSeleccionado?: string | null;
  /**
   * Pares forma × cuota que admite el cobro: unión de las reglas candidatas
   * (si eligió TERMINAL · 3 CUOTAS y esas reglas también cubren EFECTIVO, salen ambos).
   */
  promoVinculos?: DescPromoFormaPagoRef[];
  /** Formas (ids) derivadas de `promoVinculos` (filtro de cuadrados FORMA DE PAGO). */
  promoPagoIds?: string[];
  /** Nombres MAYÚSCULAS de esas formas (validación al emitir). */
  promoPagoNombres?: string[];
};

/** PDF de presupuesto. `clasico` es el de siempre. `opciones` repite ítem + formas de pago. */
export const PRESUPUESTO_OPCIONES_MAX_ITEMS = 5;
export const MENSAJE_PRESUPUESTO_OPCIONES_MAX_ITEMS =
  'El presupuesto de "OPCIONES" no puedo tener más de 5 item';
export const FORMATOS_PRESUPUESTO = ["clasico", "opciones"] as const;
export type FormatoPresupuesto = (typeof FORMATOS_PRESUPUESTO)[number];
export const FORMATO_PRESUPUESTO_DEFAULT: FormatoPresupuesto = "clasico";
export const FORMATO_PRESUPUESTO_LABELS: Record<FormatoPresupuesto, string> = {
  clasico: "CLÁSICO",
  opciones: "OPCIONES",
};

export function formatoPresupuestoDesdeValor(raw: string | null | undefined): FormatoPresupuesto {
  return raw === "opciones" ? "opciones" : "clasico";
}

/** Borrador para Duplicar → Crear (sin nro/CAE; la fecha de Crear es hoy AR). */
export type FacturaComprobanteDuplicarBorrador = {
  tipo: FacturaTipo;
  fechaIso: string;
  comentarios: string;
  cliente: string;
  clienteId: string | null;
  proyectoId: string | null;
  clienteCatalogo: ClienteListaItem | null;
  cbteAsocId: string | null;
  /** Etiqueta del original si se abre como NC (`?nc=`). */
  cbteAsocLabel: string | null;
  lineas: FacturaLineaLocal[];
  descuento: FacturaDescuentoEstado | null;
  /** Solo se usa si `tipo` es presupuesto. */
  formatoPresupuesto: FormatoPresupuesto;
};

export function clampDescuentoPct(pct: number): number {
  if (!Number.isFinite(pct)) return 0;
  return Math.max(0, Math.min(100, pct));
}

export function totalLineaLista(
  linea: Pick<FacturaLineaLocal, "cantidad" | "pxLista">
): number {
  return linea.cantidad * linea.pxLista;
}

export function totalLineaFactura(
  linea: Pick<FacturaLineaLocal, "cantidad" | "pxLista">
): number {
  return totalLineaLista(linea);
}

export function pxConDescuento(pxLista: number, descuentoPct: number): number {
  const pct = clampDescuentoPct(descuentoPct);
  return Math.round(pxLista * (1 - pct / 100));
}

/**
 * Importe de la línea en pesos enteros, redondeado hacia abajo (las ventas no llevan centavos).
 * El redondeo a centavos previo evita errores de coma flotante (2,3 × 100 = 229,999…).
 */
export function totalLineaConDescuento(
  linea: Pick<FacturaLineaLocal, "cantidad" | "pxLista">,
  descuentoPct: number
): number {
  const bruto = linea.cantidad * pxConDescuento(linea.pxLista, descuentoPct);
  return Math.floor(Math.round(bruto * 100) / 100);
}

export function totalListaFactura(lineas: readonly FacturaLineaLocal[]): number {
  return lineas.reduce((sum, l) => sum + totalLineaLista(l), 0);
}

/**
 * % global del pie (sin overrides de línea).
 * Con `total_fac`, se recalcula desde el objetivo y el total de lista actual.
 */
export function porcentajeDescuentoGlobal(
  lineas: readonly FacturaLineaLocal[],
  descuento: FacturaDescuentoEstado | null
): number {
  if (descuento == null) return 0;
  if (descuento.fuente === "promo_forma_pago") return 0;
  if (descuento.fuente === "porcentaje") {
    return clampDescuentoPct(descuento.porcentaje);
  }
  const totalLista = totalListaFactura(lineas);
  const objetivo = descuento.totalFacObjetivo;
  if (totalLista <= 0 || objetivo == null) return 0;
  if (objetivo >= totalLista) return 0;
  if (objetivo <= 0) return 100;
  return clampDescuentoPct(((totalLista - objetivo) / totalLista) * 100);
}

/** Alias histórico de `porcentajeDescuentoGlobal`. */
export function porcentajeDescuentoEfectivo(
  lineas: readonly FacturaLineaLocal[],
  descuento: FacturaDescuentoEstado | null
): number {
  return porcentajeDescuentoGlobal(lineas, descuento);
}

/** % a aplicar a una línea: especial o global. */
export function porcentajeDescuentoLinea(
  linea: Pick<FacturaLineaLocal, "descuentoPctEspecial">,
  pctGlobal: number
): number {
  if (linea.descuentoPctEspecial != null) {
    return clampDescuentoPct(linea.descuentoPctEspecial);
  }
  return clampDescuentoPct(pctGlobal);
}

export function hayDescuentoFactura(
  lineas: readonly FacturaLineaLocal[],
  descuento: FacturaDescuentoEstado | null
): boolean {
  const pctGlobal = porcentajeDescuentoGlobal(lineas, descuento);
  if (pctGlobal > 0) return true;
  return lineas.some(
    (l) => l.descuentoPctEspecial != null && l.descuentoPctEspecial > 0
  );
}

export type FacturaResumenTotales = {
  totalItem: number;
  totalLista: number;
  descPctPromedio: number;
  descPesos: number;
  totalConDesc: number;
  hayDescuento: boolean;
};

export function resumenTotalesFactura(
  lineas: readonly FacturaLineaLocal[],
  descuento: FacturaDescuentoEstado | null
): FacturaResumenTotales {
  const totalItem = lineas.length;
  const totalLista = totalListaFactura(lineas);
  const pctGlobal = porcentajeDescuentoGlobal(lineas, descuento);

  let totalConDesc = 0;
  let sumaPctPonderado = 0;
  for (const l of lineas) {
    const pct = porcentajeDescuentoLinea(l, pctGlobal);
    const lista = totalLineaLista(l);
    totalConDesc += totalLineaConDescuento(l, pct);
    sumaPctPonderado += pct * lista;
  }

  const descPctPromedio =
    totalLista > 0 ? clampDescuentoPct(sumaPctPonderado / totalLista) : 0;
  const hayDescuento = totalConDesc < totalLista - 0.5 || descPctPromedio > 0;

  return {
    totalItem,
    totalLista,
    descPctPromedio,
    descPesos: Math.max(0, totalLista - totalConDesc),
    totalConDesc,
    hayDescuento,
  };
}

/** Deriva el % a partir de un TOTAL FAC. objetivo. */
export function descuentoPctDesdeTotalFac(
  totalLista: number,
  totalFac: number
): number {
  if (totalLista <= 0) return 0;
  if (totalFac >= totalLista) return 0;
  if (totalFac <= 0) return 100;
  return clampDescuentoPct(((totalLista - totalFac) / totalLista) * 100);
}

/** TOTAL FAC. resultante al aplicar un %. */
export function totalFacDesdeDescuentoPct(
  totalLista: number,
  descuentoPct: number
): number {
  const pct = clampDescuentoPct(descuentoPct);
  return Math.round(totalLista * (1 - pct / 100));
}

export function descuentoPctDesdeReglasPromo(
  candidatas: readonly DescPromoCandidataFactura[],
  item: Pick<FacturaLineaLocal, "codTienda" | "idMarca" | "idRubro">
): number {
  return clampDescuentoPct(
    descuentoPctPorPrioridad(candidatas, {
      codTienda: item.codTienda,
      idMarca: item.idMarca,
      idRubro: item.idRubro,
    })
  );
}

/** % que aplicaría el descuento actual a un ítem del buscador (aún no está en el remito). */
export function porcentajeDescuentoParaProductoBusqueda(
  item: Pick<FacturaLineaLocal, "codTienda" | "idMarca" | "idRubro">,
  descuento: FacturaDescuentoEstado | null,
  lineas: readonly FacturaLineaLocal[]
): number {
  if (descuento == null) return 0;
  if (descuento.fuente === "promo_forma_pago") {
    return descuentoPctDesdeReglasPromo(descuento.promoCandidatas ?? [], item);
  }
  return porcentajeDescuentoGlobal(lineas, descuento);
}

export function aplicarPromoFormaPagoALineas(
  lineas: readonly FacturaLineaLocal[],
  candidatas: readonly DescPromoCandidataFactura[]
): FacturaLineaLocal[] {
  return lineas.map((l) => ({
    ...l,
    descuentoPctEspecial: descuentoPctDesdeReglasPromo(candidatas, {
      codTienda: l.codTienda,
      idMarca: l.idMarca,
      idRubro: l.idRubro,
    }),
  }));
}

/** Payload de emitir: la promo se persiste como % por línea + `fuente` porcentaje. */
export function descuentoEstadoParaEmitir(
  lineas: readonly FacturaLineaLocal[],
  descuento: FacturaDescuentoEstado | null
): FacturaDescuentoEstado | null {
  if (descuento == null) return null;
  if (descuento.fuente !== "promo_forma_pago") {
    return {
      fuente: descuento.fuente,
      porcentaje: descuento.porcentaje,
      totalFacObjetivo: descuento.totalFacObjetivo,
    };
  }
  const resumen = resumenTotalesFactura(lineas, descuento);
  if (!resumen.hayDescuento) return null;
  return {
    fuente: "porcentaje",
    porcentaje: resumen.descPctPromedio,
    totalFacObjetivo: null,
    promoPagoIds: descuento.promoPagoIds,
    promoPagoNombres: descuento.promoPagoNombres,
    promoVinculos: descuento.promoVinculos?.map((v) => ({
      pagoId: v.pagoId,
      nombre: v.nombre,
      cuotaId: v.cuotaId ?? null,
      cuotaEtiqueta: v.cuotaEtiqueta ?? null,
    })),
  };
}

export function nombresPagoPromoFormaPago(
  descuento: FacturaDescuentoEstado | null
): string[] {
  return (descuento?.promoPagoNombres ?? [])
    .map((n) => n.trim().toLocaleUpperCase("es-AR"))
    .filter(Boolean);
}

/** Formas (× cuota) que el cobro debe respetar por el desc. promo aplicado. */
export function textoFormasPagoRestringidasDescPromo(
  descuento: FacturaDescuentoEstado | null
): string {
  const vinculos = descuento?.promoVinculos ?? [];
  if (vinculos.length > 0) {
    return vinculos.map(etiquetaFormaPagoCuotaDescPromo).join(" · ");
  }
  return nombresPagoPromoFormaPago(descuento).join(" · ");
}

/** Catálogo de cobro: sin NC; si hay desc. promo, las formas de las reglas candidatas. */
export function filtrarPagosCatalogoPorDescPromo<
  T extends { id: string; nombre: string },
>(pagos: readonly T[], descuento: FacturaDescuentoEstado | null): T[] {
  const sinNc = pagos.filter((p) => !esCobroNotaCreditoNombre(p.nombre));
  const ids = new Set(descuento?.promoPagoIds ?? []);
  const nombres = new Set(nombresPagoPromoFormaPago(descuento));
  if (ids.size === 0 && nombres.size === 0) return sinNc;
  return sinNc.filter(
    (p) =>
      (ids.size > 0 && ids.has(p.id)) ||
      nombres.has(p.nombre.trim().toLocaleUpperCase("es-AR"))
  );
}

function claveCobroPromo(
  pagoNombre: string,
  cuotaEtiqueta: string | null | undefined
): string {
  const pago = pagoNombre.trim().toLocaleUpperCase("es-AR");
  const cuota = (cuotaEtiqueta ?? "").trim().toLocaleUpperCase("es-AR");
  return cuota ? `${pago}·${cuota}` : pago;
}

export function cobrosViolanPromoFormaPago(
  cobros: readonly { pagoNombre: string; cuotaEtiqueta?: string | null }[],
  descuento: FacturaDescuentoEstado | null
): string | null {
  const vinculos = descuento?.promoVinculos ?? [];
  if (vinculos.length > 0) {
    const set = new Set(
      vinculos.map((v) => claveCobroPromo(v.nombre, v.cuotaEtiqueta))
    );
    const hayInvalido = cobros.some(
      (c) => !set.has(claveCobroPromo(c.pagoNombre, c.cuotaEtiqueta))
    );
    if (!hayInvalido) return null;
    const etiquetas = vinculos.map(etiquetaFormaPagoCuotaDescPromo);
    return `Con este descuento solo se admite: ${etiquetas.join(" / ")}.`;
  }
  const permitidos = nombresPagoPromoFormaPago(descuento);
  if (permitidos.length === 0) return null;
  const set = new Set(permitidos);
  const hayInvalido = cobros.some(
    (c) => !set.has(c.pagoNombre.trim().toLocaleUpperCase("es-AR"))
  );
  if (!hayInvalido) return null;
  return `Con este descuento solo se admite: ${permitidos.join(" / ")}.`;
}

/** Cuotas del par forma+entidad restringidas a las CANT. CUOTAS de la promo. */
export function filtrarCuotasCatalogoPorDescPromo(
  cuotasPar: readonly CobrosCuotaItem[],
  pagoId: string,
  descuento: FacturaDescuentoEstado | null
): CobrosCuotaItem[] {
  const vinculos = descuento?.promoVinculos ?? [];
  if (vinculos.length === 0) return [...cuotasPar];
  const dePago = vinculos.filter((v) => v.pagoId === pagoId);
  if (dePago.length === 0) return [];
  const ids = new Set(
    dePago
      .map((v) => v.cuotaId)
      .filter((id): id is string => typeof id === "string" && id.length > 0)
  );
  if (ids.size === 0) return [...cuotasPar];
  return cuotasPar.filter((c) => ids.has(c.id));
}

/**
 * Al agregar una línea:
 * - `porcentaje`: hereda el % global (`descuentoPctEspecial = null`).
 * - `promo_forma_pago`: % de la regla de mayor prioridad (número menor) que matchea el ítem.
 * - `total_fac`: congela el DESC. % PROMEDIO actual como global `porcentaje`
 *   (deja de perseguir el objetivo al crecer el remito); la línea nueva hereda ese %.
 */
export function prepararDescuentoAlAgregarLinea(
  lineas: readonly FacturaLineaLocal[],
  descuento: FacturaDescuentoEstado | null,
  lineaNueva?: Pick<FacturaLineaLocal, "codTienda" | "idMarca" | "idRubro">
): {
  descuentoPctEspecial: number | null;
  descuentoSiguiente: FacturaDescuentoEstado | null;
} {
  if (descuento == null) {
    return { descuentoPctEspecial: null, descuentoSiguiente: null };
  }
  if (descuento.fuente === "promo_forma_pago") {
    return {
      descuentoPctEspecial: descuentoPctDesdeReglasPromo(
        descuento.promoCandidatas ?? [],
        {
          codTienda: lineaNueva?.codTienda ?? "",
          idMarca: lineaNueva?.idMarca ?? null,
          idRubro: lineaNueva?.idRubro ?? null,
        }
      ),
      descuentoSiguiente: descuento,
    };
  }
  if (descuento.fuente === "porcentaje") {
    return {
      descuentoPctEspecial: null,
      descuentoSiguiente: descuento,
    };
  }

  const resumen = resumenTotalesFactura(lineas, descuento);
  const pct =
    resumen.descPctPromedio > 0
      ? resumen.descPctPromedio
      : porcentajeDescuentoGlobal(lineas, descuento);

  if (pct <= 0) {
    return {
      descuentoPctEspecial: null,
      descuentoSiguiente: descuento,
    };
  }

  return {
    descuentoPctEspecial: null,
    descuentoSiguiente: {
      fuente: "porcentaje",
      porcentaje: clampDescuentoPct(pct),
      totalFacObjetivo: null,
    },
  };
}
