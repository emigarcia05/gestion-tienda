/**
 * Estadísticas · Vtas, Ptos y Cobros: ventas netas partidas en IVA (fiscal) y NO IVA (no fiscal).
 * Misma canasta que el balance: `imp_total × cotizacion`, NC restan, solo `autorizado`,
 * desde `VENTAS_MENSUALES_DESDE_ISO`.
 */
import { esFacturaTipo, esFacturaTipoNotaCredito } from "@/lib/factura";
import type { VentaIvaMesSucursal } from "@/lib/estVtasIva";
import { prismaDateOnlyFromIsoYmd } from "@/lib/fechaArgentina";
import { prisma } from "@/lib/prisma";
import {
  mapaSucursalIdPorCodigo,
  SELECT_SUCURSAL_VENTA,
  sucursalIdDeVenta,
  VENTAS_MENSUALES_DESDE_ISO,
} from "@/services/ventasMensuales.service";

const TIPOS_VENTA = [
  "factura_fiscal",
  "factura_no_fiscal",
  "nota_credito_fiscal",
  "nota_credito_no_fiscal",
] as const;

function esColumnaIva(tipo: string): boolean {
  return tipo === "factura_fiscal" || tipo === "nota_credito_fiscal";
}

/** Una fila por mes y sucursal, desde el piso de ventas mensuales hasta hoy. */
export async function listarVtasIvaPorMes(): Promise<VentaIvaMesSucursal[]> {
  const desde = prismaDateOnlyFromIsoYmd(VENTAS_MENSUALES_DESDE_ISO);
  if (!desde) return [];

  const [rows, sucursalIdPorCodigo] = await Promise.all([
    prisma.comprobanteVta.findMany({
      where: {
        tipoComprobante: { in: [...TIPOS_VENTA] },
        estado: "autorizado",
        fecha: { gte: desde },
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

  const porClave = new Map<string, VentaIvaMesSucursal>();
  for (const row of rows) {
    if (!esFacturaTipo(row.tipoComprobante)) continue;
    const signo = esFacturaTipoNotaCredito(row.tipoComprobante) ? -1 : 1;
    const importe = signo * Number(row.impTotal) * Number(row.cotizacion);
    const anio = row.fecha.getUTCFullYear();
    const mes = row.fecha.getUTCMonth() + 1;
    const sucursalId = sucursalIdDeVenta(row, sucursalIdPorCodigo) ?? null;
    const clave = `${anio}-${mes}-${sucursalId ?? ""}`;
    const actual = porClave.get(clave) ?? { anio, mes, sucursalId, iva: 0, noIva: 0 };
    if (esColumnaIva(row.tipoComprobante)) actual.iva += importe;
    else actual.noIva += importe;
    porClave.set(clave, actual);
  }

  return [...porClave.values()].map((fila) => ({
    ...fila,
    iva: Math.round(fila.iva * 100) / 100,
    noIva: Math.round(fila.noIva * 100) / 100,
  }));
}
