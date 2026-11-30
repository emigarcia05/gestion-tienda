import { Prisma } from "@prisma/client";
import { filtroTexto } from "@/lib/busqueda";
import {
  claveCombinacionFamilia,
  nombreCombinacionFamilia,
  type CombinacionFamiliaIds,
} from "@/lib/familiaCombinacion";
import type { FamiliaCatalogoItem, ItemSelectorFamilia, OpcionCatalogoItem } from "@/lib/listaProductos";
import { prisma } from "@/lib/prisma";
import type {
  CrearFamiliaInput,
  EditarFamiliaInput,
} from "@/lib/validations/listaProductos";
import type { ServiceResult } from "@/types";

function nombreFamiliaOcupado(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
}

const SELECT_NOMBRES_FAMILIA = {
  rubro: { select: { nombre: true } },
  subRubro: { select: { nombre: true } },
  marca: { select: { nombre: true } },
  marcaLinea: { select: { nombre: true } },
} as const;

function nombreDesdeRelaciones(fila: {
  rubro: { nombre: string };
  subRubro: { nombre: string } | null;
  marca: { nombre: string };
  marcaLinea: { nombre: string } | null;
}): string {
  return nombreCombinacionFamilia({
    rubro: fila.rubro.nombre,
    subRubro: fila.subRubro?.nombre ?? null,
    marca: fila.marca.nombre,
    linea: fila.marcaLinea?.nombre ?? null,
  });
}

/** Busca o crea la familia de la combinación. El vacío de sub-rubro y línea entra en la clave. */
export async function asegurarFamiliaCombinacion(
  tx: Prisma.TransactionClient,
  ids: CombinacionFamiliaIds
): Promise<string> {
  const clave = claveCombinacionFamilia(ids);
  const [rubro, subRubro, marca, linea] = await Promise.all([
    tx.prodRubro.findUnique({ where: { id: ids.idRubro }, select: { nombre: true } }),
    ids.idSubRubro
      ? tx.prodSubRubro.findUnique({ where: { id: ids.idSubRubro }, select: { nombre: true } })
      : null,
    tx.marca.findUnique({ where: { id: ids.idMarca }, select: { nombre: true } }),
    ids.idMarcaLinea
      ? tx.prodMarcaLinea.findUnique({ where: { id: ids.idMarcaLinea }, select: { nombre: true } })
      : null,
  ]);
  if (!rubro || !marca) throw new Error("La combinación de la familia ya no existe.");
  const familiaNombre = nombreCombinacionFamilia({
    rubro: rubro.nombre,
    subRubro: subRubro?.nombre ?? null,
    marca: marca.nombre,
    linea: linea?.nombre ?? null,
  });
  const existente = await tx.prodFamilia.findUnique({ where: { clave }, select: { id: true, familiaNombre: true } });
  if (existente) {
    if (existente.familiaNombre !== familiaNombre) {
      await tx.prodFamilia.update({ where: { id: existente.id }, data: { familiaNombre } });
    }
    return existente.id;
  }
  try {
    const creada = await tx.prodFamilia.create({
      data: {
        clave,
        familiaNombre,
        idRubro: ids.idRubro,
        idSubRubro: ids.idSubRubro,
        idMarca: ids.idMarca,
        idMarcaLinea: ids.idMarcaLinea,
      },
      select: { id: true },
    });
    return creada.id;
  } catch (error: unknown) {
    if (!nombreFamiliaOcupado(error)) throw error;
    const otra = await tx.prodFamilia.findUnique({ where: { clave }, select: { id: true } });
    if (!otra) throw error;
    return otra.id;
  }
}

/** Reescribe el nombre guardado cuando cambia un catálogo de la combinación. */
export async function refrescarNombresFamilia(where: {
  idRubro?: string;
  idSubRubro?: string;
  idMarca?: string;
  idMarcaLinea?: string;
}): Promise<void> {
  const filas = await prisma.prodFamilia.findMany({
    where,
    select: { id: true, familiaNombre: true, ...SELECT_NOMBRES_FAMILIA },
  });
  for (const fila of filas) {
    const familiaNombre = nombreDesdeRelaciones(fila);
    if (familiaNombre === fila.familiaNombre) continue;
    await prisma.prodFamilia.update({ where: { id: fila.id }, data: { familiaNombre } });
  }
}

/** Opciones del Select FAMILIA en Nuevo Item / Editar (solo id y nombre). */
export async function listarFamiliasOpciones(): Promise<OpcionCatalogoItem[]> {
  const filas = await prisma.prodFamilia.findMany({
    orderBy: { familiaNombre: "asc" },
    select: { id: true, familiaNombre: true },
  });
  return filas.map((fila) => ({ id: fila.id, nombre: fila.familiaNombre }));
}

/** Catálogo para Gestionar Familias. Las descripciones alimentan el buscador. */
export async function listarFamiliasCatalogo(): Promise<FamiliaCatalogoItem[]> {
  await refrescarNombresFamilia({});
  const filas = await prisma.prodFamilia.findMany({
    orderBy: { familiaNombre: "asc" },
    select: {
      id: true,
      fichaUrl: true,
      ...SELECT_NOMBRES_FAMILIA,
      prodTiendas: {
        select: { descripcionTienda: true },
        orderBy: { descripcionTienda: "asc" },
      },
    },
  });
  return filas.map((fila) => {
    const url = fila.fichaUrl?.trim() ?? "";
    return {
      id: fila.id,
      nombre: nombreDesdeRelaciones(fila),
      descripciones: fila.prodTiendas
        .map((item) => (item.descripcionTienda ?? "").trim())
        .filter((descripcion) => descripcion.length > 0),
      url,
      tieneFicha: url.length > 0,
    };
  });
}

export async function crearFamilia(_input: CrearFamiliaInput): Promise<ServiceResult<{ id: string }>> {
  return {
    success: false,
    error: "La familia se crea al guardar el producto, según rubro, sub-rubro, marca y línea.",
  };
}

export async function editarFamilia(input: EditarFamiliaInput): Promise<ServiceResult<{ id: string }>> {
  const data: Prisma.ProdFamiliaUpdateInput = {
    fichaUrl: input.url.length === 0 ? null : input.url,
  };
  try {
    await prisma.prodFamilia.update({
      where: { id: input.id },
      data,
    });
    return { success: true, data: { id: input.id } };
  } catch (error: unknown) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
      return { success: false, error: "La familia ya no existe." };
    }
    if (nombreFamiliaOcupado(error)) {
      return { success: false, error: "Ya existe una familia con ese nombre." };
    }
    console.error("[prodProducto] editar flia:", error instanceof Error ? error.name : "error");
    return { success: false, error: "No se pudo guardar la familia." };
  }
}

const SELECTOR_FAMILIA_LIMITE = 300;

/** Ítems habilitados para el selector. Con búsqueda vacía, los de la familia van primero. */
export async function listarItemsSelectorFamilia(input: {
  id: string;
  q: string;
}): Promise<ItemSelectorFamilia[]> {
  const parts: Prisma.ProdPropioWhereInput[] = [{ habilitado: true }];
  const textFilter = filtroTexto(input.q, ["descripcionTienda", "codTienda"]);
  if (textFilter.AND?.length) parts.push(textFilter);
  const buscados = await prisma.prodPropio.findMany({
    where: { AND: parts },
    orderBy: { descripcionTienda: "asc" },
    take: SELECTOR_FAMILIA_LIMITE,
    select: { codTienda: true, descripcionTienda: true, familiaId: true },
  });
  const qVacia = input.q.trim().length === 0;
  const miembros = qVacia
    ? await prisma.prodPropio.findMany({
        where: { familiaId: input.id },
        orderBy: { descripcionTienda: "asc" },
        select: { codTienda: true, descripcionTienda: true, familiaId: true },
      })
    : [];
  const porCodigo = new Map<string, (typeof buscados)[number]>();
  for (const miembro of miembros) porCodigo.set(miembro.codTienda, miembro);
  for (const fila of buscados) {
    if (!porCodigo.has(fila.codTienda)) porCodigo.set(fila.codTienda, fila);
  }
  return [...porCodigo.values()].map((fila) => ({
    codTienda: fila.codTienda,
    descripcion: (fila.descripcionTienda ?? "").trim(),
    enFamilia: fila.familiaId === input.id,
  }));
}

/**
 * Los códigos elegidos quedan en la familia. Los que ya estaban y no vienen en la lista, salen.
 * Un ítem que estaba en otra familia pasa a esta.
 */
export async function guardarItemsFamilia(input: {
  id: string;
  codTiendas: string[];
}): Promise<ServiceResult<{ id: string }>> {
  try {
    const familia = await prisma.prodFamilia.findUnique({
      where: { id: input.id },
      select: { id: true },
    });
    if (!familia) return { success: false, error: "La familia ya no existe." };
    const codigos = [...new Set(input.codTiendas)];
    await prisma.$transaction(async (tx) => {
      await tx.prodPropio.updateMany({
        where: {
          familiaId: input.id,
          ...(codigos.length > 0 ? { codTienda: { notIn: codigos } } : {}),
        },
        data: { familiaId: null },
      });
      if (codigos.length > 0) {
        await tx.prodPropio.updateMany({
          where: { codTienda: { in: codigos } },
          data: { familiaId: input.id },
        });
      }
    });
    return { success: true, data: { id: input.id } };
  } catch (error: unknown) {
    console.error("[prodProducto] items flia:", error instanceof Error ? error.name : "error");
    return { success: false, error: "No se pudieron guardar los ítems de la familia." };
  }
}

/** Borra la familia. Los ítems quedan sin vínculo (`ON DELETE SET NULL`). */
export async function eliminarFamilia(id: string): Promise<ServiceResult<{ id: string }>> {
  try {
    await prisma.prodFamilia.delete({ where: { id } });
    return { success: true, data: { id } };
  } catch (error: unknown) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
      return { success: false, error: "La familia ya no existe." };
    }
    console.error("[prodProducto] borrar flia:", error instanceof Error ? error.name : "error");
    return { success: false, error: "No se pudo borrar la familia." };
  }
}
