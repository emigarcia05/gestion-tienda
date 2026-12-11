import type { Prisma } from "@prisma/client";
import { filtroTexto } from "@/lib/busqueda";
import { FILTRO_CATALOGO_SIN } from "@/lib/filtroCatalogoProducto";
import { prisma } from "@/lib/prisma";

/**
 * Rubro, sub-rubro y marca de `prod_lista` viven solo como FK (`id_rubro`, `id_sub_rubro`, `id_marca`).
 * Los filtros de las pantallas siguen trabajando por **nombre**; estos helpers traducen a relaciones.
 */
export type FiltroCatalogoProdPropio = {
  rubro?: string | null;
  subRubro?: string | null;
  marca?: string | null;
  linea?: string | null;
  color?: string | null;
  presentacion?: string | null;
};

function parteCatalogo(
  valor: string | null | undefined,
  vacio: Prisma.ProdPropioWhereInput,
  conNombre: Prisma.ProdPropioWhereInput,
): Prisma.ProdPropioWhereInput | null {
  if (!valor) return null;
  return valor === FILTRO_CATALOGO_SIN ? vacio : conNombre;
}

/** Partes `AND` para filtrar ítems por nombre de catálogo (vacío = sin filtro; `sin` = sin ese dato). */
export function whereCatalogoProdPropio(f: FiltroCatalogoProdPropio): Prisma.ProdPropioWhereInput[] {
  const parts: Prisma.ProdPropioWhereInput[] = [];
  const rubro = parteCatalogo(f.rubro, { idRubro: null }, { rubroRelation: { nombre: f.rubro ?? "" } });
  const subRubro = parteCatalogo(
    f.subRubro,
    { idSubRubro: null },
    { subRubroRelation: { nombre: f.subRubro ?? "" } },
  );
  const marca = parteCatalogo(f.marca, { idMarca: null }, { marcaRelation: { nombre: f.marca ?? "" } });
  const linea = parteCatalogo(f.linea, { idMarcaLinea: null }, { marcaLinea: { nombre: f.linea ?? "" } });
  const color = parteCatalogo(f.color, { idColor: null }, { color: { nombre: f.color ?? "" } });
  const presentacion = parteCatalogo(
    f.presentacion,
    { idPresentacion: null },
    { presentacion: { texto: f.presentacion ?? "" } },
  );
  for (const parte of [rubro, subRubro, marca, linea, color, presentacion]) {
    if (parte) parts.push(parte);
  }
  return parts;
}

/** Mismo recorte que Lista Productos: habilitados, búsqueda, catálogo y VINCULADO. */
export function whereListaProductosFiltro(f: FiltroCatalogoProdPropio & {
  q?: string | null;
  vinculado?: string | null;
}): Prisma.ProdPropioWhereInput {
  const andParts: Prisma.ProdPropioWhereInput[] = [{ habilitado: true }];
  const textFilter = filtroTexto(f.q ?? "", ["descripcionTienda", "codTienda"]);
  if (textFilter.AND?.length) andParts.push(textFilter);
  andParts.push(...whereCatalogoProdPropio(f));
  const vinculado = (f.vinculado ?? "").toLowerCase();
  if (vinculado === "no") andParts.push({ esProductoPropio: false, costoCompraCodExt: null });
  else if (vinculado === "si") andParts.push({ costoCompraCodExt: { not: null } });
  return { AND: andParts };
}

/** Relaciones a incluir (en `select` o `include`) para leer los nombres del catálogo. */
export const SELECT_NOMBRES_CATALOGO_PROD_PROPIO = {
  rubroRelation: { select: { nombre: true } },
  subRubroRelation: { select: { nombre: true } },
  marcaRelation: { select: { nombre: true } },
} satisfies Prisma.ProdPropioSelect;

type NombreRel = { nombre: string } | null | undefined;

export type NombresCatalogoProdPropio = {
  rubro: string | null;
  subRubro: string | null;
  marca: string | null;
};

export function nombresCatalogoProdPropio(r: {
  rubroRelation?: NombreRel;
  subRubroRelation?: NombreRel;
  marcaRelation?: NombreRel;
}): NombresCatalogoProdPropio {
  return {
    rubro: r.rubroRelation?.nombre ?? null,
    subRubro: r.subRubroRelation?.nombre ?? null,
    marca: r.marcaRelation?.nombre ?? null,
  };
}

/** Nombres de rubros usados por ítems que cumplen `where` (orden alfabético). */
export async function listarNombresRubrosProdPropios(where: Prisma.ProdPropioWhereInput = {}): Promise<string[]> {
  const rows = await prisma.prodRubro.findMany({
    where: { prodPropios: { some: where } },
    select: { nombre: true },
    orderBy: { nombre: "asc" },
  });
  return rows.map((r) => r.nombre);
}

/** Nombres de sub-rubros usados por ítems que cumplen `where` (sin duplicados entre rubros). */
export async function listarNombresSubRubrosProdPropios(where: Prisma.ProdPropioWhereInput = {}): Promise<string[]> {
  const rows = await prisma.prodSubRubro.findMany({
    where: { prodPropios: { some: where } },
    select: { nombre: true },
    orderBy: { nombre: "asc" },
  });
  return [...new Set(rows.map((s) => s.nombre))];
}

/** Nombres de marcas usadas por ítems que cumplen `where` (orden alfabético). */
export async function listarNombresMarcasProdPropios(where: Prisma.ProdPropioWhereInput = {}): Promise<string[]> {
  const rows = await prisma.marca.findMany({
    where: { prodTiendas: { some: where } },
    select: { nombre: true },
    orderBy: { nombre: "asc" },
  });
  return rows.map((m) => m.nombre);
}

/** Nombres de líneas usados por ítems que cumplen `where` (sin duplicar entre marcas). */
export async function listarNombresLineasProdPropios(where: Prisma.ProdPropioWhereInput = {}): Promise<string[]> {
  const rows = await prisma.prodMarcaLinea.findMany({
    where: { prodTiendas: { some: where } },
    select: { nombre: true },
    orderBy: { nombre: "asc" },
  });
  return [...new Set(rows.map((l) => l.nombre))];
}

/** Nombres de colores usados por ítems que cumplen `where`. */
export async function listarNombresColoresProdPropios(where: Prisma.ProdPropioWhereInput = {}): Promise<string[]> {
  const rows = await prisma.prodColor.findMany({
    where: { prodTiendas: { some: where } },
    select: { nombre: true },
    orderBy: { nombre: "asc" },
  });
  return rows.map((c) => c.nombre);
}

/** Textos de presentación usados por ítems que cumplen `where`. */
export async function listarTextosPresentacionProdPropios(where: Prisma.ProdPropioWhereInput = {}): Promise<string[]> {
  const rows = await prisma.prodPresentacion.findMany({
    where: { prodTiendas: { some: where } },
    select: { texto: true },
    orderBy: { texto: "asc" },
  });
  return rows.map((p) => p.texto);
}

/** Rubros, sub-rubros, marcas, líneas, colores y presentaciones usados por ítems que cumplen `where`. */
export async function listarNombresCatalogoProdPropios(
  where: Prisma.ProdPropioWhereInput = {}
): Promise<{
  rubros: string[];
  subRubros: string[];
  marcas: string[];
  lineas: string[];
  colores: string[];
  presentaciones: string[];
}> {
  const [rubros, subRubros, marcas, lineas, colores, presentaciones] = await Promise.all([
    listarNombresRubrosProdPropios(where),
    listarNombresSubRubrosProdPropios(where),
    listarNombresMarcasProdPropios(where),
    listarNombresLineasProdPropios(where),
    listarNombresColoresProdPropios(where),
    listarTextosPresentacionProdPropios(where),
  ]);
  return { rubros, subRubros, marcas, lineas, colores, presentaciones };
}
