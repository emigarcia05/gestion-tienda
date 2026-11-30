import { prisma } from "@/lib/prisma";
import type { EstVtasProductoItem, EstVtasVentaItem } from "@/lib/estVtasTypes";
import { matchColoresEnDescripcion } from "@/lib/estPorProdColores";
import {
  etiquetaPresentacionMedida,
  matchPresentacionEnDescripcion,
} from "@/lib/estPorProdPresentacion";
import { matchTerminacionesEnDescripcion } from "@/lib/estPorProdTerminacion";
import { listarEstPorProdColores } from "@/services/estPorProdColores.service";
import {
  nombresCatalogoProdPropio,
  SELECT_NOMBRES_CATALOGO_PROD_PROPIO,
} from "@/services/prodPropiosCatalogos.service";
import { listarEstPorProdPresentaciones } from "@/services/estPorProdPresentacion.service";
import { listarEstPorProdTerminaciones } from "@/services/estPorProdTerminacion.service";

function upperOrEmpty(value: string | null | undefined): string {
  return (value ?? "").trim().toLocaleUpperCase("es-AR");
}

/**
 * Factor para **SUMA DE UNIDADES**:
 * 1) si hay conversión a unidad → `conversion_a_unidad_presentacion`
 * 2) si no, y la unidad medida tiene `suma` → `presentacion_numerica`
 * 3) si no → 1
 */
function factorSumaDesdePresentacion(
  presentacion: ReturnType<typeof matchPresentacionEnDescripcion>
): number {
  if (!presentacion) return 1;
  if (
    presentacion.conversionAUnidadPresentacion != null &&
    presentacion.conversionAUnidad != null
  ) {
    return presentacion.conversionAUnidadPresentacion;
  }
  if (presentacion.unidadMedida.suma) {
    return presentacion.presentacionNumerica;
  }
  return 1;
}

/** Productos tienda con atributos de categorización + `factorSuma` para el dashboard. */
export async function listarProductosEstVtas(): Promise<EstVtasProductoItem[]> {
  try {
    const [rows, colores, presentaciones, terminaciones] = await Promise.all([
      prisma.prodPropio.findMany({
        select: {
          codTienda: true,
          descripcionTienda: true,
          ...SELECT_NOMBRES_CATALOGO_PROD_PROPIO,
        },
        orderBy: [{ descripcionTienda: "asc" }, { codTienda: "asc" }],
      }),
      listarEstPorProdColores(),
      listarEstPorProdPresentaciones(),
      listarEstPorProdTerminaciones(),
    ]);

    return rows.map((r) => {
      const descripcionTienda = (r.descripcionTienda ?? "").trim();
      const matchedColores = matchColoresEnDescripcion(descripcionTienda, colores);
      const coloresNombres = matchedColores.map((c) => c.nombre);
      const matchedTerm = matchTerminacionesEnDescripcion(
        descripcionTienda,
        terminaciones
      );
      const terminacionesNombres = matchedTerm.map((t) => t.terminacion);
      const matchedPresentacion = matchPresentacionEnDescripcion(
        descripcionTienda,
        presentaciones
      );
      const nombres = nombresCatalogoProdPropio(r);
      return {
        codTienda: r.codTienda,
        descripcionTienda,
        marca: upperOrEmpty(nombres.marca),
        rubro: upperOrEmpty(nombres.rubro),
        subRubro: upperOrEmpty(nombres.subRubro),
        colores: coloresNombres,
        colorEtiqueta: coloresNombres.join(" · "),
        terminaciones: terminacionesNombres,
        terminacionEtiqueta: terminacionesNombres.join(" · "),
        presentacionEtiqueta: matchedPresentacion
          ? etiquetaPresentacionMedida(matchedPresentacion)
          : "",
        factorSuma: factorSumaDesdePresentacion(matchedPresentacion),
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
