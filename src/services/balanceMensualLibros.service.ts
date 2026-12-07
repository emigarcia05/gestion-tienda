/**
 * Balance mensual · Costos Variables que salen de libros (no de Gastos): `bal_cx_mercaderia`,
 * `bal_cx_financiero`, `bal_iva` (débito de ventas del mes, con signo, total sin sucursal) y
 * `bal_iibb` (total sin sucursal).
 * Se devuelven como filas sintéticas `BalanceGastoMensualFila` (tipo GASTO VARIABLE, sin
 * `gastoFinalId`) para que el resumen, el reparto por sucursal y los modales de detalle las
 * traten igual que una imputación. Los gastos manuales que reemplazan se excluyen.
 * Un gasto con `discriminaIva` entra por el neto (el monto cargado no se modifica).
 */
import { prisma } from "@/lib/prisma";
import {
  esGastoReemplazadoPorLibro,
  LIBROS_BALANCE_MENSUAL,
  SUCURSAL_REPARTO_LIBROS,
  TIPO_GASTO_LIBROS_BALANCE,
  type ComposicionImpuestosBalanceMensual,
  type LibroBalanceMensual,
} from "@/lib/balanceMensualLibros";
import {
  isoFechaDevengo,
  listarImputacionesMensualesBalance,
  type BalanceGastoMensualFila,
} from "@/services/finBalGastoMensualBalance.service";
import { esSucursalCorporativo } from "@/lib/sucursalCorporativo";
import { ivaCreditoDesdeTotalConIva21 } from "@/lib/ivaDesdeTotalBruto21";

/** Importe por `sucursales.id`; `null` = sin sucursal (se reparte en partes iguales). */
type MontosPorSucursal = Map<string | null, number>;

interface SucursalLibro {
  nombre: string;
}

function rangoMes(mes: number, anio: number): { gte: Date; lt: Date } {
  return { gte: new Date(Date.UTC(anio, mes - 1, 1)), lt: new Date(Date.UTC(anio, mes, 1)) };
}

function sumar(montos: MontosPorSucursal, sucursalId: string | null | undefined, monto: number) {
  const k = sucursalId ?? null;
  montos.set(k, (montos.get(k) ?? 0) + monto);
}

/** Cx Merc. Vend.: venta (+), NC (−). */
async function cxMercaderiaPorSucursal(fecha: { gte: Date; lt: Date }): Promise<MontosPorSucursal> {
  const rows = await prisma.balCxMercaderia.groupBy({
    by: ["sucursalId", "tipoMovimiento"],
    where: { fecha },
    _sum: { costoTotal: true },
  });
  const out: MontosPorSucursal = new Map();
  for (const r of rows) {
    const signo = r.tipoMovimiento === "INGRESO" ? -1 : 1;
    sumar(out, r.sucursalId, signo * Number(r._sum.costoTotal ?? 0));
  }
  return out;
}

/** Cx Fin Cobros: cobro (+), devolución de NC (−). */
async function cxFinancieroPorSucursal(fecha: { gte: Date; lt: Date }): Promise<MontosPorSucursal> {
  const rows = await prisma.balCxFinanciero.groupBy({
    by: ["sucursalId", "tipoMovimiento"],
    where: { fecha },
    _sum: { cxTotal: true },
  });
  const out: MontosPorSucursal = new Map();
  for (const r of rows) {
    const signo = r.tipoMovimiento === "EGRESO" ? -1 : 1;
    sumar(out, r.sucursalId, signo * Number(r._sum.cxTotal ?? 0));
  }
  return out;
}

/** Σ `debito` de `bal_iva` del mes con `origen = VENTA`. La NC fiscal ya está en negativo. */
async function debitoIvaVentasMes(fecha: { gte: Date; lt: Date }): Promise<number> {
  const sumas = await prisma.balIva.aggregate({
    where: { fecha, origen: "VENTA" },
    _sum: { debito: true },
  });
  return Number(sumas._sum.debito ?? 0);
}

/**
 * IVA del mes que entra al balance: débito de las ventas (con signo).
 * El crédito de compras, gastos, costo financiero y los ajustes no entran.
 * El balance no usa la sucursal del movimiento: el total se reparte según las ventas del mes.
 */
async function ivaTotalSinSucursal(fecha: { gte: Date; lt: Date }): Promise<MontosPorSucursal> {
  const total = await debitoIvaVentasMes(fecha);
  const out: MontosPorSucursal = new Map();
  if (total !== 0) out.set(null, total);
  return out;
}

/**
 * `debito` es el mismo total que `ivaTotalSinSucursal`.
 * `credito` es el del libro en el mes: se muestra en el detalle y no es el costo.
 */
async function sumasIvaMes(
  fecha: { gte: Date; lt: Date },
): Promise<{ debito: number; credito: number }> {
  const [debito, creditos] = await Promise.all([
    debitoIvaVentasMes(fecha),
    prisma.balIva.aggregate({
      where: { fecha },
      _sum: { credito: true },
    }),
  ]);
  return { debito, credito: Number(creditos._sum.credito ?? 0) };
}

/** Saldo del libro hasta el fin del mes (`fecha` anterior al mes siguiente). No es el costo del mes. */
async function saldoAcumuladoIvaHasta(finExclusivo: Date): Promise<number> {
  const sumas = await prisma.balIva.aggregate({
    where: { fecha: { lt: finExclusivo } },
    _sum: { debito: true, credito: true },
  });
  return Number(sumas._sum.debito ?? 0) - Number(sumas._sum.credito ?? 0);
}

/** Σ débito de `bal_iibb` del mes. El redondeo que entra a la grilla lo hace el llamador. */
async function debitoIibbMes(fecha: { gte: Date; lt: Date }): Promise<number> {
  const rows = await prisma.balIibb.findMany({
    where: { fecha },
    select: { debito: true },
  });
  let total = 0;
  for (const r of rows) total += Number(r.debito);
  return total;
}

/**
 * Composición de IVA e IIBB del mes para el detalle de la fila.
 * No reemplaza a `ivaTotalSinSucursal` ni a `iibbTotalSinSucursal`: el costo de la grilla sigue ahí.
 */
export async function composicionImpuestosBalanceMensual(
  mes: number,
  anio: number,
): Promise<ComposicionImpuestosBalanceMensual> {
  const fecha = rangoMes(mes, anio);
  const [ivaMes, saldoAcumulado, debitoIibb] = await Promise.all([
    sumasIvaMes(fecha),
    saldoAcumuladoIvaHasta(fecha.lt),
    debitoIibbMes(fecha),
  ]);
  const debitoIibbRedondeado = Math.round(debitoIibb);
  return {
    iva: {
      debito: ivaMes.debito,
      credito: ivaMes.credito,
      costoGrilla: Math.round(ivaMes.debito),
      saldoAcumulado,
    },
    iibb: {
      debito: debitoIibbRedondeado === 0 ? 0 : debitoIibbRedondeado,
    },
  };
}

/** IIBB del mes. El total se reparte según las ventas, sin la sucursal de la venta ni la del ajuste. */
async function iibbTotalSinSucursal(fecha: { gte: Date; lt: Date }): Promise<MontosPorSucursal> {
  const rows = await prisma.balIibb.findMany({
    where: { fecha },
    select: { debito: true },
  });
  let total = 0;
  for (const r of rows) total += Number(r.debito);
  const out: MontosPorSucursal = new Map();
  if (total !== 0) out.set(null, total);
  return out;
}

function filasDeLibro(
  libro: LibroBalanceMensual,
  montos: MontosPorSucursal,
  sucursales: Map<string, SucursalLibro>,
  mes: number,
  anio: number
): BalanceGastoMensualFila[] {
  const def = LIBROS_BALANCE_MENSUAL[libro];
  const fechaIso = isoFechaDevengo(anio, mes, 1);
  const out: BalanceGastoMensualFila[] = [];
  for (const [sucursalId, montoRaw] of montos) {
    const monto = Math.round(montoRaw);
    if (monto === 0) continue;
    const suc = sucursalId ? sucursales.get(sucursalId) : undefined;
    const corporativo =
      sucursalId != null && esSucursalCorporativo({ id: sucursalId, nombre: suc?.nombre });
    out.push({
      id: `libro:${libro}:${sucursalId ?? "reparto"}`,
      gastoFinalId: "",
      mes,
      anio,
      fechaDevengoIso: fechaIso,
      sucursalNombre: corporativo || suc == null ? SUCURSAL_REPARTO_LIBROS : suc.nombre,
      sucursalGeneraBalance: suc != null && !corporativo,
      sucursalCentroCosto: true,
      tipoGastoNombre: TIPO_GASTO_LIBROS_BALANCE,
      esGastoMensual: true,
      rubroNombre: def.rubro,
      gastoNombre: def.gasto,
      gastoFinalComentarios: null,
      proveedorNombre: def.fuente,
      monto,
      pagado: 0,
      fechaVencimientoIso: fechaIso,
      montoVencido: 0,
      discriminaIva: false,
    });
  }
  return out;
}

/** Filas sintéticas del mes: Cx Merc. y Cx Fin por sucursal; IVA e IIBB, una sola fila sin sucursal. */
export async function listarFilasLibrosBalanceMensual(
  mes: number,
  anio: number
): Promise<BalanceGastoMensualFila[]> {
  const fecha = rangoMes(mes, anio);
  const sucursalesRows = await prisma.sucursal.findMany({
    select: { id: true, nombre: true },
  });
  const sucursales = new Map(
    sucursalesRows.map((s) => [
      s.id,
      { nombre: s.nombre.toUpperCase() },
    ])
  );
  const [cxMercaderia, cxFinanciero, iva, iibb] = await Promise.all([
    cxMercaderiaPorSucursal(fecha),
    cxFinancieroPorSucursal(fecha),
    ivaTotalSinSucursal(fecha),
    iibbTotalSinSucursal(fecha),
  ]);
  return [
    ...filasDeLibro("cxMercaderia", cxMercaderia, sucursales, mes, anio),
    ...filasDeLibro("cxFinanciero", cxFinanciero, sucursales, mes, anio),
    ...filasDeLibro("iva", iva, sucursales, mes, anio),
    ...filasDeLibro("iibb", iibb, sucursales, mes, anio),
  ];
}

/**
 * Importe que el gasto suma al Balance mensual. `bal_gasto_mensual.monto` no se toca:
 * pagado, vencido y la pantalla Gastos siguen con el monto cargado.
 * Con IVA discriminado, baja el crédito del 21 % incluido. Ese crédito no se resta otra vez en IVA.
 */
function montoGastoEnBalanceMensual(fila: BalanceGastoMensualFila): number {
  if (!fila.discriminaIva) return fila.monto;
  return fila.monto - ivaCreditoDesdeTotalConIva21(fila.monto);
}

/**
 * Filas del Balance mensual de un mes: imputaciones de Gastos (sin las que reemplaza un libro:
 * `esGastoReemplazadoPorLibro`) + filas de libros.
 */
export async function listarFilasBalanceMensual(
  mes: number,
  anio: number
): Promise<BalanceGastoMensualFila[]> {
  const [imputaciones, libros] = await Promise.all([
    listarImputacionesMensualesBalance({ meses: [mes], anio }),
    listarFilasLibrosBalanceMensual(mes, anio),
  ]);
  return [
    ...imputaciones
      .filter((f) => !esGastoReemplazadoPorLibro(f.tipoGastoNombre, f.gastoNombre))
      .map((f) => {
        const monto = montoGastoEnBalanceMensual(f);
        return monto === f.monto ? f : { ...f, monto };
      }),
    ...libros,
  ];
}
