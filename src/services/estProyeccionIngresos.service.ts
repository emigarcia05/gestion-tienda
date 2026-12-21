/**
 * Base de INGRESOS y M.C. en Proyecciones.
 * PX actual de la lista 1 - GENERAL (marcación vigente × costo vigente).
 * Ingresos y M.C. usan la misma mezcla: pesos netos cobrados en la base,
 * por columna forma × entidad × cuota. El descuento es el actual de esa columna.
 * El mix con IVA / sin IVA sale de las ventas netas de esa misma base.
 */
import {
  esCobroNotaCreditoNombre,
  esFacturaTipo,
  esFacturaTipoFiscal,
  esFacturaTipoNotaCredito,
} from "@/lib/factura";
import {
  MC_GRAFICO_PORC_UTILIDAD_MAX,
  MC_GRAFICO_PORC_UTILIDAD_MIN,
  mcPondPromedioDeMarcacion,
} from "@/lib/finAnaMargenContribucion";
import {
  filasHabilitadasColumnasMargenContribucion,
  todasLasColumnasMargenContribucion,
} from "@/lib/finAnaMcColumnas";
import { resolverParametrosFormulaMargenContribucion } from "@/lib/finAnaMcFormulas";
import {
  BASE_INGRESOS_PROYECCION_VACIA,
  marcacionDePorcUtilidadProyeccion,
  pesosNetosPorColumnaIngresos,
  type BaseIngresosProyeccion,
  type DescuentoActualFormaProyeccion,
  type FormaMesIngresoProyeccion,
} from "@/lib/estProyeccionIngresos";
import { tramosBaseProyeccion } from "@/lib/estProyecciones";
import { prismaDateOnlyFromIsoYmd } from "@/lib/fechaArgentina";
import { prisma } from "@/lib/prisma";
import { encontrarIdListaGeneralPxListas } from "@/lib/pxListasPreciosCategoria";
import { pxVentaVigente } from "@/lib/pxListasPreciosCelda";
import { mapCostoCompraPorCodTienda } from "@/services/costoListaTienda.service";
import { listarFinAnaCosFina } from "@/services/finAnaCosFina.service";
import { listarFormulasMargenContribucion } from "@/services/finAnaMcFormulas.service";
import { listarAjustesMargenContribucion } from "@/services/margenContribucionDesc.service";
import { VENTAS_MENSUALES_DESDE_ISO } from "@/services/ventasMensuales.service";

const TIPOS_VENTA = [
  "factura_fiscal",
  "factura_no_fiscal",
  "nota_credito_fiscal",
  "nota_credito_no_fiscal",
] as const;

type ColumnaHabilitada = {
  id: string;
  pagoId: string;
  terminalId: string | null;
  cuotaId: string | null;
};

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

function isoInicio(anio: number, mes: number): string {
  return `${anio}-${pad2(mes)}-01`;
}

function redondear(monto: number): number {
  return Math.round(monto * 100) / 100;
}

function claveColumna(
  pagoId: string,
  terminalId: string | null,
  cuotaId: string | null
): string {
  return `${pagoId}|${terminalId ?? ""}|${cuotaId ?? ""}`;
}

type MovimientoCobroBase = {
  monto: number;
  pagoId: string | null;
  entidadId: string | null;
  cuotaId: string | null;
  cxFinId: string | null;
  pago: { nombre: string; habilitada: boolean } | null;
};

/**
 * Reparte el neto entre cobros de formas activas, igual que Vtas, Ptos y Cobros.
 * Conserva el movimiento para ubicar la columna forma × entidad × cuota.
 */
function repartirNetoConMovimiento(
  neto: number,
  movimientos: readonly MovimientoCobroBase[]
): { mov: MovimientoCobroBase; monto: number }[] {
  if (Math.abs(neto) < 0.005) return [];
  const signo = neto < 0 ? -1 : 1;
  let restante = Math.abs(neto);
  const partes: { mov: MovimientoCobroBase; monto: number }[] = [];
  for (const mov of movimientos) {
    if (restante <= 0.004 || !(mov.monto > 0)) continue;
    const toma = Math.min(restante, mov.monto);
    restante -= toma;
    const nombre = mov.pago?.nombre.trim();
    if (!mov.pagoId || !nombre || !mov.pago?.habilitada) continue;
    if (esCobroNotaCreditoNombre(nombre)) continue;
    partes.push({ mov, monto: redondear(signo * toma) });
  }
  return partes.filter((parte) => parte.monto !== 0);
}

function resolverCxFinId(
  mov: {
    cxFinId: string | null;
    pagoId: string | null;
    entidadId: string | null;
    cuotaId: string | null;
  },
  porId: ReadonlySet<string>,
  porClave: ReadonlyMap<string, string>
): string | null {
  if (mov.cxFinId && porId.has(mov.cxFinId)) return mov.cxFinId;
  if (!mov.pagoId) return null;
  return porClave.get(claveColumna(mov.pagoId, mov.entidadId, mov.cuotaId)) ?? null;
}

async function columnasHabilitadas(): Promise<{
  columnas: ColumnaHabilitada[];
  filasMc: Awaited<ReturnType<typeof listarFinAnaCosFina>>;
}> {
  const filasMc = await listarFinAnaCosFina();
  const columnas = filasMc
    .filter((fila) => fila.habilitado)
    .map((fila) => ({
      id: fila.id,
      pagoId: fila.pagoId,
      terminalId: fila.terminalId,
      cuotaId: fila.cuotaId,
    }));
  return { columnas, filasMc };
}

async function descuentosActualesPorColumna(
  columnas: readonly ColumnaHabilitada[]
): Promise<DescuentoActualFormaProyeccion[]> {
  const ajustes = await listarAjustesMargenContribucion();
  return columnas.map((columna) => ({
    cxFinId: columna.id,
    descuentoPct: ajustes.descuentos[columna.id] ?? 0,
  }));
}

async function ventasDeLaBase(hoy: {
  mes: number;
  anio: number;
  dia: number;
}): Promise<{
  formas: FormaMesIngresoProyeccion[];
  netoConIva: number;
  netoSinIva: number;
}> {
  const tramos = tramosBaseProyeccion(hoy);
  if (tramos.length === 0) return { formas: [], netoConIva: 0, netoSinIva: 0 };
  let curso = tramos[0]!;
  let antiguo = tramos[0]!;
  for (const tramo of tramos) {
    if (tramo.anio > curso.anio || (tramo.anio === curso.anio && tramo.mes > curso.mes)) {
      curso = tramo;
    }
    if (tramo.anio < antiguo.anio || (tramo.anio === antiguo.anio && tramo.mes < antiguo.mes)) {
      antiguo = tramo;
    }
  }

  const desdeIso =
    isoInicio(antiguo.anio, antiguo.mes) < VENTAS_MENSUALES_DESDE_ISO
      ? VENTAS_MENSUALES_DESDE_ISO
      : isoInicio(antiguo.anio, antiguo.mes);
  const hastaIso = `${curso.anio}-${pad2(curso.mes)}-${pad2(curso.diaHasta)}`;
  const desde = prismaDateOnlyFromIsoYmd(desdeIso);
  const hasta = prismaDateOnlyFromIsoYmd(hastaIso);
  if (!desde || !hasta) return { formas: [], netoConIva: 0, netoSinIva: 0 };

  const [{ columnas }, rows] = await Promise.all([
    columnasHabilitadas(),
    prisma.comprobanteVta.findMany({
      where: {
        tipoComprobante: { in: [...TIPOS_VENTA] },
        estado: "autorizado",
        fecha: { gte: desde, lte: hasta },
      },
      select: {
        fecha: true,
        tipoComprobante: true,
        impTotal: true,
        cotizacion: true,
        movimientosCobro: {
          where: { catMovimiento: { in: ["COBRO", "NOTA_CREDITO"] } },
          orderBy: [{ orden: "asc" }, { createdAt: "asc" }],
          select: {
            monto: true,
            pagoId: true,
            entidadId: true,
            cuotaId: true,
            cxFinId: true,
            pago: { select: { nombre: true, habilitada: true } },
          },
        },
      },
    }),
  ]);

  const porId = new Set(columnas.map((columna) => columna.id));
  const porClave = new Map<string, string>();
  for (const columna of columnas) {
    porClave.set(claveColumna(columna.pagoId, columna.terminalId, columna.cuotaId), columna.id);
  }

  const porClaveMes = new Map<string, FormaMesIngresoProyeccion>();
  let netoConIva = 0;
  let netoSinIva = 0;

  for (const row of rows) {
    if (!esFacturaTipo(row.tipoComprobante)) continue;
    const tipoComprobante = row.tipoComprobante;
    const signo = esFacturaTipoNotaCredito(tipoComprobante) ? -1 : 1;
    const neto = redondear(signo * Number(row.impTotal) * Number(row.cotizacion));
    if (esFacturaTipoFiscal(tipoComprobante)) netoConIva = redondear(netoConIva + neto);
    else netoSinIva = redondear(netoSinIva + neto);

    const partes = repartirNetoConMovimiento(
      neto,
      row.movimientosCobro.map((mov) => ({
        monto: Number(mov.monto),
        pagoId: mov.pagoId,
        entidadId: mov.entidadId,
        cuotaId: mov.cuotaId,
        cxFinId: mov.cxFinId,
        pago: mov.pago,
      }))
    );
    if (partes.length === 0) continue;

    const anio = row.fecha.getUTCFullYear();
    const mes = row.fecha.getUTCMonth() + 1;
    for (const parte of partes) {
      const cxFinId = resolverCxFinId(parte.mov, porId, porClave);
      if (!cxFinId) continue;
      const key = `${anio}|${mes}|${cxFinId}`;
      const prev = porClaveMes.get(key);
      porClaveMes.set(key, {
        anio,
        mes,
        cxFinId,
        monto: redondear((prev?.monto ?? 0) + parte.monto),
      });
    }
  }

  return {
    formas: [...porClaveMes.values()],
    netoConIva,
    netoSinIva,
  };
}

function participacionIvaDeLaBase(
  netoConIva: number,
  netoSinIva: number
): { participacionConIvaPct: number; participacionSinIvaPct: number } | null {
  const con = Math.max(0, netoConIva);
  const sin = Math.max(0, netoSinIva);
  const total = con + sin;
  if (!(total > 0)) return null;
  return {
    participacionConIvaPct: (con / total) * 100,
    participacionSinIvaPct: (sin / total) * 100,
  };
}

async function mapPxYMcListaGeneral(params: {
  pesosPorColumna: Readonly<Record<string, number>>;
  descuentos: readonly DescuentoActualFormaProyeccion[];
  participacionConIvaPct: number;
  participacionSinIvaPct: number;
  filasMc: Awaited<ReturnType<typeof listarFinAnaCosFina>>;
}): Promise<{
  pxPorCod: Record<string, number>;
  mcPondPromPorCod: Record<string, number>;
}> {
  const listas = await prisma.prodPropioListaPrecioNombre.findMany({
    select: { idLista: true, nombreLista: true },
  });
  const idLista = encontrarIdListaGeneralPxListas(listas);
  if (idLista == null) return { pxPorCod: {}, mcPondPromPorCod: {} };

  const [precios, costos, formulas] = await Promise.all([
    prisma.prodPropioListaPrecio.findMany({
      where: { idLista },
      select: { codTienda: true, precio: true, porcUtilidad: true },
    }),
    mapCostoCompraPorCodTienda(),
    listarFormulasMargenContribucion(),
  ]);

  const columnas = todasLasColumnasMargenContribucion(
    filasHabilitadasColumnasMargenContribucion(params.filasMc)
  );
  const formulaParams = resolverParametrosFormulaMargenContribucion(formulas);
  const descuentoPctPorColumna: Record<string, number> = {};
  for (const fila of params.descuentos) {
    descuentoPctPorColumna[fila.cxFinId] = fila.descuentoPct;
  }

  const mcPorMarcacion = new Map<number, number>();
  if (columnas.length > 0 && Object.keys(params.pesosPorColumna).length > 0) {
    for (
      let marcacion = MC_GRAFICO_PORC_UTILIDAD_MIN;
      marcacion <= MC_GRAFICO_PORC_UTILIDAD_MAX;
      marcacion += 1
    ) {
      const mc = mcPondPromedioDeMarcacion({
        porcUtilidadPct: marcacion,
        columnas,
        descuentoPctPorColumna,
        participacionPctPorColumna: params.pesosPorColumna,
        pxLista: formulaParams.pxListaCIva,
        formulas: formulaParams,
        participacionConIvaPct: params.participacionConIvaPct,
        participacionSinIvaPct: params.participacionSinIvaPct,
      });
      if (mc == null) continue;
      mcPorMarcacion.set(marcacion, mc);
    }
  }

  const pxPorCod: Record<string, number> = {};
  const mcPondPromPorCod: Record<string, number> = {};
  for (const row of precios) {
    const porcUtilidad = row.porcUtilidad == null ? null : Number(row.porcUtilidad);
    const px = pxVentaVigente(
      porcUtilidad,
      Number(row.precio),
      costos.get(row.codTienda) ?? 0
    );
    if (px != null && px > 0) pxPorCod[row.codTienda] = px;

    const marcacion = marcacionDePorcUtilidadProyeccion(porcUtilidad);
    if (marcacion == null) continue;
    const mc = mcPorMarcacion.get(marcacion);
    if (mc == null) continue;
    mcPondPromPorCod[row.codTienda] = mc;
  }
  return { pxPorCod, mcPondPromPorCod };
}

/** PX actual, M.C. con la mezcla cobrada, descuentos actuales y mix de la base. */
export async function listarBaseIngresosProyeccion(hoy: {
  mes: number;
  anio: number;
  dia: number;
}): Promise<BaseIngresosProyeccion> {
  try {
    const [{ columnas, filasMc }, ventas] = await Promise.all([
      columnasHabilitadas(),
      ventasDeLaBase(hoy),
    ]);
    const descuentosActuales = await descuentosActualesPorColumna(columnas);
    const periodos = tramosBaseProyeccion(hoy);
    const pesosPorColumna = pesosNetosPorColumnaIngresos({
      periodos,
      formas: ventas.formas,
    });
    const iva = participacionIvaDeLaBase(ventas.netoConIva, ventas.netoSinIva);
    const pxYMc = await mapPxYMcListaGeneral({
      pesosPorColumna,
      descuentos: descuentosActuales,
      participacionConIvaPct: iva?.participacionConIvaPct ?? 0,
      participacionSinIvaPct: iva?.participacionSinIvaPct ?? 0,
      filasMc,
    });
    return {
      pxPorCod: pxYMc.pxPorCod,
      mcPondPromPorCod: iva == null ? {} : pxYMc.mcPondPromPorCod,
      descuentosActuales,
      formas: ventas.formas,
    };
  } catch {
    return BASE_INGRESOS_PROYECCION_VACIA;
  }
}
