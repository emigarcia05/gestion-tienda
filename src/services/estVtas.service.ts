import { cantidadDesdePrisma, redondearCantidadUnDecimal } from "@/lib/cantidadUnDecimal";
import { esFacturaTipo, esFacturaTipoNotaCredito } from "@/lib/factura";
import type { EstVtasProductoItem, EstVtasVentaItem } from "@/lib/estVtasTypes";
import { prismaDateOnlyFromIsoYmd } from "@/lib/fechaArgentina";
import { prisma } from "@/lib/prisma";
import {
  nombresCatalogoProdPropio,
  SELECT_NOMBRES_CATALOGO_PROD_PROPIO,
} from "@/services/prodPropiosCatalogos.service";
import {
  mapaSucursalIdPorCodigo,
  SELECT_SUCURSAL_VENTA,
  sucursalIdDeVenta,
  VENTAS_MENSUALES_DESDE_ISO,
} from "@/services/ventasMensuales.service";

function upperOrEmpty(value: string | null | undefined): string {
  return (value ?? "").trim().toLocaleUpperCase("es-AR");
}

type PresentacionVinculada = {
  texto: string;
  presentacionNumerica: { toString(): string };
  conversionAUnidadPresentacion: { toString(): string } | null;
  conversionAUnidadId: string | null;
  unidadMedida: { suma: boolean };
};

/**
 * Factor para el tipo **UN. MEDIDA**, desde la presentación de `prod_lista`:
 * 1) si hay conversión a unidad → `conversion_a_unidad_presentacion`
 * 2) si no, y la unidad medida tiene `suma` → `presentacion_numerica`
 * 3) si no → 1
 */
function factorSumaDesdePresentacion(presentacion: PresentacionVinculada | null): number {
  if (!presentacion) return 1;
  if (
    presentacion.conversionAUnidadPresentacion != null &&
    presentacion.conversionAUnidadId != null
  ) {
    return Number(presentacion.conversionAUnidadPresentacion);
  }
  if (presentacion.unidadMedida.suma) {
    return Number(presentacion.presentacionNumerica);
  }
  return 1;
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
            unidadMedida: { select: { unidad: true, suma: true } },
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
        factorSuma: factorSumaDesdePresentacion(r.presentacion),
      };
    });
  } catch (e: unknown) {
    console.error("[estVtas.service] listarProductosEstVtas:", e);
    return [];
  }
}

const TIPOS_VENTA = [
  "factura_fiscal",
  "factura_no_fiscal",
  "nota_credito_fiscal",
  "nota_credito_no_fiscal",
] as const;

/**
 * Unidades vendidas por sucursal, día y producto.
 * Suma `cantidad` de las líneas de comprobantes autorizados (factura y NC, fiscal o no).
 * La NC resta. Misma canasta y piso de fecha que las ventas del balance.
 */
export async function listarVentasEstVtas(): Promise<EstVtasVentaItem[]> {
  const desde = prismaDateOnlyFromIsoYmd(VENTAS_MENSUALES_DESDE_ISO);
  if (!desde) return [];

  try {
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
          items: { select: { codTienda: true, cantidad: true } },
          ...SELECT_SUCURSAL_VENTA,
        },
      }),
      mapaSucursalIdPorCodigo(),
    ]);

    const porClave = new Map<string, EstVtasVentaItem>();
    for (const row of rows) {
      if (!esFacturaTipo(row.tipoComprobante)) continue;
      const sucursalId = sucursalIdDeVenta(row, sucursalIdPorCodigo);
      if (!sucursalId) continue;
      const signo = esFacturaTipoNotaCredito(row.tipoComprobante) ? -1 : 1;
      const anio = row.fecha.getUTCFullYear();
      const mes = row.fecha.getUTCMonth() + 1;
      const dia = row.fecha.getUTCDate();
      const diaUtc = row.fecha.getUTCDay();
      const diaSemana = diaUtc === 0 ? 7 : diaUtc;
      for (const item of row.items) {
        const codTienda = item.codTienda.trim();
        if (codTienda === "") continue;
        const aporte = signo * cantidadDesdePrisma(item.cantidad);
        if (aporte === 0) continue;
        const clave = `${sucursalId}|${anio}|${mes}|${dia}|${codTienda}`;
        const actual = porClave.get(clave) ?? {
          sucursalId,
          mes,
          anio,
          dia,
          diaSemana,
          codTienda,
          vtasEnUn: 0,
        };
        actual.vtasEnUn += aporte;
        porClave.set(clave, actual);
      }
    }

    return [...porClave.values()]
      .map((fila) => ({
        ...fila,
        vtasEnUn: redondearCantidadUnDecimal(fila.vtasEnUn),
      }))
      .filter((fila) => fila.vtasEnUn !== 0);
  } catch (e: unknown) {
    console.error("[estVtas.service] listarVentasEstVtas:", e);
    return [];
  }
}
