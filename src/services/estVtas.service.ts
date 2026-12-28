import { cantidadDesdePrisma, redondearCantidadUnDecimal } from "@/lib/cantidadUnDecimal";
import { esFacturaTipo, esFacturaTipoNotaCredito } from "@/lib/factura";
import type { SucursalEstOption } from "@/lib/estPorProdTypes";
import type { EstVtasProductoItem, EstVtasVentaItem } from "@/lib/estVtasTypes";
import { partesFechaUtcDateOnly, prismaDateOnlyFromIsoYmd } from "@/lib/fechaArgentina";
import { redondear2 } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { listarSucursalesParaEstPorProd } from "@/services/estPorProd.service";
import {
  nombresCatalogoProdPropio,
  SELECT_NOMBRES_CATALOGO_PROD_PROPIO,
} from "@/services/prodPropiosCatalogos.service";
import {
  mapaSucursalIdPorCodigo,
  SELECT_SUCURSAL_VENTA,
  sucursalIdDeVenta,
  TIPOS_VENTA,
  VENTAS_MENSUALES_DESDE_ISO,
} from "@/services/ventasMensuales.service";

function upperOrEmpty(value: string | null | undefined): string {
  return (value ?? "").trim().toLocaleUpperCase("es-AR");
}

const UNIDAD_LITROS = "LTS";

type PresentacionVinculada = {
  presentacionNumerica: { toString(): string };
  conversionAUnidadPresentacion: { toString(): string } | null;
  conversionAUnidadId: string | null;
  unidadMedida: { unidad: string };
  conversionAUnidad: { unidad: string } | null;
};

function esUnidadLitros(unidad: string | null | undefined): boolean {
  return upperOrEmpty(unidad) === UNIDAD_LITROS;
}

/**
 * Litros por unidad vendida. Entra si la presentación está en LTS
 * (`presentacion_numerica`) o si convierte a LTS (`conversion_a_unidad_presentacion`).
 */
function factorLitrosDesdePresentacion(presentacion: PresentacionVinculada | null): number | null {
  if (!presentacion) return null;
  if (esUnidadLitros(presentacion.unidadMedida.unidad)) {
    const litros = Number(presentacion.presentacionNumerica);
    return Number.isFinite(litros) && litros > 0 ? litros : 1;
  }
  if (
    presentacion.conversionAUnidad != null &&
    esUnidadLitros(presentacion.conversionAUnidad.unidad) &&
    presentacion.conversionAUnidadPresentacion != null
  ) {
    const litros = Number(presentacion.conversionAUnidadPresentacion);
    return Number.isFinite(litros) && litros > 0 ? litros : null;
  }
  return null;
}

/**
 * Productos tienda para los filtros de Vtas por Prod.
 * Rubro, subrubro, marca, línea, presentación, color, terminación y unidad de medida salen de `prod_lista`.
 */
export async function listarProductosEstVtas(): Promise<EstVtasProductoItem[]> {
  try {
    const rows = await prisma.prodPropio.findMany({
      select: {
        codTienda: true,
        descripcionTienda: true,
        terminacion: true,
        ...SELECT_NOMBRES_CATALOGO_PROD_PROPIO,
        marcaLinea: { select: { nombre: true } },
        color: { select: { nombre: true } },
        presentacion: {
          select: {
            texto: true,
            presentacionNumerica: true,
            conversionAUnidadPresentacion: true,
            conversionAUnidadId: true,
            unidadMedida: { select: { unidad: true } },
            conversionAUnidad: { select: { unidad: true } },
          },
        },
      },
      orderBy: [{ descripcionTienda: "asc" }, { codTienda: "asc" }],
    });

    return rows.map((r) => {
      const descripcionTienda = (r.descripcionTienda ?? "").trim();
      const color = upperOrEmpty(r.color?.nombre);
      const terminacion = r.terminacion ?? "";
      const presentacionEtiqueta = upperOrEmpty(r.presentacion?.texto);
      const unidadMedidaEtiqueta = upperOrEmpty(r.presentacion?.unidadMedida.unidad);
      const nombres = nombresCatalogoProdPropio(r);
      return {
        codTienda: r.codTienda,
        descripcionTienda,
        marca: upperOrEmpty(nombres.marca),
        linea: upperOrEmpty(r.marcaLinea?.nombre),
        rubro: upperOrEmpty(nombres.rubro),
        subRubro: upperOrEmpty(nombres.subRubro),
        unidadMedidaEtiqueta,
        colores: color === "" ? [] : [color],
        colorEtiqueta: color,
        terminaciones: terminacion === "" ? [] : [terminacion],
        terminacionEtiqueta: terminacion,
        presentacionEtiqueta,
        factorLitros: factorLitrosDesdePresentacion(r.presentacion),
      };
    });
  } catch (e: unknown) {
    console.error("[estVtas.service] listarProductosEstVtas:", e);
    return [];
  }
}

/** Ingreso sin IVA de la línea. El precio cobrado incluye IVA cuando la alícuota es mayor que 0. */
function ingresoSinIvaLinea(importe: number, alicuotaIva: number): number {
  if (!(alicuotaIva > 0)) return importe;
  return importe / (1 + alicuotaIva / 100);
}

/**
 * Unidades, pesos e M.C. registrados por sucursal, día y producto.
 * Suma `cantidad` e `importe × cotizacion` de las líneas de comprobantes autorizados
 * (factura y NC, fiscal o no). La NC resta. El M.C. resta el costo congelado
 * de `bal_cx_mercaderia`. Misma canasta y piso de fecha que las ventas del balance.
 */
export async function listarVentasEstVtas(): Promise<EstVtasVentaItem[]> {
  const desde = prismaDateOnlyFromIsoYmd(VENTAS_MENSUALES_DESDE_ISO);
  if (!desde) return [];

  try {
    const [rows, costos, sucursalIdPorCodigo] = await Promise.all([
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
          cotizacion: true,
          items: {
            select: { codTienda: true, cantidad: true, importe: true, alicuotaIva: true },
          },
          ...SELECT_SUCURSAL_VENTA,
        },
      }),
      prisma.balCxMercaderia.findMany({
        where: { fecha: { gte: desde } },
        select: {
          comprobanteVtaId: true,
          codItem: true,
          costoTotal: true,
          tipoMovimiento: true,
        },
      }),
      mapaSucursalIdPorCodigo(),
    ]);

    const costoPorComprobante = new Map<string, number>();
    for (const costo of costos) {
      const codTienda = costo.codItem.trim();
      if (codTienda === "") continue;
      const signoCosto = costo.tipoMovimiento === "INGRESO" ? -1 : 1;
      const claveCosto = `${costo.comprobanteVtaId}|${codTienda}`;
      costoPorComprobante.set(
        claveCosto,
        (costoPorComprobante.get(claveCosto) ?? 0) + signoCosto * Number(costo.costoTotal)
      );
    }

    const porClave = new Map<string, EstVtasVentaItem>();
    const sinIvaPorClave = new Map<string, number>();
    const costoPorClave = new Map<string, number>();
    for (const row of rows) {
      if (!esFacturaTipo(row.tipoComprobante)) continue;
      const sucursalId = sucursalIdDeVenta(row, sucursalIdPorCodigo);
      if (!sucursalId) continue;
      const signo = esFacturaTipoNotaCredito(row.tipoComprobante) ? -1 : 1;
      const cotizacion = Number(row.cotizacion);
      const { anio, mes, dia, diaSemana } = partesFechaUtcDateOnly(row.fecha);
      const codigos = new Set<string>();
      for (const item of row.items) {
        const codTienda = item.codTienda.trim();
        if (codTienda === "") continue;
        const unidades = signo * cantidadDesdePrisma(item.cantidad);
        const pesos = signo * Number(item.importe) * cotizacion;
        if (unidades === 0 && pesos === 0) continue;
        const clave = `${sucursalId}|${anio}|${mes}|${dia}|${codTienda}`;
        const actual = porClave.get(clave) ?? {
          sucursalId,
          mes,
          anio,
          dia,
          diaSemana,
          codTienda,
          vtasEnUn: 0,
          vtasEnPesos: 0,
          vtasEnMc: 0,
        };
        actual.vtasEnUn += unidades;
        actual.vtasEnPesos = (actual.vtasEnPesos ?? 0) + pesos;
        sinIvaPorClave.set(
          clave,
          (sinIvaPorClave.get(clave) ?? 0) +
            signo * ingresoSinIvaLinea(Number(item.importe), Number(item.alicuotaIva)) * cotizacion
        );
        porClave.set(clave, actual);
        codigos.add(codTienda);
      }
      for (const codTienda of codigos) {
        const clave = `${sucursalId}|${anio}|${mes}|${dia}|${codTienda}`;
        if (!porClave.has(clave)) continue;
        const costo = costoPorComprobante.get(`${row.id}|${codTienda}`) ?? 0;
        costoPorClave.set(clave, (costoPorClave.get(clave) ?? 0) + costo);
      }
    }

    return [...porClave.entries()]
      .map(([clave, fila]) => ({
        ...fila,
        vtasEnUn: redondearCantidadUnDecimal(fila.vtasEnUn),
        vtasEnPesos: redondear2(fila.vtasEnPesos ?? 0),
        vtasEnMc: redondear2((sinIvaPorClave.get(clave) ?? 0) - (costoPorClave.get(clave) ?? 0)),
      }))
      .filter(
        (fila) => fila.vtasEnUn !== 0 || (fila.vtasEnPesos ?? 0) !== 0 || (fila.vtasEnMc ?? 0) !== 0
      );
  } catch (e: unknown) {
    console.error("[estVtas.service] listarVentasEstVtas:", e);
    return [];
  }
}

/** Productos, ventas y sucursales de Vtas por Prod. y de Vtas & Proyecciones. */
export async function cargarDatosPantallaEstVtas(): Promise<{
  filas: EstVtasProductoItem[];
  ventas: EstVtasVentaItem[];
  sucursales: SucursalEstOption[];
}> {
  const [filas, ventas, sucursales] = await Promise.all([
    listarProductosEstVtas(),
    listarVentasEstVtas(),
    listarSucursalesParaEstPorProd(),
  ]);
  return { filas, ventas, sucursales };
}
