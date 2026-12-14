import { prisma } from "@/lib/prisma";
import type { EstVtasProductoItem, EstVtasVentaItem } from "@/lib/estVtasTypes";
import {
  nombresCatalogoProdPropio,
  SELECT_NOMBRES_CATALOGO_PROD_PROPIO,
} from "@/services/prodPropiosCatalogos.service";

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
 * Factor para **SUMA DE UNIDADES**, desde la presentación de `prod_lista`:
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
 * Marca, rubro, subrubro, color, terminación y presentación salen de `prod_lista`.
 */
export async function listarProductosEstVtas(): Promise<EstVtasProductoItem[]> {
  try {
    const rows = await prisma.prodPropio.findMany({
      select: {
        codTienda: true,
        descripcionTienda: true,
        terminacion: true,
        ...SELECT_NOMBRES_CATALOGO_PROD_PROPIO,
        color: { select: { nombre: true } },
        presentacion: {
          select: {
            texto: true,
            presentacionNumerica: true,
            conversionAUnidadPresentacion: true,
            conversionAUnidadId: true,
            unidadMedida: { select: { suma: true } },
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
      const nombres = nombresCatalogoProdPropio(r);
      return {
        codTienda: r.codTienda,
        descripcionTienda,
        marca: upperOrEmpty(nombres.marca),
        rubro: upperOrEmpty(nombres.rubro),
        subRubro: upperOrEmpty(nombres.subRubro),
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

/**
 * Unidades vendidas por sucursal y periodo.
 * La tabla `est_por_prod` se eliminó con Carga de Datos: el dashboard queda sin series.
 */
export async function listarVentasEstVtas(): Promise<EstVtasVentaItem[]> {
  return [];
}
