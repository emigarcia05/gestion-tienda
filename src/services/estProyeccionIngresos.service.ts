/**
 * Base de INGRESOS y M.C. en Proyecciones.
 * PX actual de la lista 1 - GENERAL (marcación vigente × costo vigente).
 * M.C. POND. PROM. sale de `fin_ana_mc_marcacion` por el PORC. UTILIDAD de esa lista.
 * El mix es la participación en pesos cobrados del mes en curso (hasta hoy)
 * y de los dos meses anteriores completos, la misma canasta que Vtas, Ptos y Cobros. El descuento de cada forma es el
 * actual de `margen_contribucion_desc` (negativo baja el precio).
 */
import { esFacturaTipo, esFacturaTipoNotaCredito } from "@/lib/factura";
import {
  BASE_INGRESOS_PROYECCION_VACIA,
  CUOTA_SIN_FORMA_PROYECCION,
  marcacionDePorcUtilidadProyeccion,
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
import { listarAjustesMargenContribucion } from "@/services/margenContribucionDesc.service";
import { repartirNetoEnFormasPago } from "@/services/estVtasIva.service";
import { VENTAS_MENSUALES_DESDE_ISO } from "@/services/ventasMensuales.service";

const TIPOS_VENTA = [
  "factura_fiscal",
  "factura_no_fiscal",
  "nota_credito_fiscal",
  "nota_credito_no_fiscal",
] as const;

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

function isoInicio(anio: number, mes: number): string {
  return `${anio}-${pad2(mes)}-01`;
}

function redondear(monto: number): number {
  return Math.round(monto * 100) / 100;
}

async function mapPxYMcListaGeneral(): Promise<{
  pxPorCod: Record<string, number>;
  mcPondPromPorCod: Record<string, number>;
}> {
  const listas = await prisma.prodPropioListaPrecioNombre.findMany({
    select: { idLista: true, nombreLista: true },
  });
  const idLista = encontrarIdListaGeneralPxListas(listas);
  if (idLista == null) return { pxPorCod: {}, mcPondPromPorCod: {} };

  const [precios, costos, marcaciones] = await Promise.all([
    prisma.prodPropioListaPrecio.findMany({
      where: { idLista },
      select: { codTienda: true, precio: true, porcUtilidad: true },
    }),
    mapCostoCompraPorCodTienda(),
    prisma.finAnaMcMarcacion.findMany({
      select: { marcacion: true, mcPondProm: true },
    }),
  ]);

  const mcPorMarcacion = new Map<number, number>();
  for (const fila of marcaciones) {
    if (fila.mcPondProm == null) continue;
    const mc = Number(fila.mcPondProm);
    if (!Number.isFinite(mc)) continue;
    mcPorMarcacion.set(fila.marcacion, mc);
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

async function descuentosActualesPorForma(): Promise<DescuentoActualFormaProyeccion[]> {
  const [filas, ajustes] = await Promise.all([
    listarFinAnaCosFina(),
    listarAjustesMargenContribucion(),
  ]);
  const grupos = new Map<string, { formaId: string; cuotaId: string; descuentos: number[] }>();
  for (const fila of filas) {
    if (!fila.habilitado) continue;
    const cuotaId = fila.cuotaId ?? CUOTA_SIN_FORMA_PROYECCION;
    const key = `${fila.pagoId}|${cuotaId}`;
    const grupo = grupos.get(key) ?? { formaId: fila.pagoId, cuotaId, descuentos: [] };
    grupo.descuentos.push(ajustes.descuentos[fila.id] ?? 0);
    grupos.set(key, grupo);
  }
  return [...grupos.values()].map((grupo) => {
    const suma = grupo.descuentos.reduce((acc, n) => acc + n, 0);
    const promedio = grupo.descuentos.length > 0 ? suma / grupo.descuentos.length : 0;
    return {
      formaId: grupo.formaId,
      cuotaId: grupo.cuotaId,
      descuentoPct: promedio,
    };
  });
}

async function formasDeLaBase(hoy: {
  mes: number;
  anio: number;
  dia: number;
}): Promise<FormaMesIngresoProyeccion[]> {
  const tramos = tramosBaseProyeccion(hoy);
  const curso = tramos[0];
  const antiguo = tramos[tramos.length - 1];
  if (!curso || !antiguo) return [];

  const desdeIso =
    isoInicio(antiguo.anio, antiguo.mes) < VENTAS_MENSUALES_DESDE_ISO
      ? VENTAS_MENSUALES_DESDE_ISO
      : isoInicio(antiguo.anio, antiguo.mes);
  const hastaIso = `${curso.anio}-${pad2(curso.mes)}-${pad2(curso.diaHasta)}`;
  const desde = prismaDateOnlyFromIsoYmd(desdeIso);
  const hasta = prismaDateOnlyFromIsoYmd(hastaIso);
  if (!desde || !hasta) return [];

  const rows = await prisma.comprobanteVta.findMany({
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
          pago: { select: { nombre: true, habilitada: true } },
          cuotaId: true,
          cuota: { select: { cuotas: true } },
        },
      },
    },
  });

  const porClave = new Map<string, FormaMesIngresoProyeccion>();
  for (const row of rows) {
    if (!esFacturaTipo(row.tipoComprobante)) continue;
    const tipoComprobante = row.tipoComprobante;
    const signo = esFacturaTipoNotaCredito(tipoComprobante) ? -1 : 1;
    const neto = redondear(signo * Number(row.impTotal) * Number(row.cotizacion));
    const partes = repartirNetoEnFormasPago(
      neto,
      row.movimientosCobro.map((mov) => ({
        monto: Number(mov.monto),
        pagoId: mov.pagoId,
        pago: mov.pago,
        cuotaId: mov.cuotaId,
        cuota: mov.cuota,
      }))
    );
    if (partes.length === 0) continue;
    const anio = row.fecha.getUTCFullYear();
    const mes = row.fecha.getUTCMonth() + 1;
    for (const parte of partes) {
      if (!(parte.monto > 0)) continue;
      const cuotaId = parte.cuota.id;
      const key = `${anio}|${mes}|${parte.forma.id}|${cuotaId}`;
      const prev = porClave.get(key);
      porClave.set(key, {
        anio,
        mes,
        formaId: parte.forma.id,
        cuotaId,
        monto: redondear((prev?.monto ?? 0) + parte.monto),
      });
    }
  }
  return [...porClave.values()];
}

/** PX actual, M.C. promedio de la marcación, descuentos actuales y mix de la base. */
export async function listarBaseIngresosProyeccion(hoy: {
  mes: number;
  anio: number;
  dia: number;
}): Promise<BaseIngresosProyeccion> {
  try {
    const [pxYMc, descuentosActuales, formas] = await Promise.all([
      mapPxYMcListaGeneral(),
      descuentosActualesPorForma(),
      formasDeLaBase(hoy),
    ]);
    return {
      pxPorCod: pxYMc.pxPorCod,
      mcPondPromPorCod: pxYMc.mcPondPromPorCod,
      descuentosActuales,
      formas,
    };
  } catch {
    return BASE_INGRESOS_PROYECCION_VACIA;
  }
}
