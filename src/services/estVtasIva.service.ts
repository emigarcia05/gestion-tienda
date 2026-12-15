/**
 * Estadísticas · Vtas, Ptos y Cobros.
 * Misma canasta que el balance: `imp_total × cotizacion`, NC restan, solo `autorizado`,
 * desde `VENTAS_MENSUALES_DESDE_ISO`. Cada peso neto queda en una celda con IVA,
 * punto de venta, titular y una sola forma de pago.
 */
import { esFacturaTipo, esFacturaTipoNotaCredito, FACTURA_COBRO_NOTA_CREDITO_LABEL } from "@/lib/factura";
import type { CeldaVtasPtosCobros } from "@/lib/estVtasIva";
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

/** Lo que la venta no cubrió con cobros ni con una nota de crédito. */
export const FORMA_PAGO_SIN_COBRO_ID = "sin_cobro";
const FORMA_PAGO_SIN_COBRO = "SIN COBRO";
/** Imputación o saldo de NC que no salió como devolución en una forma de pago. */
export const FORMA_PAGO_NOTA_CREDITO_ID = "nota_credito";

function esIvaFiscal(tipo: string): boolean {
  return tipo === "factura_fiscal" || tipo === "nota_credito_fiscal";
}

function redondear(monto: number): number {
  return Math.round(monto * 100) / 100;
}

interface FormaPagoCelda {
  id: string;
  nombre: string;
}

function formaDeMovimiento(mov: {
  pagoId: string | null;
  pago: { nombre: string } | null;
}): FormaPagoCelda {
  const nombre = mov.pago?.nombre.trim();
  if (mov.pagoId && nombre) {
    return { id: mov.pagoId, nombre: nombre.toLocaleUpperCase("es-AR") };
  }
  return { id: FORMA_PAGO_NOTA_CREDITO_ID, nombre: FACTURA_COBRO_NOTA_CREDITO_LABEL };
}

/**
 * Reparte el neto del comprobante entre sus cobros (COBRO y NOTA_CREDITO).
 * El resto de una venta queda en SIN COBRO. El resto de una NC queda en NOTA DE CRÉDITO
 * para que se netee con la imputación de la venta. No se pasa del neto.
 */
export function repartirNetoEnFormasPago(
  neto: number,
  movimientos: readonly { monto: number; pagoId: string | null; pago: { nombre: string } | null }[]
): { forma: FormaPagoCelda; monto: number }[] {
  if (Math.abs(neto) < 0.005) return [];
  const signo = neto < 0 ? -1 : 1;
  let restante = Math.abs(neto);
  const partes: { forma: FormaPagoCelda; monto: number }[] = [];
  for (const mov of movimientos) {
    if (restante <= 0.004 || mov.monto <= 0) continue;
    const toma = Math.min(restante, mov.monto);
    partes.push({ forma: formaDeMovimiento(mov), monto: redondear(signo * toma) });
    restante -= toma;
  }
  if (restante > 0.004) {
    const forma =
      signo < 0
        ? { id: FORMA_PAGO_NOTA_CREDITO_ID, nombre: FACTURA_COBRO_NOTA_CREDITO_LABEL }
        : { id: FORMA_PAGO_SIN_COBRO_ID, nombre: FORMA_PAGO_SIN_COBRO };
    partes.push({ forma, monto: redondear(signo * restante) });
  }
  return partes.filter((parte) => parte.monto !== 0);
}

/** Celdas por mes, sucursal y las cuatro dimensiones, desde el piso de ventas hasta hoy. */
export async function listarVtasPtosCobros(): Promise<CeldaVtasPtosCobros[]> {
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
        ptoVtaId: true,
        ptoVta: { select: { ptoVenta: true, titular: true } },
        ...SELECT_SUCURSAL_VENTA,
        movimientosCobro: {
          where: { catMovimiento: { in: ["COBRO", "NOTA_CREDITO"] } },
          orderBy: [{ orden: "asc" }, { createdAt: "asc" }],
          select: {
            monto: true,
            pagoId: true,
            pago: { select: { nombre: true } },
          },
        },
      },
    }),
    mapaSucursalIdPorCodigo(),
  ]);

  const porClave = new Map<string, CeldaVtasPtosCobros>();
  for (const row of rows) {
    if (!esFacturaTipo(row.tipoComprobante)) continue;
    const signo = esFacturaTipoNotaCredito(row.tipoComprobante) ? -1 : 1;
    const neto = redondear(signo * Number(row.impTotal) * Number(row.cotizacion));
    const partes = repartirNetoEnFormasPago(neto, row.movimientosCobro);
    if (partes.length === 0) continue;
    const anio = row.fecha.getUTCFullYear();
    const mes = row.fecha.getUTCMonth() + 1;
    const sucursalId = sucursalIdDeVenta(row, sucursalIdPorCodigo) ?? null;
    const iva = esIvaFiscal(row.tipoComprobante) ? "si" : "no";
    const ptoVta = row.ptoVta.ptoVenta.trim();
    const titular = row.ptoVta.titular.trim();
    for (const parte of partes) {
      const clave = [
        anio,
        mes,
        sucursalId ?? "",
        iva,
        row.ptoVtaId,
        titular,
        parte.forma.id,
      ].join("|");
      const actual = porClave.get(clave) ?? {
        anio,
        mes,
        sucursalId,
        iva,
        ptoVtaId: row.ptoVtaId,
        ptoVta,
        titular,
        formaPagoId: parte.forma.id,
        formaPago: parte.forma.nombre,
        monto: 0,
      };
      actual.monto += parte.monto;
      porClave.set(clave, actual);
    }
  }

  return [...porClave.values()]
    .map((celda) => ({ ...celda, monto: redondear(celda.monto) }))
    .filter((celda) => celda.monto !== 0);
}
