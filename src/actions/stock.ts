"use server";

import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { filtroTexto } from "@/lib/busqueda";
import { getRol } from "@/lib/sesion";
import { PERMISOS, puede } from "@/lib/permisos";
import { z } from "zod";
import { PAGE_SIZE } from "@/lib/pagination";
import { getControlStockParamsSchema } from "@/lib/validations/stock";
import { whereProdTiendaStockeable } from "@/services/prodTiendaStock.service";
import {
  listarNombresColoresProdPropios,
  listarNombresLineasProdPropios,
  listarNombresMarcasProdPropios,
  listarNombresRubrosProdPropios,
  listarNombresSubRubrosProdPropios,
  nombresCatalogoProdPropio,
  SELECT_NOMBRES_CATALOGO_PROD_PROPIO,
  whereCatalogoProdPropio,
} from "@/services/prodPropiosCatalogos.service";
import {
  buildMapSaldoStockPorSucursal,
  listarCodItemsSaldoNegativo,
  obtenerSucursalIdPorCodigo,
} from "@/services/stockMovimientos.service";

export type Sucursal = "guaymallen" | "maipu";

export interface ItemStock {
  /** `cod_tienda` (`prod_lista`); clave estable para tabla. */
  id: string;
  codItem: string;
  descripcion: string;
  marca: string | null;
  rubro: string | null;
  stock: number;
}

export interface ControlStockData {
  items: ItemStock[];
  total: number;
  totalPaginas: number;
  rubros: string[];
  subRubros: string[];
  marcas: string[];
  lineas: string[];
  colores: string[];
}

export interface GetControlStockParams {
  q?: string;
  rubro?: string;
  subRubro?: string;
  marca?: string;
  linea?: string;
  color?: string;
  soloNegativo?: boolean;
  pagina?: number;
}

const emptyControlStock: ControlStockData = {
  items: [],
  total: 0,
  totalPaginas: 0,
  rubros: [],
  subRubros: [],
  marcas: [],
  lineas: [],
  colores: [],
};

/**
 * Datos para Control Stock desde prod_lista.
 * STOCK: saldo de `stock_movimientos` (ingresos − egresos) por sucursal.
 * Requiere permiso PERMISOS.stock.acceso.
 */
export async function getControlStock(
  sucursal: Sucursal | null,
  params: GetControlStockParams = {}
): Promise<ControlStockData> {
  const rol = await getRol();
  if (!puede(rol, PERMISOS.stock.acceso)) {
    return emptyControlStock;
  }
  if (!sucursal) {
    return emptyControlStock;
  }
  if (!z.enum(["guaymallen", "maipu"]).safeParse(sucursal).success) {
    return emptyControlStock;
  }

  const parsedParams = getControlStockParamsSchema.safeParse(params);
  if (!parsedParams.success) {
    return emptyControlStock;
  }
  const {
    q = "",
    rubro = "",
    subRubro = "",
    marca = "",
    linea = "",
    color = "",
    soloNegativo = false,
    pagina: paginaNum = 1,
  } = parsedParams.data;
  const skip = (paginaNum - 1) * PAGE_SIZE;

  const textFilter = filtroTexto(q, ["descripcionTienda", "codTienda"]);

  let codsNegativos: string[] | null = null;

  type CatalogoStockDim = "rubro" | "subRubro" | "marca" | "linea" | "color";

  function baseWhere(exclude?: CatalogoStockDim): Prisma.ProdPropioWhereInput[] {
    const parts: Prisma.ProdPropioWhereInput[] = [whereProdTiendaStockeable()];
    if (codsNegativos) parts.push({ codTienda: { in: codsNegativos } });
    if (textFilter.AND?.length) parts.push(textFilter);
    parts.push(
      ...whereCatalogoProdPropio({
        rubro: exclude === "rubro" ? "" : rubro,
        subRubro: exclude === "subRubro" ? "" : subRubro,
        marca: exclude === "marca" ? "" : marca,
        linea: exclude === "linea" ? "" : linea,
        color: exclude === "color" ? "" : color,
      })
    );
    return parts;
  }

  try {
    if (soloNegativo) {
      const sucursalParaSaldo = await obtenerSucursalIdPorCodigo(sucursal);
      if (!sucursalParaSaldo) return emptyControlStock;
      codsNegativos = await listarCodItemsSaldoNegativo(sucursalParaSaldo);
    }

    const whereItems: Prisma.ProdPropioWhereInput =
      baseWhere().length > 0 ? { AND: baseWhere() } : {};

    const [rows, total, rubros, subRubros, marcas, lineas, colores] = await Promise.all([
      prisma.prodPropio.findMany({
        where: whereItems,
        orderBy: { descripcionTienda: "asc" },
        skip,
        take: PAGE_SIZE,
        select: {
          codTienda: true,
          descripcionTienda: true,
          ...SELECT_NOMBRES_CATALOGO_PROD_PROPIO,
        },
      }),
      prisma.prodPropio.count({ where: whereItems }),
      listarNombresRubrosProdPropios({ AND: baseWhere("rubro") }),
      listarNombresSubRubrosProdPropios({ AND: baseWhere("subRubro") }),
      listarNombresMarcasProdPropios({ AND: baseWhere("marca") }),
      listarNombresLineasProdPropios({ AND: baseWhere("linea") }),
      listarNombresColoresProdPropios({ AND: baseWhere("color") }),
    ]);

    const sucursalId = await obtenerSucursalIdPorCodigo(sucursal);
    const saldos = sucursalId
      ? await buildMapSaldoStockPorSucursal(
          rows.map((r) => r.codTienda),
          sucursalId
        )
      : new Map<string, number>();

    const items: ItemStock[] = rows
      .map((r) => {
        const { marca: marcaItem, rubro: rubroItem } = nombresCatalogoProdPropio(r);
        return {
          id: r.codTienda,
          codItem: r.codTienda,
          descripcion: r.descripcionTienda ?? "",
          marca: marcaItem,
          rubro: rubroItem,
          stock: saldos.get(r.codTienda) ?? 0,
        };
      })
      .filter((item) => !soloNegativo || item.stock < 0);

    const totalPaginas = total <= 0 ? 1 : Math.ceil(total / PAGE_SIZE);

    return {
      items,
      total,
      totalPaginas,
      rubros,
      subRubros,
      marcas,
      lineas,
      colores,
    };
  } catch (e) {
    console.error("[getControlStock]", e);
    return emptyControlStock;
  }
}
