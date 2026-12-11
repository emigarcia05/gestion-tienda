/**
 * Finanzas · Balance · Balance IIBB (`bal_iibb`): libro de movimientos que generan IIBB débito.
 * Sin crédito: el saldo no se persiste, saldo = Σ débito acumulado en orden fecha → alta.
 */
import { Prisma, type OrigenBalIibb } from "@prisma/client";
import { etiquetaMesEstPorProd } from "@/lib/estPorProdPeriodo";
import { isoYmdFromPrismaDateOnly, prismaDateOnlyFromIsoYmd } from "@/lib/fechaArgentina";
import { prisma } from "@/lib/prisma";
import { ultimoDiaMesIso } from "@/lib/balIva";
import {
  balIibbParamsSchema,
  type AjustarSaldoBalIibbInput,
  type CrearAjusteBalIibbInput,
  type RegistrarPagoIibbArcaInput,
} from "@/lib/validations/balIibb";
import type { ServiceResult } from "@/types/service.types";
import { saldosPorCajaDesdeMovimientos, sucursalIdMovimientoOperador } from "@/services/tesoreriaMovimientos.service";
import { rangoFechaPeriodoCx } from "@/services/balCxMercaderia.service";
import { mesAnioCalendarioArgentina } from "@/services/finBalGastoMensualBalance.service";

export interface FilaBalanceIibb {
  id: string;
  fechaIso: string;
  /** VENTA, NOTA CREDITO (débito < 0), AJUSTE o PAGO ARCA. */
  movimiento: string;
  /** Ajuste manual (AJUSTE SALDO): se puede borrar desde la fila. */
  esAjuste: boolean;
  /** Comprobante y receptor (sin el tipo). */
  descripcion: string;
  debito: number;
  /** Saldo acumulado tras este movimiento, solo con los movimientos del filtro. */
  saldo: number;
  /** Venta / NC que generó la fila (botón VER); `null` en ajustes. */
  comprobanteVtaId: string | null;
}

export interface BalanceIibbData {
  /** Más reciente primero; `saldo` de cada fila acumulado en orden cronológico. */
  filas: FilaBalanceIibb[];
  /** Saldo acumulado de los movimientos anteriores al rango, cuando el filtro tiene año. */
  saldoInicial: number;
  totalDebito: number;
  saldoFinal: number;
  /** Años del libro, del más reciente al más antiguo (incluye el año calendario actual). */
  anios: number[];
  /** `null` = ese filtro no está aplicado. */
  filtros: { mes: number | null; anio: number | null };
}

function etiquetaMovimiento(origen: OrigenBalIibb, debito: number): string {
  if (origen === "AJUSTE") return "AJUSTE";
  if (origen === "PAGO_ARCA") return "PAGO ARCA";
  return debito < 0 ? "NOTA CREDITO" : "VENTA";
}

function parseMesFiltroBalIibb(raw: string | undefined): number | null {
  if (!raw) return null;
  const n = Number(raw);
  return Number.isInteger(n) && n >= 1 && n <= 12 ? n : null;
}

function parseAnioFiltroBalIibb(raw: string | undefined): number | null {
  if (!raw) return null;
  const n = Number(raw);
  return Number.isInteger(n) && n >= 1900 && n <= 2200 ? n : null;
}

function aniosFiltroBalIibb(minFecha: Date | null, maxFecha: Date | null, actualAnio: number): number[] {
  const min = minFecha ? minFecha.getUTCFullYear() : actualAnio;
  const maxData = maxFecha ? maxFecha.getUTCFullYear() : actualAnio;
  const hasta = Math.max(min, maxData, actualAnio);
  const desde = Math.min(min, maxData, actualAnio);
  const out: number[] = [];
  for (let anio = hasta; anio >= desde; anio -= 1) out.push(anio);
  return out;
}

function whereFechaBalIibb(
  mes: number | null,
  anio: number | null,
  anios: number[]
): Prisma.BalIibbWhereInput {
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

function inicioFiltroBalIibb(mes: number | null, anio: number | null): Date | null {
  if (anio == null) return null;
  if (mes != null) return rangoFechaPeriodoCx({ mes, anio }).gte;
  return new Date(Date.UTC(anio, 0, 1));
}

export async function listarBalanceIibbData(raw: {
  mes?: string;
  anio?: string;
}): Promise<BalanceIibbData> {
  const parsed = balIibbParamsSchema.safeParse(raw);
  const mes = parseMesFiltroBalIibb(parsed.success ? parsed.data.mes : undefined);
  const anio = parseAnioFiltroBalIibb(parsed.success ? parsed.data.anio : undefined);
  const actual = mesAnioCalendarioArgentina();
  const agg = await prisma.balIibb.aggregate({ _min: { fecha: true }, _max: { fecha: true } });
  const anios = aniosFiltroBalIibb(agg._min.fecha, agg._max.fecha, actual.anio);
  const inicio = inicioFiltroBalIibb(mes, anio);

  const [anteriores, rows] = await Promise.all([
    inicio
      ? prisma.balIibb.aggregate({ where: { fecha: { lt: inicio } }, _sum: { debito: true } })
      : Promise.resolve({ _sum: { debito: null } }),
    prisma.balIibb.findMany({
      where: whereFechaBalIibb(mes, anio, anios),
      orderBy: [{ fecha: "asc" }, { createdAt: "asc" }, { id: "asc" }],
      select: { id: true, origen: true, fecha: true, descripcion: true, debito: true, comprobanteVtaId: true },
    }),
  ]);

  const saldoInicial = Number(anteriores._sum.debito ?? 0);
  let saldo = 0;
  let totalDebito = 0;
  const filas = rows.map((r) => {
    const debito = Number(r.debito);
    totalDebito += debito;
    saldo += debito;
    return {
      id: r.id,
      fechaIso: isoYmdFromPrismaDateOnly(r.fecha),
      movimiento: etiquetaMovimiento(r.origen, debito),
      esAjuste: r.origen === "AJUSTE",
      descripcion: r.descripcion,
      debito,
      saldo,
      comprobanteVtaId: r.comprobanteVtaId,
    };
  });

  return {
    filas: filas.reverse(),
    saldoInicial,
    totalDebito,
    saldoFinal: saldo,
    anios,
    filtros: { mes, anio },
  };
}

export interface FilaSaldoMensualBalIibb {
  /** `YYYY-MM`. */
  periodo: string;
  /** `ENERO - 2026`. */
  etiqueta: string;
  debito: number;
  /** Suma del débito de ese mes. */
  saldo: number;
  /** Saldo arrastrado al cierre del mes (incluye los meses anteriores). */
  saldoAcumulado: number;
}

/**
 * Un renglón por mes que tiene movimientos, del más reciente al más antiguo.
 * El acumulado se calcula en orden cronológico. IIBB no tiene crédito: el saldo del mes es el débito.
 */
export async function listarSaldosMensualesBalIibb(): Promise<FilaSaldoMensualBalIibb[]> {
  const rows = await prisma.balIibb.findMany({
    orderBy: [{ fecha: "asc" }, { createdAt: "asc" }, { id: "asc" }],
    select: { fecha: true, debito: true },
  });

  const porMes = new Map<string, number>();
  for (const row of rows) {
    const periodo = isoYmdFromPrismaDateOnly(row.fecha).slice(0, 7);
    porMes.set(periodo, (porMes.get(periodo) ?? 0) + Number(row.debito));
  }

  let saldoAcumulado = 0;
  const filas: FilaSaldoMensualBalIibb[] = [];
  for (const [periodo, debito] of porMes) {
    const mes = Number(periodo.slice(5, 7));
    const anio = Number(periodo.slice(0, 4));
    saldoAcumulado += debito;
    filas.push({
      periodo,
      etiqueta: `${etiquetaMesEstPorProd(mes).toLocaleUpperCase("es-AR")} - ${anio}`,
      debito,
      saldo: debito,
      saldoAcumulado,
    });
  }
  return filas.reverse();
}

/** AJUSTE SALDO: fila manual (sin origen) en DÉBITO; RESTA se guarda en negativo. */
export async function crearAjusteBalIibb(
  input: CrearAjusteBalIibbInput
): Promise<ServiceResult<{ id: string }>> {
  const fecha = prismaDateOnlyFromIsoYmd(input.fechaIso);
  if (!fecha) return { success: false, error: "Fecha inválida." };
  const row = await prisma.balIibb.create({
    data: {
      origen: "AJUSTE",
      fecha,
      descripcion: "",
      debito: new Prisma.Decimal(input.sentido === "RESTA" ? -input.monto : input.monto),
    },
    select: { id: true },
  });
  return { success: true, data: { id: row.id } };
}

/**
 * Lleva el saldo acumulado al cierre del mes al saldo real.
 * La diferencia queda como AJUSTE el último día, en débito (negativo si hay que bajar).
 */
export async function ajustarSaldoBalIibb(
  input: AjustarSaldoBalIibbInput
): Promise<ServiceResult<{ id: string }>> {
  const fechaIso = ultimoDiaMesIso(input.anio, input.mes);
  const fecha = prismaDateOnlyFromIsoYmd(fechaIso);
  if (!fecha) return { success: false, error: "Fecha inválida." };
  const finExclusivo =
    input.mes === 12
      ? new Date(Date.UTC(input.anio + 1, 0, 1))
      : new Date(Date.UTC(input.anio, input.mes, 1));
  const sumas = await prisma.balIibb.aggregate({
    where: { fecha: { lt: finExclusivo } },
    _sum: { debito: true },
  });
  const saldoSistema = new Prisma.Decimal(sumas._sum.debito ?? 0);
  const delta = new Prisma.Decimal(input.saldoReal).minus(saldoSistema);
  if (delta.isZero()) {
    return { success: false, error: "El saldo del sistema ya coincide con el saldo real." };
  }
  const row = await prisma.balIibb.create({
    data: {
      origen: "AJUSTE",
      fecha,
      descripcion: "",
      debito: delta,
    },
    select: { id: true },
  });
  return { success: true, data: { id: row.id } };
}

/** Egreso de la caja y débito negativo de IIBB en la misma fecha. El movimiento del libro es PAGO ARCA. */
export async function registrarPagoIibbArca(
  input: RegistrarPagoIibbArcaInput & { personalId: number }
): Promise<ServiceResult<{ id: string }>> {
  const fecha = prismaDateOnlyFromIsoYmd(input.fechaIso);
  if (!fecha) return { success: false, error: "Fecha inválida." };
  const caja = await prisma.cajaTesoreria.findUnique({
    where: { id: input.cajaId },
    select: { id: true, sucursalId: true, tipoValor: true },
  });
  if (!caja) return { success: false, error: "Caja inválida." };
  if (caja.tipoValor === "CHEQUE") {
    return { success: false, error: "No se paga IIBB desde una caja de cheques." };
  }
  const saldoCaja = (await saldosPorCajaDesdeMovimientos([caja.id])).get(caja.id) ?? 0;
  if (input.monto > saldoCaja) {
    return {
      success: false,
      error: `El monto supera el disponible de la caja ($${saldoCaja.toLocaleString("es-AR")}).`,
    };
  }
  const sucursal = await sucursalIdMovimientoOperador(input.personalId, caja.sucursalId);
  if (!sucursal.success) return sucursal;

  const id = await prisma.$transaction(async (tx) => {
    const movimiento = await tx.tesoreriaMovimiento.create({
      data: {
        cajaId: caja.id,
        tipoMovimiento: "EGRESO",
        catMovimiento: "PAGO_IIBB",
        monto: input.monto,
        montoAcreditado: input.monto,
        fechaRegistro: fecha,
        fechaAcreditacion: fecha,
        observacion: "PAGO IIBB ARCA",
        sucursalId: sucursal.data,
        personalId: input.personalId,
      },
      select: { id: true },
    });
    const fila = await tx.balIibb.create({
      data: {
        origen: "PAGO_ARCA",
        fecha,
        descripcion: "",
        debito: new Prisma.Decimal(-input.monto),
        tesoreriaMovimientoId: movimiento.id,
      },
      select: { id: true },
    });
    return fila.id;
  });
  return { success: true, data: { id } };
}

/** Borra un AJUSTE; las filas de venta no se borran a mano. */
export async function eliminarAjusteBalIibb(id: string): Promise<ServiceResult<void>> {
  const { count } = await prisma.balIibb.deleteMany({ where: { id, origen: "AJUSTE" } });
  if (count === 0) return { success: false, error: "El ajuste no existe o ya se borró." };
  return { success: true, data: undefined };
}
