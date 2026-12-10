/**
 * Finanzas · Balance · Balance IVA (`bal_iva`): libro de movimientos que generan IVA débito o crédito.
 * El saldo no se persiste: saldo = Σ débito − Σ crédito, acumulado en orden fecha → alta.
 */
import { Prisma, type OrigenBalIva } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { relacionIvaPct, type RangoRelacionObjetivoIva } from "@/lib/balIva";
import { etiquetaMesEstPorProd } from "@/lib/estPorProdPeriodo";
import { isoYmdFromPrismaDateOnly, prismaDateOnlyFromIsoYmd } from "@/lib/fechaArgentina";
import {
  balIvaParamsSchema,
  type CrearAjusteBalIvaInput,
  type GuardarRelacionObjetivoBalIvaInput,
} from "@/lib/validations/balIva";
import type { ServiceResult } from "@/types/service.types";
import { rangoFechaPeriodoCx } from "@/services/balCxMercaderia.service";
import { mesAnioCalendarioArgentina } from "@/services/finBalGastoMensualBalance.service";

/**
 * Comprobante que generó la fila (botón VER): venta / NC (venta y Cx Fin del cobro) o la recepción
 * del pedido (compra). `null`: gasto, o NC de compra sin pedido (bonificación).
 */
export type ComprobanteOrigenBalIva =
  | { tipo: "venta"; comprobanteVtaId: string }
  | { tipo: "compra"; pedidoHistoriaId: string }
  | null;

export interface FilaBalanceIva {
  id: string;
  fechaIso: string;
  /** Tipo según origen y signo: CX. FINANCIERO COBRO, VENTA, NOTA CREDITO (venta o compra), COMPRA MERC, GASTO, AJUSTE. */
  movimiento: string;
  /** Ajuste manual (AJUSTE SALDO): se puede borrar desde la fila. */
  esAjuste: boolean;
  /** Comprobante y contraparte (sin el tipo). */
  descripcion: string;
  debito: number;
  credito: number;
  /** Saldo acumulado tras este movimiento, solo con los movimientos del mes. */
  saldo: number;
  comprobante: ComprobanteOrigenBalIva;
}

function etiquetaMovimiento(origen: OrigenBalIva, debito: number, credito: number): string {
  switch (origen) {
    case "VENTA":
      return debito < 0 ? "NOTA CREDITO" : "VENTA";
    case "COMPRA_MERCADERIA":
      return credito < 0 ? "NOTA CREDITO" : "COMPRA MERC";
    case "GASTO":
      return "GASTO";
    case "CX_FINANCIERO":
      return "CX. FINANCIERO COBRO";
    case "AJUSTE":
      return "AJUSTE";
  }
}

const SELECT_FILA_BAL_IVA = {
  id: true,
  origen: true,
  fecha: true,
  descripcion: true,
  debito: true,
  credito: true,
  comprobanteVtaId: true,
  comprobanteCompra: { select: { pedidoHistoriaId: true } },
  tesoreriaMovimiento: { select: { comprobanteId: true } },
} satisfies Prisma.BalIvaSelect;

function comprobanteOrigen(
  r: Prisma.BalIvaGetPayload<{ select: typeof SELECT_FILA_BAL_IVA }>
): ComprobanteOrigenBalIva {
  const ventaId = r.comprobanteVtaId ?? r.tesoreriaMovimiento?.comprobanteId;
  if (ventaId) return { tipo: "venta", comprobanteVtaId: ventaId };
  const pedidoHistoriaId = r.comprobanteCompra?.pedidoHistoriaId;
  if (pedidoHistoriaId) return { tipo: "compra", pedidoHistoriaId };
  return null;
}

export interface BalanceIvaData {
  /** Más reciente primero; `saldo` de cada fila acumulado en orden cronológico. */
  filas: FilaBalanceIva[];
  /** Saldo acumulado de todos los movimientos anteriores al mes elegido. */
  saldoInicial: number;
  totalDebito: number;
  totalCredito: number;
  saldoFinal: number;
  /** Años del libro, del más reciente al más antiguo (incluye el año calendario actual). */
  anios: number[];
  /** `null` = ese filtro no está aplicado. */
  filtros: { mes: number | null; anio: number | null };
}

function parseMesFiltroBalIva(raw: string | undefined): number | null {
  if (!raw) return null;
  const n = Number(raw);
  return Number.isInteger(n) && n >= 1 && n <= 12 ? n : null;
}

function parseAnioFiltroBalIva(raw: string | undefined): number | null {
  if (!raw) return null;
  const n = Number(raw);
  return Number.isInteger(n) && n >= 1900 && n <= 2200 ? n : null;
}

/** Años entre la primera fecha del libro y la última (o el año actual, si es posterior). */
function aniosFiltroBalIva(minFecha: Date | null, maxFecha: Date | null, actualAnio: number): number[] {
  const min = minFecha ? minFecha.getUTCFullYear() : actualAnio;
  const maxData = maxFecha ? maxFecha.getUTCFullYear() : actualAnio;
  const hasta = Math.max(min, maxData, actualAnio);
  const desde = Math.min(min, maxData, actualAnio);
  const out: number[] = [];
  for (let anio = hasta; anio >= desde; anio -= 1) out.push(anio);
  return out;
}

function whereFechaBalIva(
  mes: number | null,
  anio: number | null,
  anios: number[]
): Prisma.BalIvaWhereInput {
  if (mes != null && anio != null) return { fecha: rangoFechaPeriodoCx({ mes, anio }) };
  if (anio != null) {
    return {
      fecha: {
        gte: new Date(Date.UTC(anio, 0, 1)),
        lt: new Date(Date.UTC(anio + 1, 0, 1)),
      },
    };
  }
  if (mes != null) {
    return { OR: anios.map((y) => ({ fecha: rangoFechaPeriodoCx({ mes, anio: y }) })) };
  }
  return {};
}

/** Inicio del rango cuando el filtro tiene un límite inferior (año, o mes y año). */
function inicioFiltroBalIva(mes: number | null, anio: number | null): Date | null {
  if (anio == null) return null;
  if (mes != null) return rangoFechaPeriodoCx({ mes, anio }).gte;
  return new Date(Date.UTC(anio, 0, 1));
}

function saldoDesdeSumas(sumas: {
  _sum: { debito: Prisma.Decimal | null; credito: Prisma.Decimal | null };
}): number {
  return Number(sumas._sum.debito ?? 0) - Number(sumas._sum.credito ?? 0);
}

export async function listarBalanceIvaData(raw: {
  mes?: string;
  anio?: string;
}): Promise<BalanceIvaData> {
  const parsed = balIvaParamsSchema.safeParse(raw);
  const mes = parseMesFiltroBalIva(parsed.success ? parsed.data.mes : undefined);
  const anio = parseAnioFiltroBalIva(parsed.success ? parsed.data.anio : undefined);
  const actual = mesAnioCalendarioArgentina();
  const agg = await prisma.balIva.aggregate({ _min: { fecha: true }, _max: { fecha: true } });
  const anios = aniosFiltroBalIva(agg._min.fecha, agg._max.fecha, actual.anio);
  const inicio = inicioFiltroBalIva(mes, anio);

  const [anteriores, rows] = await Promise.all([
    inicio
      ? prisma.balIva.aggregate({
          where: { fecha: { lt: inicio } },
          _sum: { debito: true, credito: true },
        })
      : Promise.resolve({ _sum: { debito: null, credito: null } }),
    prisma.balIva.findMany({
      where: whereFechaBalIva(mes, anio, anios),
      orderBy: [{ fecha: "asc" }, { createdAt: "asc" }, { id: "asc" }],
      select: SELECT_FILA_BAL_IVA,
    }),
  ]);

  const saldoInicial = saldoDesdeSumas(anteriores);
  let saldo = 0;
  let totalDebito = 0;
  let totalCredito = 0;
  const filas = rows.map((r) => {
    const debito = Number(r.debito);
    const credito = Number(r.credito);
    totalDebito += debito;
    totalCredito += credito;
    saldo += debito - credito;
    return {
      id: r.id,
      fechaIso: isoYmdFromPrismaDateOnly(r.fecha),
      movimiento: etiquetaMovimiento(r.origen, debito, credito),
      esAjuste: r.origen === "AJUSTE",
      descripcion: r.descripcion,
      debito,
      credito,
      saldo,
      comprobante: comprobanteOrigen(r),
    };
  });

  return {
    filas: filas.reverse(),
    saldoInicial,
    totalDebito,
    totalCredito,
    saldoFinal: saldo,
    anios,
    filtros: { mes, anio },
  };
}

export interface SumasBalIva {
  debito: number;
  credito: number;
  /** débito − crédito. */
  saldo: number;
}

export interface ResumenBalIvaPeriodo {
  /** Enero → mes del período inclusive. */
  anual: SumasBalIva;
  /** Solo el mes del período. */
  mensual: SumasBalIva;
}

function sumasBalIva(agg: {
  _sum: { debito: Prisma.Decimal | null; credito: Prisma.Decimal | null };
}): SumasBalIva {
  const debito = Number(agg._sum.debito ?? 0);
  const credito = Number(agg._sum.credito ?? 0);
  return { debito, credito, saldo: debito - credito };
}

/** Movimientos del año (enero → mes del período) y del mes del período. */
export async function resumenBalIvaPeriodo(periodo: {
  mes: number;
  anio: number;
}): Promise<ResumenBalIvaPeriodo> {
  const mes = rangoFechaPeriodoCx(periodo);
  const inicioAnio = rangoFechaPeriodoCx({ mes: 1, anio: periodo.anio }).gte;
  const [anual, mensual] = await Promise.all([
    prisma.balIva.aggregate({
      where: { fecha: { gte: inicioAnio, lt: mes.lt } },
      _sum: { debito: true, credito: true },
    }),
    prisma.balIva.aggregate({ where: { fecha: mes }, _sum: { debito: true, credito: true } }),
  ]);
  return { anual: sumasBalIva(anual), mensual: sumasBalIva(mensual) };
}

export interface FilaSaldoMensualBalIva {
  /** `YYYY-MM`. */
  periodo: string;
  /** `ENERO - 2026`. */
  etiqueta: string;
  debito: number;
  credito: number;
  /** Débito − crédito de ese mes. */
  saldo: number;
  /** (débito / crédito − 1), en porcentaje entero. `null` si el crédito del mes es 0. */
  relacionPct: number | null;
  /** Saldo arrastrado al cierre del mes (incluye los meses anteriores). */
  saldoAcumulado: number;
}

/**
 * Un renglón por mes que tiene movimientos, del más reciente al más antiguo.
 * El acumulado se calcula en orden cronológico.
 */
export async function listarSaldosMensualesBalIva(): Promise<FilaSaldoMensualBalIva[]> {
  const rows = await prisma.balIva.findMany({
    orderBy: [{ fecha: "asc" }, { createdAt: "asc" }, { id: "asc" }],
    select: { fecha: true, debito: true, credito: true },
  });

  const porMes = new Map<string, { debito: number; credito: number }>();
  for (const row of rows) {
    const iso = isoYmdFromPrismaDateOnly(row.fecha);
    const periodo = iso.slice(0, 7);
    const actual = porMes.get(periodo) ?? { debito: 0, credito: 0 };
    actual.debito += Number(row.debito);
    actual.credito += Number(row.credito);
    porMes.set(periodo, actual);
  }

  let saldoAcumulado = 0;
  const filas: FilaSaldoMensualBalIva[] = [];
  for (const [periodo, sumas] of porMes) {
    const mes = Number(periodo.slice(5, 7));
    const anio = Number(periodo.slice(0, 4));
    const saldo = sumas.debito - sumas.credito;
    saldoAcumulado += saldo;
    filas.push({
      periodo,
      etiqueta: `${etiquetaMesEstPorProd(mes).toLocaleUpperCase("es-AR")} - ${anio}`,
      debito: sumas.debito,
      credito: sumas.credito,
      saldo,
      relacionPct: relacionIvaPct(sumas.debito, sumas.credito),
      saldoAcumulado,
    });
  }
  return filas.reverse();
}

/** Saldo acumulado (débito − crédito) hasta el mes calendario AR actual inclusive. */
export async function calcularSaldoAcumuladoBalIva(): Promise<number> {
  const { lt: finMesActual } = rangoFechaPeriodoCx(mesAnioCalendarioArgentina());
  const sumas = await prisma.balIva.aggregate({
    where: { fecha: { lt: finMesActual } },
    _sum: { debito: true, credito: true },
  });
  return saldoDesdeSumas(sumas);
}

/** AJUSTE SALDO: fila manual (sin origen) en DÉBITO o CRÉDITO por un monto entero positivo. */
export async function crearAjusteBalIva(
  input: CrearAjusteBalIvaInput
): Promise<ServiceResult<{ id: string }>> {
  const fecha = prismaDateOnlyFromIsoYmd(input.fechaIso);
  if (!fecha) return { success: false, error: "Fecha inválida." };
  const monto = new Prisma.Decimal(input.monto);
  const cero = new Prisma.Decimal(0);
  const row = await prisma.balIva.create({
    data: {
      origen: "AJUSTE",
      fecha,
      descripcion: "",
      debito: input.columna === "DEBITO" ? monto : cero,
      credito: input.columna === "CREDITO" ? monto : cero,
    },
    select: { id: true },
  });
  return { success: true, data: { id: row.id } };
}

/** Borra un AJUSTE; las filas con origen (venta, compra, …) no se borran a mano. */
export async function eliminarAjusteBalIva(id: string): Promise<ServiceResult<void>> {
  const { count } = await prisma.balIva.deleteMany({ where: { id, origen: "AJUSTE" } });
  if (count === 0) return { success: false, error: "El ajuste no existe o ya se borró." };
  return { success: true, data: undefined };
}

const ID_RELACION_OBJETIVO_BAL_IVA = 1;

/** El rango guardado, o `null` si todavía no se cargó. */
export async function leerRelacionObjetivoBalIva(): Promise<RangoRelacionObjetivoIva | null> {
  const row = await prisma.balIvaRelacionObjetivo.findUnique({
    where: { id: ID_RELACION_OBJETIVO_BAL_IVA },
    select: { minimoPct: true, maximoPct: true },
  });
  return row;
}

/** Reemplaza el único rango objetivo. */
export async function guardarRelacionObjetivoBalIva(
  input: GuardarRelacionObjetivoBalIvaInput
): Promise<ServiceResult<RangoRelacionObjetivoIva>> {
  const row = await prisma.balIvaRelacionObjetivo.upsert({
    where: { id: ID_RELACION_OBJETIVO_BAL_IVA },
    create: {
      id: ID_RELACION_OBJETIVO_BAL_IVA,
      minimoPct: input.minimoPct,
      maximoPct: input.maximoPct,
    },
    update: { minimoPct: input.minimoPct, maximoPct: input.maximoPct },
    select: { minimoPct: true, maximoPct: true },
  });
  return { success: true, data: row };
}

/** Huella de cambios del libro (altas, ediciones y bajas) para el polling de pedidos. */
export async function huellaBalIva(): Promise<string> {
  const agg = await prisma.balIva.aggregate({
    _max: { updatedAt: true },
    _count: { _all: true },
  });
  return `${agg._count._all}:${agg._max.updatedAt?.toISOString() ?? ""}`;
}
