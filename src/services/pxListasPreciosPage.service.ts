import type { Prisma } from "@prisma/client";
import { filtroTexto } from "@/lib/busqueda";
import type { FinAnaMcCategoriaItem } from "@/lib/finAnaMcCategorias";
import { PAGE_SIZE } from "@/lib/pagination";
import {
  PX_LISTAS_PX_VINCULADO_SIN_VINCULAR,
  type OpcionCompetenciaRefPxListas,
  type OpcionFiltroPxVinculado,
} from "@/lib/pxListasCompetenciaRef";
import type {
  ItemPxListasPreciosTabla,
  ListaPrecioPxListasColumna,
} from "@/lib/pxListasPrecios";
import { encontrarIdListaGeneralPxListas } from "@/lib/pxListasPreciosCategoria";
import { armarCeldaPrecioPxListas } from "@/lib/pxListasPreciosCelda";
import {
  hayFiltroActivoPxListas,
  MIN_CARACTERES_BUSQUEDA_PX_LISTAS,
} from "@/lib/pxListasPreciosFiltros";
import { prisma } from "@/lib/prisma";
import { getPxListasPreciosPageParamsSchema } from "@/lib/validations/pxListasPrecios";
import {
  asegurarOpcionCompetenciaRefSeleccionada,
  listarOpcionesCompetenciaRefPorCodTiendas,
  listarOpcionesFiltroPxVinculado,
} from "@/services/pxListasCompetenciaRef.service";
import { contarItemsConPrecioDeVentaDistinto } from "@/services/pxListasPrecioEdicion.service";
import { listarFinAnaMcCategorias } from "@/services/finAnaMcCategorias.service";
import {
  resolverCostoCompraTienda,
  SELECT_COSTO_COMPRA_TIENDA,
} from "@/services/costoListaTienda.service";
import {
  listarNombresCatalogoProdPropios,
  whereCatalogoProdPropio,
} from "@/services/prodPropiosCatalogos.service";

export type PxListasPreciosPageData = {
  items: ItemPxListasPreciosTabla[];
  total: number;
  totalPaginas: number;
  listas: ListaPrecioPxListasColumna[];
  marcas: Array<{ marca: string }>;
  rubros: Array<{ rubro: string }>;
  subRubros: Array<{ subRubro: string }>;
  /** Opciones del filtro PX VINCULADO (etiqueta = prefijo/abrev. 3 letras). */
  opcionesPxVinculado: OpcionFiltroPxVinculado[];
  /** Rangos `fin_ana_mc_cat` para CATEGORÍA MARGEN (PORC. UTILIDAD de 1 - GENERAL). */
  categoriasMc: FinAnaMcCategoriaItem[];
  /** `idLista` de **1 - GENERAL**; `null` si no existe en el catálogo. */
  idListaGeneral: number | null;
  /** Ítems de toda la base con edición distinta del precio de Ventas. */
  itemsConDiferencia: number;
};

/** Shape vacío sin Prisma (gate de permiso / Zod). */
export function emptyPxListasPreciosPageData(): PxListasPreciosPageData {
  return {
    items: [],
    total: 0,
    totalPaginas: 1,
    listas: [],
    marcas: [],
    rubros: [],
    subRubros: [],
    opcionesPxVinculado: [],
    categoriasMc: [],
    idListaGeneral: null,
    itemsConDiferencia: 0,
  };
}

const META_ESTATICO_TTL_MS = 60_000;
const DISTINCT_SIN_Q_TTL_MS = 60_000;

type MetaEstaticoPxListas = {
  listas: ListaPrecioPxListasColumna[];
  categoriasMc: FinAnaMcCategoriaItem[];
  opcionesPxVinculado: OpcionFiltroPxVinculado[];
  idListaGeneral: number | null;
};

type DistinctFiltrosPxListas = {
  marcas: Array<{ marca: string }>;
  rubros: Array<{ rubro: string }>;
  subRubros: Array<{ subRubro: string }>;
};

let metaEstaticoCache: { at: number; data: MetaEstaticoPxListas } | null = null;

/** La próxima carga de Px Listas vuelve a leer las categorías M.C. */
export function invalidarMetaEstaticoPxListas(): void {
  metaEstaticoCache = null;
}
let distinctSinQCache: { at: number; data: DistinctFiltrosPxListas } | null =
  null;

/**
 * PORC. UTILIDAD de 1 - GENERAL dentro del rango de la categoría.
 * Si hay staging con porcentaje, manda ese; si no, el publicado.
 * `[desde, hasta)` y la última categoría incluye su máximo.
 */
function whereCategoriaMcPxListas(
  idListaGeneral: number | null,
  categoria: FinAnaMcCategoriaItem | null,
  categorias: FinAnaMcCategoriaItem[]
): Prisma.ProdPropioWhereInput {
  if (idListaGeneral == null || categoria == null) {
    return { codTienda: { in: [] } };
  }
  const esUltima = categorias.every((c) => c.desdePct <= categoria.desdePct);
  const porc: Prisma.DecimalFilter = esUltima
    ? { gte: categoria.desdePct, lte: categoria.hastaPct }
    : { gte: categoria.desdePct, lt: categoria.hastaPct };
  return {
    OR: [
      {
        preciosListaEdicion: {
          some: { idLista: idListaGeneral, porcUtilidad: porc },
        },
      },
      {
        AND: [
          {
            NOT: {
              preciosListaEdicion: {
                some: {
                  idLista: idListaGeneral,
                  porcUtilidad: { not: null },
                },
              },
            },
          },
          {
            preciosLista: {
              some: { idLista: idListaGeneral, porcUtilidad: porc },
            },
          },
        ],
      },
    ],
  };
}

function buildWhere(params: {
  q: string;
  rubro: string;
  marca: string;
  subRubro: string;
  pxVinculado: string;
  categoriaMc: Prisma.ProdPropioWhereInput | null;
}): Prisma.ProdPropioWhereInput {
  const andParts: Prisma.ProdPropioWhereInput[] = [];
  const qListado =
    params.q.trim().length >= MIN_CARACTERES_BUSQUEDA_PX_LISTAS
      ? params.q
      : "";
  const textFilter = filtroTexto(qListado, ["descripcionTienda", "codTienda"]);
  if (textFilter.AND?.length) andParts.push(textFilter);
  andParts.push(
    ...whereCatalogoProdPropio({ rubro: params.rubro, marca: params.marca, subRubro: params.subRubro })
  );
  if (params.pxVinculado === PX_LISTAS_PX_VINCULADO_SIN_VINCULAR) {
    andParts.push({
      competenciaIdPxListaGeneral: null,
      preciosCompetencia: { none: {} },
      listaPreciosProveedores: { none: {} },
    });
  } else if (params.pxVinculado) {
    andParts.push({ competenciaIdPxListaGeneral: params.pxVinculado });
  }
  if (params.categoriaMc) andParts.push(params.categoriaMc);
  return andParts.length ? { AND: andParts } : {};
}

function whereDistinctOpciones(q: string): Prisma.ProdPropioWhereInput {
  const textFilter = filtroTexto(q, ["descripcionTienda", "codTienda"]);
  return textFilter.AND?.length ? textFilter : {};
}

async function listarColumnasListas(): Promise<ListaPrecioPxListasColumna[]> {
  const rows = await prisma.prodPropioListaPrecioNombre.findMany({
    orderBy: [{ idLista: "asc" }],
    select: { idLista: true, nombreLista: true },
  });
  return rows.map((r) => ({
    idLista: r.idLista,
    nombreLista: r.nombreLista,
  }));
}

async function cargarMetaEstaticoPxListas(): Promise<MetaEstaticoPxListas> {
  const now = Date.now();
  if (
    metaEstaticoCache &&
    now - metaEstaticoCache.at < META_ESTATICO_TTL_MS
  ) {
    return metaEstaticoCache.data;
  }
  const [listas, categoriasMc, opcionesPxVinculado] = await Promise.all([
    listarColumnasListas(),
    listarFinAnaMcCategorias(),
    listarOpcionesFiltroPxVinculado(),
  ]);
  const data: MetaEstaticoPxListas = {
    listas,
    categoriasMc,
    opcionesPxVinculado,
    idListaGeneral: encontrarIdListaGeneralPxListas(listas),
  };
  metaEstaticoCache = { at: now, data };
  return data;
}

async function listarOpcionesDistinctFiltros(
  q: string
): Promise<DistinctFiltrosPxListas> {
  const catalogo = await listarNombresCatalogoProdPropios(whereDistinctOpciones(q));
  return {
    marcas: catalogo.marcas.map((marca) => ({ marca })),
    rubros: catalogo.rubros.map((rubro) => ({ rubro })),
    subRubros: catalogo.subRubros.map((subRubro) => ({ subRubro })),
  };
}

async function listarOpcionesDistinctFiltrosCached(
  q: string
): Promise<DistinctFiltrosPxListas> {
  if (q) return listarOpcionesDistinctFiltros(q);
  const now = Date.now();
  if (
    distinctSinQCache &&
    now - distinctSinQCache.at < DISTINCT_SIN_Q_TTL_MS
  ) {
    return distinctSinQCache.data;
  }
  const data = await listarOpcionesDistinctFiltros("");
  distinctSinQCache = { at: now, data };
  return data;
}

async function cargarMapsPreciosYEdicion(
  codTiendas: string[],
  idListas: number[]
): Promise<{
  duxMap: Map<string, number>;
  porcDuxMap: Map<string, number>;
  pxEdicionMap: Map<string, number>;
  porcEdicionMap: Map<string, number | null>;
}> {
  const duxMap = new Map<string, number>();
  const porcDuxMap = new Map<string, number>();
  const pxEdicionMap = new Map<string, number>();
  const porcEdicionMap = new Map<string, number | null>();

  if (codTiendas.length === 0 || idListas.length === 0) {
    return { duxMap, porcDuxMap, pxEdicionMap, porcEdicionMap };
  }

  const [duxRows, edicionRows] = await Promise.all([
    prisma.prodPropioListaPrecio.findMany({
      where: { codTienda: { in: codTiendas }, idLista: { in: idListas } },
      select: { codTienda: true, idLista: true, precio: true, porcUtilidad: true },
    }),
    prisma.prodPropioListaPrecioEdicion.findMany({
      where: { codTienda: { in: codTiendas }, idLista: { in: idListas } },
      select: { codTienda: true, idLista: true, precio: true, porcUtilidad: true },
    }),
  ]);

  for (const r of duxRows) {
    const key = `${r.codTienda}:${r.idLista}`;
    duxMap.set(key, Number(r.precio));
    if (r.porcUtilidad != null) porcDuxMap.set(key, Number(r.porcUtilidad));
  }
  for (const r of edicionRows) {
    const key = `${r.codTienda}:${r.idLista}`;
    pxEdicionMap.set(key, Number(r.precio));
    porcEdicionMap.set(key, r.porcUtilidad == null ? null : Number(r.porcUtilidad));
  }

  return { duxMap, porcDuxMap, pxEdicionMap, porcEdicionMap };
}

function buildItemDesdeFila(
  row: FilaListadoPxListas,
  listas: ListaPrecioPxListasColumna[],
  duxMap: Map<string, number>,
  porcDuxMap: Map<string, number>,
  pxEdicionMap: Map<string, number>,
  porcEdicionMap: Map<string, number | null>,
  opcionesPorCod: Map<string, OpcionCompetenciaRefPxListas[]>
): ItemPxListasPreciosTabla {
  const costoCompra = resolverCostoCompraTienda(row);
  return {
    codTienda: row.codTienda,
    descripcion: row.descripcionTienda ?? "",
    costoCompra,
    competenciaIdPxListaGeneral: row.competenciaIdPxListaGeneral,
    opcionesCompetenciaRef: opcionesPorCod.get(row.codTienda) ?? [],
    preciosPorLista: listas.map((lista) => {
      const key = `${row.codTienda}:${lista.idLista}`;
      const hayStaging = porcEdicionMap.has(key) || pxEdicionMap.has(key);
      return armarCeldaPrecioPxListas({
        idLista: lista.idLista,
        costoCompra,
        pxDux: duxMap.get(key) ?? null,
        pxEdicion: pxEdicionMap.get(key) ?? null,
        porcDefinitivo: porcDuxMap.get(key) ?? null,
        porcEdicion: porcEdicionMap.get(key) ?? null,
        hayStaging,
      });
    }),
  };
}

const SELECT_FILA_LISTADO = {
  codTienda: true,
  descripcionTienda: true,
  ...SELECT_COSTO_COMPRA_TIENDA,
  competenciaIdPxListaGeneral: true,
} as const satisfies Prisma.ProdPropioSelect;

type FilaListadoPxListas = Prisma.ProdPropioGetPayload<{ select: typeof SELECT_FILA_LISTADO }>;

async function listarPaginaProdTiendaPxListas(
  where: Prisma.ProdPropioWhereInput,
  skip: number
): Promise<{ rows: FilaListadoPxListas[]; total: number }> {
  const [rows, total] = await Promise.all([
    prisma.prodPropio.findMany({
      where,
      select: SELECT_FILA_LISTADO,
      orderBy: [{ descripcionTienda: "asc" }],
      skip,
      take: PAGE_SIZE,
    }),
    prisma.prodPropio.count({ where }),
  ]);
  return { rows, total };
}

async function enriquecerItemsPxListas(
  rows: FilaListadoPxListas[],
  listas: ListaPrecioPxListasColumna[],
  idListas: number[]
): Promise<ItemPxListasPreciosTabla[]> {
  const codTiendas = rows.map((r) => r.codTienda);
  const extraCompetenciaIds = [
    ...new Set(
      rows
        .map((r) => r.competenciaIdPxListaGeneral)
        .filter((id): id is string => Boolean(id))
    ),
  ];
  const [{ duxMap, porcDuxMap, pxEdicionMap, porcEdicionMap }, opcionesPorCod] = await Promise.all([
    cargarMapsPreciosYEdicion(codTiendas, idListas),
    listarOpcionesCompetenciaRefPorCodTiendas(codTiendas, extraCompetenciaIds),
  ]);
  await asegurarOpcionCompetenciaRefSeleccionada(opcionesPorCod, rows);
  return rows.map((row) =>
    buildItemDesdeFila(row, listas, duxMap, porcDuxMap, pxEdicionMap, porcEdicionMap, opcionesPorCod)
  );
}

export async function getPxListasPreciosPageDataFromDb(params: {
  q?: string;
  rubro?: string;
  marca?: string;
  subRubro?: string;
  catMc?: string;
  pxVinculado?: string;
  pagina?: string;
}): Promise<PxListasPreciosPageData> {
  const parsed = getPxListasPreciosPageParamsSchema.safeParse(params);
  if (!parsed.success) {
    return emptyPxListasPreciosPageData();
  }

  const {
    q = "",
    rubro = "",
    marca = "",
    subRubro = "",
    catMc: catMcRaw = "",
    pxVinculado = "",
    pagina = "1",
  } = parsed.data;

  const catMc = catMcRaw.trim();

  const qDistinct =
    q.trim().length >= MIN_CARACTERES_BUSQUEDA_PX_LISTAS ? q : "";
  const listarItems = hayFiltroActivoPxListas({
    q,
    rubro,
    marca,
    subRubro,
    catMc,
    pxVinculado,
  });

  const metaPromise = cargarMetaEstaticoPxListas();
  const metaParaCategoria = catMc ? await metaPromise : null;
  const categoriaMc = catMc
    ? whereCategoriaMcPxListas(
        metaParaCategoria?.idListaGeneral ?? null,
        metaParaCategoria?.categoriasMc.find((c) => c.id === catMc) ?? null,
        metaParaCategoria?.categoriasMc ?? []
      )
    : null;

  const where = buildWhere({
    q,
    rubro,
    marca,
    subRubro,
    pxVinculado,
    categoriaMc,
  });
  const paginaNum = Math.max(1, parseInt(pagina, 10) || 1);
  const skip = (paginaNum - 1) * PAGE_SIZE;

  const [metaEstatico, distincts, listado, itemsConDiferencia] = await Promise.all([
    metaParaCategoria ?? metaPromise,
    listarOpcionesDistinctFiltrosCached(qDistinct),
    listarItems
      ? listarPaginaProdTiendaPxListas(where, skip)
      : Promise.resolve({ rows: [] as FilaListadoPxListas[], total: 0 }),
    contarItemsConPrecioDeVentaDistinto(),
  ]);

  const items: ItemPxListasPreciosTabla[] = listarItems
    ? await enriquecerItemsPxListas(
        listado.rows,
        metaEstatico.listas,
        metaEstatico.listas.map((l) => l.idLista)
      )
    : [];

  const total = listado.total;
  const totalPaginas = total <= 0 ? 1 : Math.ceil(total / PAGE_SIZE);

  return {
    items,
    total,
    totalPaginas,
    listas: metaEstatico.listas,
    marcas: distincts.marcas,
    rubros: distincts.rubros,
    subRubros: distincts.subRubros,
    opcionesPxVinculado: metaEstatico.opcionesPxVinculado,
    categoriasMc: metaEstatico.categoriasMc,
    idListaGeneral: metaEstatico.idListaGeneral,
    itemsConDiferencia,
  };
}

function itemPxVentaVacio(
  listas: ListaPrecioPxListasColumna[],
  codTienda: string
): ItemPxListasPreciosTabla {
  return {
    codTienda,
    descripcion: "",
    costoCompra: 0,
    competenciaIdPxListaGeneral: null,
    opcionesCompetenciaRef: [],
    preciosPorLista: listas.map((lista) =>
      armarCeldaPrecioPxListas({
        idLista: lista.idLista,
        costoCompra: 0,
        pxDux: null,
        pxEdicion: null,
      })
    ),
  };
}

const EXPORT_PX_LISTAS_LOTE = 400;

/** Todos los productos activos (`habilitado`), sin el filtro ni la página de la grilla. */
export async function listarItemsPxListasActivos(): Promise<{
  listas: ListaPrecioPxListasColumna[];
  idListaGeneral: number | null;
  categoriasMc: FinAnaMcCategoriaItem[];
  items: ItemPxListasPreciosTabla[];
}> {
  const meta = await cargarMetaEstaticoPxListas();
  const idListas = meta.listas.map((lista) => lista.idLista);
  const rows = await prisma.prodPropio.findMany({
    where: { habilitado: true },
    select: SELECT_FILA_LISTADO,
    orderBy: [{ descripcionTienda: "asc" }, { codTienda: "asc" }],
  });
  const items: ItemPxListasPreciosTabla[] = [];
  for (let i = 0; i < rows.length; i += EXPORT_PX_LISTAS_LOTE) {
    const lote = await enriquecerItemsPxListas(rows.slice(i, i + EXPORT_PX_LISTAS_LOTE), meta.listas, idListas);
    items.push(...lote);
  }
  return {
    listas: meta.listas,
    idListaGeneral: meta.idListaGeneral,
    categoriasMc: meta.categoriasMc,
    items,
  };
}

/** Fila de Px Listas para la sección Tipo & Costo de Nuevo (`codTienda` null) o Editar Item. */
export async function getPxVentaItemParaModal(codTienda: string | null): Promise<{
  listas: ListaPrecioPxListasColumna[];
  idListaGeneral: number | null;
  categoriasMc: FinAnaMcCategoriaItem[];
  item: ItemPxListasPreciosTabla;
}> {
  const [listas, categoriasMc] = await Promise.all([
    listarColumnasListas(),
    listarFinAnaMcCategorias(),
  ]);
  const idListaGeneral = encontrarIdListaGeneralPxListas(listas);
  if (!codTienda) {
    return { listas, idListaGeneral, categoriasMc, item: itemPxVentaVacio(listas, "") };
  }
  const row = await prisma.prodPropio.findUnique({
    where: { codTienda },
    select: SELECT_FILA_LISTADO,
  });
  if (!row) {
    return { listas, idListaGeneral, categoriasMc, item: itemPxVentaVacio(listas, codTienda) };
  }
  const [item] = await enriquecerItemsPxListas(
    [row],
    listas,
    listas.map((lista) => lista.idLista)
  );
  return {
    listas,
    idListaGeneral,
    categoriasMc,
    item: item ?? itemPxVentaVacio(listas, codTienda),
  };
}
