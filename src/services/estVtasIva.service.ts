/**
 * Estadísticas · Vtas, Ptos y Cobros.
 * Misma canasta que el balance: `imp_total × cotizacion`, NC restan, solo `autorizado`,
 * desde `VENTAS_MENSUALES_DESDE_ISO`. Cada peso neto queda en una celda con sucursal, IVA,
 * punto de venta, titular, una sola forma de pago y su cuota. Las unidades del comprobante
 * (`cantidad` de los ítems, la NC resta) se reparten en la misma proporción.
 * El saldo de una factura sin cobro ni imputación queda en SIN PAGO.
 */
import { cantidadDesdePrisma, redondearCantidadUnDecimal } from "@/lib/cantidadUnDecimal";
import { esCobroNotaCreditoNombre, esFacturaTipo, esFacturaTipoNotaCredito } from "@/lib/factura";
import {
  FORMA_PAGO_SIN_PAGO_ETIQUETA,
  FORMA_PAGO_SIN_PAGO_ID,
  type CeldaVtasPtosCobros,
} from "@/lib/estVtasIva";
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

/** Cobro sin fila en `cobros_cuotas` (efectivo, transferencia). */
const CUOTA_SIN_ID = "sin_cuotas";
const CUOTA_SIN = "SIN CUOTAS";

function esIvaFiscal(tipo: string): boolean {
  return tipo === "factura_fiscal" || tipo === "nota_credito_fiscal";
}

function redondear(monto: number): number {
  return Math.round(monto * 100) / 100;
}

interface FormaPagoCelda {
  id: string;
  nombre: string;
  habilitada: boolean;
}

interface CuotaCelda {
  id: string;
  nombre: string;
}

const CUOTA_VACIA: CuotaCelda = { id: CUOTA_SIN_ID, nombre: CUOTA_SIN };

/** Saldo de una factura que no cubre ningún cobro ni imputación. */
const FORMA_SIN_PAGO: FormaPagoCelda = {
  id: FORMA_PAGO_SIN_PAGO_ID,
  nombre: FORMA_PAGO_SIN_PAGO_ETIQUETA,
  habilitada: true,
};

/** Imputación de NC en la venta, o el tramo de la NC que no se devolvió con una forma. */
const FORMA_NOTA_CREDITO: FormaPagoCelda = {
  id: "nota_credito",
  nombre: "NOTA DE CRÉDITO",
  habilitada: true,
};

/** Forma real del movimiento. La nota de crédito y un cobro sin forma quedan afuera. */
function formaDeMovimiento(mov: {
  pagoId: string | null;
  pago: { nombre: string; habilitada: boolean } | null;
}): FormaPagoCelda | null {
  const nombre = mov.pago?.nombre.trim();
  if (!mov.pagoId || !nombre || !mov.pago) return null;
  if (esCobroNotaCreditoNombre(nombre)) return null;
  return {
    id: mov.pagoId,
    nombre: nombre.toLocaleUpperCase("es-AR"),
    habilitada: mov.pago.habilitada,
  };
}

function cuotaDeMovimiento(mov: {
  cuotaId: string | null;
  cuota: { cuotas: string } | null;
}): CuotaCelda {
  const nombre = mov.cuota?.cuotas.trim();
  if (mov.cuotaId && nombre) {
    return { id: mov.cuotaId, nombre: nombre.toLocaleUpperCase("es-AR") };
  }
  return CUOTA_VACIA;
}

/**
 * Reparte el neto del comprobante. Entra el total de la venta, cobrado o no.
 * Una forma apagada sigue en su nombre. La imputación de NC va a NOTA DE CRÉDITO.
 * El resto de una factura es SIN PAGO. El resto de una NC es NOTA DE CRÉDITO.
 * No se pasa del neto.
 */
export function repartirNetoEnFormasPago(
  neto: number,
  movimientos: readonly {
    monto: number;
    pagoId: string | null;
    pago: { nombre: string; habilitada: boolean } | null;
    cuotaId: string | null;
    cuota: { cuotas: string } | null;
  }[]
): { forma: FormaPagoCelda; cuota: CuotaCelda; monto: number }[] {
  if (Math.abs(neto) < 0.005) return [];
  const signo = neto < 0 ? -1 : 1;
  let restante = Math.abs(neto);
  const partes: { forma: FormaPagoCelda; cuota: CuotaCelda; monto: number }[] = [];
  for (const mov of movimientos) {
    if (restante <= 0.004 || mov.monto <= 0) continue;
    const toma = Math.min(restante, mov.monto);
    restante -= toma;
    const forma = formaDeMovimiento(mov) ?? FORMA_NOTA_CREDITO;
    partes.push({
      forma,
      cuota: forma.id === FORMA_NOTA_CREDITO.id ? CUOTA_VACIA : cuotaDeMovimiento(mov),
      monto: redondear(signo * toma),
    });
  }
  if (restante > 0.004) {
    partes.push({
      forma: signo < 0 ? FORMA_NOTA_CREDITO : FORMA_SIN_PAGO,
      cuota: CUOTA_VACIA,
      monto: redondear(signo * restante),
    });
  }
  return partes.filter((parte) => parte.monto !== 0);
}

/** Celdas por mes y sucursal, desde el piso de ventas hasta hoy. */
export async function listarVtasPtosCobros(): Promise<CeldaVtasPtosCobros[]> {
  const desde = prismaDateOnlyFromIsoYmd(VENTAS_MENSUALES_DESDE_ISO);
  if (!desde) return [];

  const [rows, sucursalIdPorCodigo, sucursales] = await Promise.all([
    prisma.comprobanteVta.findMany({
      where: {
        tipoComprobante: { in: [...TIPOS_VENTA] },
        estado: "autorizado",
        fecha: { gte: desde },
      },
      select: {
        id: true,
        fecha: true,
        tipoComprobante: true,
        impTotal: true,
        cotizacion: true,
        ptoVtaId: true,
        ptoVta: { select: { ptoVenta: true, titular: true } },
        items: { select: { cantidad: true } },
        ...SELECT_SUCURSAL_VENTA,
        movimientosCobro: {
          where: { catMovimiento: { in: ["COBRO", "NOTA_CREDITO"] } },
          orderBy: [{ orden: "asc" }, { createdAt: "asc" }],
          select: {
            monto: true,
            pagoId: true,
            pago: { select: { nombre: true, habilitada: true } },
            cuotaId: true,
            cuota: { select: { cuotas: true } },
          },
        },
      },
    }),
    mapaSucursalIdPorCodigo(),
    prisma.sucursal.findMany({ select: { id: true, nombre: true } }),
  ]);
  const sucursalNombrePorId = new Map(
    sucursales.map((sucursal) => [sucursal.id, sucursal.nombre.trim()])
  );

  const porClave = new Map<string, CeldaVtasPtosCobros>();
  for (const row of rows) {
    if (!esFacturaTipo(row.tipoComprobante)) continue;
    const tipoComprobante = row.tipoComprobante;
    const signo = esFacturaTipoNotaCredito(tipoComprobante) ? -1 : 1;
    const neto = redondear(signo * Number(row.impTotal) * Number(row.cotizacion));
    const partes = repartirNetoEnFormasPago(neto, row.movimientosCobro);
    if (partes.length === 0) continue;
    const unidadesComprobante = redondearCantidadUnDecimal(
      signo * row.items.reduce((suma, item) => suma + cantidadDesdePrisma(item.cantidad), 0)
    );
    let unidadesRepartidas = 0;
    const anio = row.fecha.getUTCFullYear();
    const mes = row.fecha.getUTCMonth() + 1;
    const dia = row.fecha.getUTCDate();
    const diaUtc = row.fecha.getUTCDay();
    const diaSemana = diaUtc === 0 ? 7 : diaUtc;
    const sucursalId = sucursalIdDeVenta(row, sucursalIdPorCodigo) ?? null;
    const sucursal =
      (sucursalId ? sucursalNombrePorId.get(sucursalId) : undefined) || "SIN SUCURSAL";
    const iva = esIvaFiscal(tipoComprobante) ? "si" : "no";
    const ptoVta = row.ptoVta.ptoVenta.trim();
    const titular = row.ptoVta.titular.trim();
    const montoVenta = Math.round(Math.abs(neto));
    const cubierto = partes.reduce((suma, parte) => suma + Math.abs(parte.monto), 0);
    const cubreTodo = Math.abs(cubierto - Math.abs(neto)) < 0.02;
    partes.forEach((parte, indice) => {
      const esUltima = indice === partes.length - 1;
      const unidades =
        (esUltima && cubreTodo) || neto === 0
          ? redondearCantidadUnDecimal(unidadesComprobante - unidadesRepartidas)
          : redondearCantidadUnDecimal((parte.monto / neto) * unidadesComprobante);
      unidadesRepartidas += unidades;
      const clave = [
        anio,
        mes,
        dia,
        sucursalId ?? "",
        iva,
        row.ptoVtaId,
        titular,
        parte.forma.id,
        parte.cuota.id,
        montoVenta,
      ].join("|");
      const actual = porClave.get(clave) ?? {
        anio,
        mes,
        dia,
        diaSemana,
        sucursalId,
        sucursal,
        iva,
        ptoVtaId: row.ptoVtaId,
        ptoVta,
        titular,
        formaPagoId: parte.forma.id,
        formaPago: parte.forma.nombre,
        formaPagoHabilitada: parte.forma.habilitada,
        cuotaId: parte.cuota.id,
        cuota: parte.cuota.nombre,
        montoVenta,
        monto: 0,
        unidades: 0,
        facturaIds: [],
        notaCreditoIds: [],
      };
      const listaIds = esFacturaTipoNotaCredito(tipoComprobante)
        ? actual.notaCreditoIds
        : actual.facturaIds;
      if (!listaIds.includes(row.id)) listaIds.push(row.id);
      actual.monto += parte.monto;
      actual.unidades += unidades;
      porClave.set(clave, actual);
    });
  }

  return [...porClave.values()]
    .map((celda) => ({
      ...celda,
      monto: redondear(celda.monto),
      unidades: redondearCantidadUnDecimal(celda.unidades),
    }))
    .filter((celda) => celda.monto !== 0 || celda.unidades !== 0);
}
