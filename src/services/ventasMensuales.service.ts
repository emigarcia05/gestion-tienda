/**
 * Suma de comprobantes de venta (`vtas_comprobantes`) por sucursal y mes.
 * Fiscal y no fiscal suman `imp_total × cotizacion`; las NC restan. Solo comprobantes con
 * `fecha >= VENTAS_MENSUALES_DESDE_ISO` (sin backfill). La usan el Balance mensual y el tablero.
 */

import { esFacturaTipo, esFacturaTipoNotaCredito } from "@/lib/factura";
import { esSucursalCorporativo } from "@/lib/sucursalCorporativo";
import { prismaDateOnlyFromIsoYmd } from "@/lib/fechaArgentina";
import { prisma } from "@/lib/prisma";

/** Primer día que se suma (los comprobantes anteriores no cuentan). */
export const VENTAS_MENSUALES_DESDE_ISO = "2026-10-26";

/** Factura y NC, fiscal y no fiscal. Misma canasta que el balance. */
export const TIPOS_VENTA = [
  "factura_fiscal",
  "factura_no_fiscal",
  "nota_credito_fiscal",
  "nota_credito_no_fiscal",
] as const;

export interface SucursalGeneraBalanceOption {
  id: string;
  nombre: string;
}

function redondear2(n: number): number {
  return Math.round(n * 100) / 100;
}

function clavePeriodo(mes: number, anio: number): string {
  return `${anio}-${mes}`;
}

function primerDiaMes(mes: number, anio: number): Date {
  return new Date(Date.UTC(anio, mes - 1, 1));
}

function fechaDesdeVentas(): Date {
  const d = prismaDateOnlyFromIsoYmd(VENTAS_MENSUALES_DESDE_ISO);
  if (!d) throw new Error("VENTAS_MENSUALES_DESDE_ISO inválida.");
  return d;
}

/** Sucursales reales: columnas de Balance mensual. CORPORATIVO no es un local. */
export async function listarSucursalesGeneraBalance(): Promise<SucursalGeneraBalanceOption[]> {
  const rows = await prisma.sucursal.findMany({
    select: { id: true, nombre: true, codigo: true },
    orderBy: [{ nombre: "asc" }],
  });
  return rows
    .filter((r) => !esSucursalCorporativo(r))
    .map((r) => ({ id: r.id, nombre: r.nombre.toLocaleUpperCase("es") }));
}

/** `select` de `vtas_comprobantes` que necesita `sucursalIdDeVenta`. */
export const SELECT_SUCURSAL_VENTA = {
  stockComprobantes: {
    select: { sucursalId: true },
    orderBy: { createdAt: "asc" },
    take: 1,
  },
  personal: { select: { sucursalPorDefecto: true } },
} as const;

/** Mapa `sucursales.codigo` (minúsculas) → id, para el fallback de `sucursalIdDeVenta`. */
export async function mapaSucursalIdPorCodigo(): Promise<Map<string, string>> {
  const sucursales = await prisma.sucursal.findMany({ select: { id: true, codigo: true } });
  return new Map(sucursales.map((s) => [s.codigo.trim().toLowerCase(), s.id]));
}

/**
 * Sucursal de una venta: la del comprobante de stock; si no tiene, la sucursal por defecto del
 * usuario que la emitió (misma regla que `aplicarStockDesdeComprobanteVta`).
 */
export function sucursalIdDeVenta(
  venta: {
    stockComprobantes: { sucursalId: string }[];
    personal: { sucursalPorDefecto: string | null } | null;
  },
  sucursalIdPorCodigo: Map<string, string>
): string | undefined {
  const codigo = venta.personal?.sucursalPorDefecto?.trim().toLowerCase() ?? "";
  return venta.stockComprobantes[0]?.sucursalId ?? sucursalIdPorCodigo.get(codigo);
}

/** Ventas netas (NC restan) por periodo `anio-mes` y sucursal (`sucursalIdDeVenta`), para fechas en `[desde, hasta)`. */
async function sumarVentasPorPeriodoYSucursal(
  desde: Date,
  hasta: Date
): Promise<Map<string, Record<string, number>>> {
  const inicio = desde < fechaDesdeVentas() ? fechaDesdeVentas() : desde;
  const out = new Map<string, Record<string, number>>();
  if (inicio >= hasta) return out;

  const [rows, sucursalIdPorCodigo] = await Promise.all([
    prisma.comprobanteVta.findMany({
      where: {
        tipoComprobante: { in: [...TIPOS_VENTA] },
        estado: "autorizado",
        fecha: { gte: inicio, lt: hasta },
      },
      select: {
        fecha: true,
        tipoComprobante: true,
        impTotal: true,
        cotizacion: true,
        ...SELECT_SUCURSAL_VENTA,
      },
    }),
    mapaSucursalIdPorCodigo(),
  ]);

  for (const r of rows) {
    const sucursalId = sucursalIdDeVenta(r, sucursalIdPorCodigo);
    if (!sucursalId || !esFacturaTipo(r.tipoComprobante)) continue;
    const signo = esFacturaTipoNotaCredito(r.tipoComprobante) ? -1 : 1;
    const importe = signo * Number(r.impTotal) * Number(r.cotizacion);
    const clave = clavePeriodo(r.fecha.getUTCMonth() + 1, r.fecha.getUTCFullYear());
    const porSucursal = out.get(clave) ?? {};
    porSucursal[sucursalId] = (porSucursal[sucursalId] ?? 0) + importe;
    out.set(clave, porSucursal);
  }
  for (const porSucursal of out.values()) {
    for (const id of Object.keys(porSucursal)) porSucursal[id] = redondear2(porSucursal[id]!);
  }
  return out;
}

/** Ventas del mes por nombre de sucursal (clave de `resumenBalanceMensualDesdeFilas`). */
export async function ventasPorSucursalNombreMes(
  mes: number,
  anio: number,
  sucursales: SucursalGeneraBalanceOption[]
): Promise<Record<string, number>> {
  const desde = primerDiaMes(mes, anio);
  const hasta = mes === 12 ? primerDiaMes(1, anio + 1) : primerDiaMes(mes + 1, anio);
  const porSucursalId = (await sumarVentasPorPeriodoYSucursal(desde, hasta)).get(clavePeriodo(mes, anio)) ?? {};
  const out: Record<string, number> = {};
  for (const s of sucursales) {
    const monto = porSucursalId[s.id];
    if (monto !== undefined) out[s.nombre] = monto;
  }
  return out;
}

export interface DetalleVentaRubroBalance {
  rubroNombre: string;
  /** Pesos enteros. La suma de las filas coincide con el total redondeado de la columna. */
  monto: number;
}

/**
 * Ventas del mes repartidas por rubro de `prod_lista`.
 * Cada comprobante aporta `imp_total × cotizacion` (NC restan), prorrateado entre sus ítems
 * según el importe de línea. Misma sucursal y mismo corte de fecha que el balance.
 */
export async function listarDetalleVentasPorRubroBalance(params: {
  mes: number;
  anio: number;
  columna: { ambito: "global" } | { ambito: "sucursal"; nombre: string };
}): Promise<DetalleVentaRubroBalance[]> {
  const sucursales = await listarSucursalesGeneraBalance();
  const idPorNombre = new Map(
    sucursales.map((s) => [s.nombre.toLocaleUpperCase("es-AR"), s.id]),
  );
  const idsColumna = new Set<string>();
  if (params.columna.ambito === "global") {
    for (const s of sucursales) idsColumna.add(s.id);
  } else {
    const id = idPorNombre.get(params.columna.nombre.toLocaleUpperCase("es-AR"));
    if (!id) return [];
    idsColumna.add(id);
  }

  const desde = primerDiaMes(params.mes, params.anio);
  const hasta =
    params.mes === 12 ? primerDiaMes(1, params.anio + 1) : primerDiaMes(params.mes + 1, params.anio);
  const inicio = desde < fechaDesdeVentas() ? fechaDesdeVentas() : desde;
  if (inicio >= hasta || idsColumna.size === 0) return [];

  const [rows, sucursalIdPorCodigo] = await Promise.all([
    prisma.comprobanteVta.findMany({
      where: {
        tipoComprobante: { in: [...TIPOS_VENTA] },
        estado: "autorizado",
        fecha: { gte: inicio, lt: hasta },
      },
      select: {
        tipoComprobante: true,
        impTotal: true,
        cotizacion: true,
        ...SELECT_SUCURSAL_VENTA,
        items: { select: { codTienda: true, importe: true } },
      },
    }),
    mapaSucursalIdPorCodigo(),
  ]);

  const codigos = new Set<string>();
  for (const r of rows) {
    for (const item of r.items) {
      const cod = item.codTienda.trim();
      if (cod) codigos.add(cod);
    }
  }
  const rubroPorCod = new Map<string, string>();
  if (codigos.size > 0) {
    const productos = await prisma.prodPropio.findMany({
      where: { codTienda: { in: [...codigos] } },
      select: { codTienda: true, rubroRelation: { select: { nombre: true } } },
    });
    for (const p of productos) {
      const nombre = p.rubroRelation?.nombre.trim();
      if (nombre) rubroPorCod.set(p.codTienda, nombre.toLocaleUpperCase("es-AR"));
    }
  }

  const acum = new Map<string, number>();
  function sumar(rubro: string, monto: number) {
    if (monto === 0) return;
    acum.set(rubro, (acum.get(rubro) ?? 0) + monto);
  }

  for (const r of rows) {
    const sucursalId = sucursalIdDeVenta(r, sucursalIdPorCodigo);
    if (!sucursalId || !idsColumna.has(sucursalId) || !esFacturaTipo(r.tipoComprobante)) continue;
    const signo = esFacturaTipoNotaCredito(r.tipoComprobante) ? -1 : 1;
    const total = signo * Number(r.impTotal) * Number(r.cotizacion);
    if (total === 0) continue;
    const pesos = r.items.map((item) => Math.abs(Number(item.importe)));
    const sumaPesos = pesos.reduce((acc, n) => acc + n, 0);
    if (r.items.length === 0 || sumaPesos <= 0) {
      sumar("SIN RUBRO", total);
      continue;
    }
    let asignado = 0;
    r.items.forEach((item, idx) => {
      const parte =
        idx === r.items.length - 1 ? total - asignado : (total * (pesos[idx] ?? 0)) / sumaPesos;
      asignado += parte;
      const rubro = rubroPorCod.get(item.codTienda.trim()) ?? "SIN RUBRO";
      sumar(rubro, parte);
    });
  }

  const crudo = [...acum.entries()].filter(([, monto]) => monto !== 0);
  if (crudo.length === 0) return [];
  const objetivo = Math.round(crudo.reduce((acc, [, monto]) => acc + monto, 0));
  const filas = crudo.map(([rubroNombre, monto]) => ({
    rubroNombre,
    monto: Math.round(monto),
  }));
  const drift = objetivo - filas.reduce((acc, f) => acc + f.monto, 0);
  if (drift !== 0) {
    const destino = [...filas].sort((a, b) => Math.abs(b.monto) - Math.abs(a.monto))[0];
    if (destino) destino.monto += drift;
  }
  filas.sort((a, b) => b.monto - a.monto || a.rubroNombre.localeCompare(b.rubroNombre, "es"));
  return filas.filter((f) => f.monto !== 0);
}
