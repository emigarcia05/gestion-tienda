import { Prisma } from "@prisma/client";
import { asegurarFamiliaCombinacion, refrescarNombresFamilia } from "@/services/prodProducto.service";
import { prisma } from "@/lib/prisma";
import { esErrorUnicoPrisma } from "@/lib/prismaErrorUnico";
import { normalizarTextoMayusculasEsAr } from "@/lib/textoMayusculas";
import type {
  MarcaCatalogoItem,
  MarcaConLineasCatalogoItem,
  OpcionCatalogoItem,
  RubroCatalogoItem,
} from "@/lib/listaProductos";
import { whereListaProductosFiltro } from "@/services/prodPropiosCatalogos.service";
import type {
  CrearLineaMarcaInput,
  CrearMarcaInput,
  CrearProductoTiendaItemInput,
  CrearProductosTiendaLoteInput,
  EdicionMasivaListaProductosInput,
  EditarLineaMarcaInput,
  EditarProductoTiendaInput,
  CrearRubroInput,
  CrearSubRubroInput,
  EditarMarcaInput,
  EditarRubroInput,
  EditarSubRubroInput,
} from "@/lib/validations/listaProductos";
import type { ServiceResult } from "@/types";
import {
  ErrorNegocioCompuesto,
  insertarComponentesCompuesto,
} from "@/services/productoCompuesto.service";

/** Clave de `pg_advisory_xact_lock` que serializa la asignación de `cod_tienda` correlativo. */
const LOCK_COD_TIENDA = 72_431_001;

class ErrorNegocio extends Error {}

/** La familia es la combinación. Sin rubro o sin marca no hay familia. */
async function familiaDeCombinacion(
  tx: Prisma.TransactionClient,
  campos: { idRubro: string; idSubRubro: string | null; idMarca: string; idMarcaLinea: string | null }
): Promise<string> {
  try {
    return await asegurarFamiliaCombinacion(tx, campos);
  } catch (error) {
    if (error instanceof ErrorNegocio) throw error;
    throw new ErrorNegocio("No se pudo armar la familia de la combinación.");
  }
}

function normalizarFormato(formato: string | null): string | null {
  const f = formato?.trim().toUpperCase() ?? "";
  return f || null;
}

function esErrorPrisma(error: unknown, code: string): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === code;
}

// ---------------------------------------------------------------------------
// Alta de producto (Lista Productos · Agregar Item)
// ---------------------------------------------------------------------------

/** Próximo `cod_tienda` numérico (máximo numérico actual + 1). Ignora códigos no numéricos. */
async function siguienteCodTienda(tx: Prisma.TransactionClient): Promise<string> {
  const rows = await tx.$queryRaw<{ max: bigint | null }[]>`
    SELECT MAX(cod_tienda::bigint) AS max FROM prod_lista WHERE cod_tienda ~ '^[0-9]+$'
  `;
  const max = rows[0]?.max ?? BigInt(0);
  return (max + BigInt(1)).toString();
}

type CamposProductoTienda = Pick<
  CrearProductoTiendaItemInput,
  | "descripcion"
  | "idRubro"
  | "idSubRubro"
  | "idMarca"
  | "idMarcaLinea"
  | "idPresentacion"
  | "idColor"
  | "terminacion"
  | "bulto"
  | "precioEditable"
>;

/** Valida los catálogos elegidos (sub-rubro del rubro elegido) y arma las FKs de `prod_lista`. */
async function resolverCamposProductoTienda(tx: Prisma.TransactionClient, campos: CamposProductoTienda) {
  const etiqueta = campos.descripcion.trim().toLocaleUpperCase("es-AR");
  const [rubro, subRubro, marca, linea, presentacion, color] = await Promise.all([
    tx.prodRubro.findUnique({ where: { id: campos.idRubro }, select: { id: true } }),
    campos.idSubRubro
      ? tx.prodSubRubro.findUnique({ where: { id: campos.idSubRubro }, select: { id: true, idRubro: true } })
      : null,
    tx.marca.findUnique({ where: { id: campos.idMarca }, select: { id: true } }),
    campos.idMarcaLinea
      ? tx.prodMarcaLinea.findUnique({
          where: { id: campos.idMarcaLinea },
          select: { id: true, idMarca: true },
        })
      : null,
    campos.idPresentacion
      ? tx.prodPresentacion.findUnique({ where: { id: campos.idPresentacion }, select: { id: true } })
      : null,
    campos.idColor
      ? tx.prodColor.findUnique({ where: { id: campos.idColor }, select: { id: true } })
      : null,
  ]);
  if (!rubro) throw new ErrorNegocio(`${etiqueta}: el rubro elegido ya no existe.`);
  if (campos.idSubRubro && !subRubro) throw new ErrorNegocio(`${etiqueta}: el sub-rubro elegido ya no existe.`);
  if (subRubro && subRubro.idRubro !== rubro.id) {
    throw new ErrorNegocio(`${etiqueta}: el sub-rubro no pertenece al rubro elegido.`);
  }
  if (!marca) throw new ErrorNegocio(`${etiqueta}: la marca elegida ya no existe.`);
  if (campos.idMarcaLinea && !linea) throw new ErrorNegocio(`${etiqueta}: la línea elegida ya no existe.`);
  if (linea && linea.idMarca !== marca.id) {
    throw new ErrorNegocio(`${etiqueta}: la línea no pertenece a la marca elegida.`);
  }
  if (campos.idPresentacion && !presentacion) {
    throw new ErrorNegocio(`${etiqueta}: la presentación elegida ya no existe.`);
  }
  if (campos.idColor && !color) throw new ErrorNegocio(`${etiqueta}: el color elegido ya no existe.`);
  return {
    etiqueta,
    data: {
      descripcionTienda: campos.descripcion.trim().replace(/\s+/g, " ").toLocaleUpperCase("es-AR"),
      idRubro: rubro.id,
      idSubRubro: subRubro?.id ?? null,
      idMarca: marca.id,
      idMarcaLinea: linea?.id ?? null,
      idPresentacion: presentacion?.id ?? null,
      idColor: color?.id ?? null,
      terminacion: campos.terminacion,
      bulto: campos.bulto,
      precioEditable: campos.precioEditable,
    },
  };
}

async function crearUnProductoTienda(
  tx: Prisma.TransactionClient,
  item: CrearProductoTiendaItemInput,
  cod: string
): Promise<void> {
  const [{ etiqueta, data }, lineaProveedor] = await Promise.all([
    resolverCamposProductoTienda(tx, item),
    item.codExtVinculo
      ? tx.listaPrecioProveedor.findUnique({
          where: { codExt: item.codExtVinculo },
          select: { codExt: true, codTiendaVinculo: true },
        })
      : null,
  ]);
  if (item.codExtVinculo) {
    if (!lineaProveedor) throw new ErrorNegocio(`${etiqueta}: la línea de proveedor ya no existe.`);
    if (lineaProveedor.codTiendaVinculo) {
      throw new ErrorNegocio(
        `${etiqueta}: la línea de proveedor ya está vinculada al ítem ${lineaProveedor.codTiendaVinculo}.`
      );
    }
  }

  await tx.prodPropio.create({
    data: {
      ...data,
      codTienda: cod,
      esProductoPropio: item.esProductoPropio || item.esProductoCompuesto,
      esProductoCompuesto: item.esProductoCompuesto,
      costoCompraCodExt: lineaProveedor?.codExt ?? null,
      familiaId: await familiaDeCombinacion(tx, {
        idRubro: data.idRubro,
        idSubRubro: data.idSubRubro,
        idMarca: data.idMarca,
        idMarcaLinea: data.idMarcaLinea,
      }),
    },
  });
  if (lineaProveedor) {
    await tx.listaPrecioProveedor.update({
      where: { codExt: lineaProveedor.codExt },
      data: { codTiendaVinculo: cod },
    });
  }
  if (item.esProductoCompuesto) {
    try {
      await insertarComponentesCompuesto(tx, cod, item.componentes);
    } catch (error) {
      if (error instanceof ErrorNegocioCompuesto) throw new ErrorNegocio(`${etiqueta}: ${error.message}`);
      throw error;
    }
  }
}

/**
 * Alta en lote (Agregar Item): todo o nada. Cada ítem toma el siguiente `cod_tienda` correlativo y,
 * si no es propio, queda vinculado a su línea de proveedor, que además pasa a ser su CX COMPRA.
 * Si es compuesto (siempre propio), se insertan sus componentes (ítems ya existentes de `prod_lista`).
 */
export async function crearProductosTiendaLote(
  input: CrearProductosTiendaLoteInput
): Promise<ServiceResult<{ codTiendas: string[] }>> {
  try {
    const codTiendas = await prisma.$transaction(
      async (tx) => {
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(${LOCK_COD_TIENDA})`;
        const primero = BigInt(await siguienteCodTienda(tx));
        const codigos: string[] = [];
        for (const [i, item] of input.items.entries()) {
          const cod = (primero + BigInt(i)).toString();
          await crearUnProductoTienda(tx, item, cod);
          codigos.push(cod);
        }
        return codigos;
      },
      { timeout: 60_000 }
    );
    return { success: true, data: { codTiendas } };
  } catch (error) {
    if (error instanceof ErrorNegocio) return { success: false, error: error.message };
    console.error("[listaProductos.service] crearProductosTiendaLote:", error);
    return { success: false, error: "No se pudieron crear los productos." };
  }
}

// ---------------------------------------------------------------------------
// Edición y baja (Lista Productos · ACCIONES de la fila)
// ---------------------------------------------------------------------------

export async function editarProductoTienda(
  input: EditarProductoTiendaInput
): Promise<ServiceResult<{ codTienda: string }>> {
  try {
    await prisma.$transaction(async (tx) => {
      const existe = await tx.prodPropio.findUnique({
        where: { codTienda: input.codTienda },
        select: { codTienda: true },
      });
      if (!existe) throw new ErrorNegocio("El producto ya no existe.");
      const { data } = await resolverCamposProductoTienda(tx, input);
      await tx.prodPropio.update({
        where: { codTienda: input.codTienda },
        data: {
          ...data,
          familiaId: await familiaDeCombinacion(tx, {
            idRubro: data.idRubro,
            idSubRubro: data.idSubRubro,
            idMarca: data.idMarca,
            idMarcaLinea: data.idMarcaLinea,
          }),
        },
      });
    });
    return { success: true, data: { codTienda: input.codTienda } };
  } catch (error) {
    if (error instanceof ErrorNegocio) return { success: false, error: error.message };
    console.error("[listaProductos.service] editarProductoTienda:", error);
    return { success: false, error: "No se pudo guardar el producto." };
  }
}

const LOTE_EDICION_MASIVA = 400;

async function updatePorCodigos(
  tx: Prisma.TransactionClient,
  cods: string[],
  data: Prisma.ProdPropioUncheckedUpdateManyInput
): Promise<void> {
  for (let i = 0; i < cods.length; i += LOTE_EDICION_MASIVA) {
    await tx.prodPropio.updateMany({
      where: { codTienda: { in: cods.slice(i, i + LOTE_EDICION_MASIVA) } },
      data,
    });
  }
}

/**
 * Escribe en los productos habilitados del filtro de Lista Productos solo los campos elegidos.
 * La línea queda de la marca resultante y el sub-rubro del rubro resultante; si no, no escribe nada.
 */
export async function edicionMasivaListaProductos(
  input: EdicionMasivaListaProductosInput
): Promise<ServiceResult<{ actualizados: number }>> {
  try {
    const actualizados = await prisma.$transaction(
      async (tx) => {
        const linea = input.idMarcaLinea
          ? await tx.prodMarcaLinea.findUnique({
              where: { id: input.idMarcaLinea },
              select: { id: true, idMarca: true },
            })
          : null;
        if (input.idMarcaLinea && !linea) throw new ErrorNegocio("La línea elegida ya no existe.");
        if (linea && input.idMarca && linea.idMarca !== input.idMarca) {
          throw new ErrorNegocio("La línea no pertenece a la marca elegida.");
        }
        if (input.idMarca) {
          const marca = await tx.marca.findUnique({ where: { id: input.idMarca }, select: { id: true } });
          if (!marca) throw new ErrorNegocio("La marca elegida ya no existe.");
        }
        const subRubro = input.idSubRubro
          ? await tx.prodSubRubro.findUnique({
              where: { id: input.idSubRubro },
              select: { id: true, idRubro: true },
            })
          : null;
        if (input.idSubRubro && !subRubro) throw new ErrorNegocio("El sub-rubro elegido ya no existe.");
        if (subRubro && input.idRubro && subRubro.idRubro !== input.idRubro) {
          throw new ErrorNegocio("El sub-rubro no pertenece al rubro elegido.");
        }
        if (input.idRubro) {
          const rubro = await tx.prodRubro.findUnique({ where: { id: input.idRubro }, select: { id: true } });
          if (!rubro) throw new ErrorNegocio("El rubro elegido ya no existe.");
        }
        if (input.idPresentacion) {
          const presentacion = await tx.prodPresentacion.findUnique({
            where: { id: input.idPresentacion },
            select: { id: true },
          });
          if (!presentacion) throw new ErrorNegocio("La presentación elegida ya no existe.");
        }
        if (input.idColor) {
          const color = await tx.prodColor.findUnique({ where: { id: input.idColor }, select: { id: true } });
          if (!color) throw new ErrorNegocio("El color elegido ya no existe.");
        }

        const productos = await tx.prodPropio.findMany({
          where: whereListaProductosFiltro(input),
          select: {
            codTienda: true,
            idRubro: true,
            idSubRubro: true,
            idMarca: true,
            idMarcaLinea: true,
          },
        });
        if (productos.length === 0) throw new ErrorNegocio("No hay productos en el filtro.");

        const tocaFamilia = Boolean(
          input.idMarca || input.idMarcaLinea || input.idRubro || input.idSubRubro
        );
        const comun: Prisma.ProdPropioUncheckedUpdateManyInput = {};
        if (input.idPresentacion) comun.idPresentacion = input.idPresentacion;
        if (input.idColor) comun.idColor = input.idColor;
        if (input.terminacion) comun.terminacion = input.terminacion;

        if (!tocaFamilia) {
          await tx.prodPropio.updateMany({ where: whereListaProductosFiltro(input), data: comun });
          return productos.length;
        }

        const idsLinea = new Set<string>();
        const idsSub = new Set<string>();
        for (const producto of productos) {
          const idLinea = input.idMarcaLinea ?? producto.idMarcaLinea;
          const idSub = input.idSubRubro ?? producto.idSubRubro;
          if (idLinea) idsLinea.add(idLinea);
          if (idSub) idsSub.add(idSub);
        }
        const [lineasDb, subsDb] = await Promise.all([
          idsLinea.size > 0
            ? tx.prodMarcaLinea.findMany({
                where: { id: { in: [...idsLinea] } },
                select: { id: true, idMarca: true },
              })
            : [],
          idsSub.size > 0
            ? tx.prodSubRubro.findMany({
                where: { id: { in: [...idsSub] } },
                select: { id: true, idRubro: true },
              })
            : [],
        ]);
        const marcaDeLinea = new Map(lineasDb.map((fila) => [fila.id, fila.idMarca]));
        const rubroDeSub = new Map(subsDb.map((fila) => [fila.id, fila.idRubro]));

        type Grupo = {
          idRubro: string | null;
          idSubRubro: string | null;
          idMarca: string | null;
          idMarcaLinea: string | null;
          cods: string[];
        };
        const grupos = new Map<string, Grupo>();
        for (const producto of productos) {
          const idMarca = input.idMarca ?? producto.idMarca;
          const idMarcaLinea = input.idMarcaLinea ?? producto.idMarcaLinea;
          const idRubro = input.idRubro ?? producto.idRubro;
          const idSubRubro = input.idSubRubro ?? producto.idSubRubro;
          if (idMarcaLinea) {
            const marcaLinea = marcaDeLinea.get(idMarcaLinea);
            if (!marcaLinea) throw new ErrorNegocio("Una línea de los productos ya no existe.");
            if (idMarca !== marcaLinea) {
              throw new ErrorNegocio(
                input.idMarca && !input.idMarcaLinea
                  ? "Hay productos con una línea de otra marca. Elegí también la línea."
                  : "La línea elegida no es de la marca de todos los productos. Elegí también la marca."
              );
            }
          }
          if (idSubRubro) {
            const rubroSub = rubroDeSub.get(idSubRubro);
            if (!rubroSub) throw new ErrorNegocio("Un sub-rubro de los productos ya no existe.");
            if (idRubro !== rubroSub) {
              throw new ErrorNegocio(
                input.idRubro && !input.idSubRubro
                  ? "Hay productos con un sub-rubro de otro rubro. Elegí también el sub-rubro."
                  : "El sub-rubro elegido no es del rubro de todos los productos. Elegí también el rubro."
              );
            }
          }
          const clave = `${idRubro ?? ""}|${idSubRubro ?? ""}|${idMarca ?? ""}|${idMarcaLinea ?? ""}`;
          const grupo = grupos.get(clave);
          if (grupo) grupo.cods.push(producto.codTienda);
          else grupos.set(clave, { idRubro, idSubRubro, idMarca, idMarcaLinea, cods: [producto.codTienda] });
        }

        for (const grupo of grupos.values()) {
          const familiaId =
            grupo.idRubro && grupo.idMarca
              ? await familiaDeCombinacion(tx, {
                  idRubro: grupo.idRubro,
                  idSubRubro: grupo.idSubRubro,
                  idMarca: grupo.idMarca,
                  idMarcaLinea: grupo.idMarcaLinea,
                })
              : null;
          await updatePorCodigos(tx, grupo.cods, {
            ...comun,
            idRubro: grupo.idRubro,
            idSubRubro: grupo.idSubRubro,
            idMarca: grupo.idMarca,
            idMarcaLinea: grupo.idMarcaLinea,
            familiaId,
          });
        }
        return productos.length;
      },
      { timeout: 60_000 }
    );
    return { success: true, data: { actualizados } };
  } catch (error) {
    if (error instanceof ErrorNegocio) return { success: false, error: error.message };
    console.error("[listaProductos.service] edicionMasivaListaProductos:", error);
    return { success: false, error: "No se pudieron actualizar los productos." };
  }
}

/**
 * Con historia (stock, transferencias, compras, ventas o componente de un compuesto) no se
 * puede borrar: queda `habilitado = false` (baja lógica) y devuelve los usos que lo impidieron.
 * Sin historia: borra sus reglas de reposición; los vínculos con proveedores quedan libres (FK SET NULL)
 * y precios de lista / competencia se borran en cascada.
 */
export async function eliminarProductoTienda(
  codTienda: string
): Promise<ServiceResult<{ codTienda: string; deshabilitadoPor: string[] | null }>> {
  try {
    return await prisma.$transaction(async (tx) => {
      const existe = await tx.prodPropio.findUnique({
        where: { codTienda },
        select: { codTienda: true },
      });
      if (!existe) throw new ErrorNegocio("El producto ya no existe.");
      const [movStock, transferencias, compras, ventas, componenteDe] = await Promise.all([
        tx.stockMovimiento.count({ where: { codItem: codTienda } }),
        tx.stockTransferenciaItem.count({ where: { codItem: codTienda } }),
        tx.pedidoHistoriaItem.count({ where: { codTienda } }),
        tx.comprobanteVtaItem.count({ where: { codTienda } }),
        tx.prodListaCompuesto.count({ where: { codTiendaComponente: codTienda } }),
      ]);
      const usos = [
        componenteDe > 0 && "productos compuestos que lo usan como componente",
        movStock > 0 && "movimientos de stock",
        transferencias > 0 && "transferencias",
        compras > 0 && "pedidos / compras",
        ventas > 0 && "comprobantes de venta",
      ].filter((u): u is string => Boolean(u));
      if (usos.length > 0) {
        await tx.prodPropio.update({ where: { codTienda }, data: { habilitado: false } });
        return { success: true as const, data: { codTienda, deshabilitadoPor: usos } };
      }
      await tx.prodPedMerc2.deleteMany({ where: { reposicionCodTienda: codTienda } });
      await tx.prodPropio.delete({ where: { codTienda } });
      return { success: true as const, data: { codTienda, deshabilitadoPor: null } };
    });
  } catch (error) {
    if (error instanceof ErrorNegocio) return { success: false, error: error.message };
    console.error("[listaProductos.service] eliminarProductoTienda:", error);
    return { success: false, error: "No se pudo borrar el producto." };
  }
}

// ---------------------------------------------------------------------------
// Presentaciones y colores (Selects de Agregar Item)
// ---------------------------------------------------------------------------

export async function listarPresentacionesOpciones(): Promise<OpcionCatalogoItem[]> {
  const rows = await prisma.prodPresentacion.findMany({
    orderBy: { texto: "asc" },
    select: { id: true, texto: true },
  });
  return rows.map((r) => ({ id: r.id, nombre: r.texto }));
}

export async function listarColoresOpciones(): Promise<OpcionCatalogoItem[]> {
  return prisma.prodColor.findMany({
    orderBy: { nombre: "asc" },
    select: { id: true, nombre: true },
  });
}

// ---------------------------------------------------------------------------
// Marcas (`prod_marcas`)
// ---------------------------------------------------------------------------

/** Marcas para selects: solo `id` y `nombre`, orden alfabético. */
export async function listarMarcasIdNombre(): Promise<{ id: string; nombre: string }[]> {
  return prisma.marca.findMany({
    orderBy: { nombre: "asc" },
    select: { id: true, nombre: true },
  });
}

export async function listarMarcasCatalogo(): Promise<MarcaCatalogoItem[]> {
  const rows = await prisma.marca.findMany({
    orderBy: { nombre: "asc" },
    select: {
      id: true,
      nombre: true,
      formatoCodTintometrico: true,
      codTintometrico: true,
      _count: { select: { prodTiendas: true } },
    },
  });
  return rows.map((r) => ({
    id: r.id,
    nombre: r.nombre,
    formatoCodTintometrico: r.formatoCodTintometrico,
    codTintometrico: r.codTintometrico,
    productos: r._count.prodTiendas,
  }));
}

export async function crearMarca(input: CrearMarcaInput): Promise<ServiceResult<{ id: string }>> {
  const nombre = normalizarTextoMayusculasEsAr(input.nombre);
  try {
    const created = await prisma.marca.create({
      data: {
        nombre,
        codTintometrico: input.codTintometrico,
        formatoCodTintometrico: normalizarFormato(input.formatoCodTintometrico),
      },
      select: { id: true },
    });
    return { success: true, data: created };
  } catch (error) {
    if (esErrorUnicoPrisma(error)) {
      return { success: false, error: "Ya existe una marca con ese nombre." };
    }
    console.error("[listaProductos.service] crearMarca:", error);
    return { success: false, error: "No se pudo crear la marca." };
  }
}

/**
 * Renombrar actualiza también el texto `marca` de `proveedores_prod_lista`
 * (las reglas de descuento comparan por nombre contra ese texto). `prod_lista` solo guarda `id_marca`.
 */
export async function editarMarca(input: EditarMarcaInput): Promise<ServiceResult<{ id: string }>> {
  const nombre = normalizarTextoMayusculasEsAr(input.nombre);
  const actual = await prisma.marca.findUnique({ where: { id: input.id }, select: { nombre: true } });
  if (!actual) return { success: false, error: "Marca no encontrada." };
  const renombra = actual.nombre !== nombre;
  try {
    await prisma.$transaction([
      prisma.marca.update({
        where: { id: input.id },
        data: {
          nombre,
          codTintometrico: input.codTintometrico,
          formatoCodTintometrico: normalizarFormato(input.formatoCodTintometrico),
        },
      }),
      ...(renombra
        ? [
            prisma.listaPrecioProveedor.updateMany({
              where: { marca: { equals: actual.nombre, mode: "insensitive" } },
              data: { marca: nombre },
            }),
          ]
        : []),
    ]);
    await refrescarNombresFamilia({ idMarca: input.id });
    return { success: true, data: { id: input.id } };
  } catch (error) {
    if (esErrorUnicoPrisma(error)) {
      return { success: false, error: "Ya existe una marca con ese nombre." };
    }
    console.error("[listaProductos.service] editarMarca:", error);
    return { success: false, error: "No se pudo actualizar la marca." };
  }
}

/** Solo si no tiene productos ni reglas de descuento (la FK de reglas borra en cascada). */
export async function eliminarMarca(id: string): Promise<ServiceResult<{ id: string }>> {
  const marca = await prisma.marca.findUnique({
    where: { id },
    select: {
      _count: {
        select: {
          prodTiendas: true,
          reglasDescuentosListaPrecio: true,
          reglasDescEspecialListaPrecio: true,
        },
      },
    },
  });
  if (!marca) return { success: false, error: "Marca no encontrada." };
  const c = marca._count;
  if (c.prodTiendas > 0) {
    return { success: false, error: `La marca tiene ${c.prodTiendas} producto(s) vinculado(s).` };
  }
  if (c.reglasDescuentosListaPrecio + c.reglasDescEspecialListaPrecio > 0) {
    return { success: false, error: "La marca se usa en reglas de descuento de lista de precios." };
  }
  try {
    await prisma.marca.delete({ where: { id } });
    return { success: true, data: { id } };
  } catch (error) {
    console.error("[listaProductos.service] eliminarMarca:", error);
    return { success: false, error: "No se pudo eliminar la marca." };
  }
}

// ---------------------------------------------------------------------------
// Líneas de marca (`prod_marcas_linea`)
// ---------------------------------------------------------------------------

export async function listarMarcasConLineas(): Promise<MarcaConLineasCatalogoItem[]> {
  const rows = await prisma.marca.findMany({
    orderBy: { nombre: "asc" },
    select: {
      id: true,
      nombre: true,
      lineas: {
        orderBy: { nombre: "asc" },
        select: {
          id: true,
          nombre: true,
          _count: { select: { prodTiendas: true } },
        },
      },
    },
  });
  return rows.map((marca) => ({
    id: marca.id,
    nombre: marca.nombre,
    lineas: marca.lineas.map((linea) => ({
      id: linea.id,
      nombre: linea.nombre,
      productos: linea._count.prodTiendas,
    })),
  }));
}

export async function crearLineaMarca(
  input: CrearLineaMarcaInput
): Promise<ServiceResult<{ id: string }>> {
  const marca = await prisma.marca.findUnique({
    where: { id: input.idMarca },
    select: { id: true },
  });
  if (!marca) return { success: false, error: "Marca no encontrada." };
  const nombre = normalizarTextoMayusculasEsAr(input.nombre);
  try {
    const created = await prisma.prodMarcaLinea.create({
      data: { idMarca: input.idMarca, nombre },
      select: { id: true },
    });
    return { success: true, data: created };
  } catch (error) {
    if (esErrorUnicoPrisma(error)) {
      return { success: false, error: "La marca ya tiene una línea con ese nombre." };
    }
    console.error("[listaProductos.service] crearLineaMarca:", error);
    return { success: false, error: "No se pudo crear la línea." };
  }
}

export async function editarLineaMarca(
  input: EditarLineaMarcaInput
): Promise<ServiceResult<{ id: string }>> {
  const actual = await prisma.prodMarcaLinea.findUnique({
    where: { id: input.id },
    select: { id: true },
  });
  if (!actual) return { success: false, error: "Línea no encontrada." };
  const nombre = normalizarTextoMayusculasEsAr(input.nombre);
  try {
    await prisma.prodMarcaLinea.update({
      where: { id: input.id },
      data: { nombre },
    });
    await refrescarNombresFamilia({ idMarcaLinea: input.id });
    return { success: true, data: { id: input.id } };
  } catch (error) {
    if (esErrorUnicoPrisma(error)) {
      return { success: false, error: "La marca ya tiene una línea con ese nombre." };
    }
    console.error("[listaProductos.service] editarLineaMarca:", error);
    return { success: false, error: "No se pudo actualizar la línea." };
  }
}

/** Bloqueada si algún `prod_lista` apunta a la línea. */
export async function eliminarLineaMarca(id: string): Promise<ServiceResult<{ id: string }>> {
  const linea = await prisma.prodMarcaLinea.findUnique({
    where: { id },
    select: { _count: { select: { prodTiendas: true } } },
  });
  if (!linea) return { success: false, error: "Línea no encontrada." };
  if (linea._count.prodTiendas > 0) {
    return {
      success: false,
      error: `La línea tiene ${linea._count.prodTiendas} producto(s) vinculado(s).`,
    };
  }
  try {
    await prisma.prodMarcaLinea.delete({ where: { id } });
    return { success: true, data: { id } };
  } catch (error) {
    console.error("[listaProductos.service] eliminarLineaMarca:", error);
    return { success: false, error: "No se pudo eliminar la línea." };
  }
}

// ---------------------------------------------------------------------------
// Rubros (`prod_rubros`) y sub-rubros (`prod_sub_rubros`); `prod_lista` los referencia por FK
// ---------------------------------------------------------------------------

export async function listarRubrosCatalogo(): Promise<RubroCatalogoItem[]> {
  const rubros = await prisma.prodRubro.findMany({
    orderBy: { nombre: "asc" },
    select: {
      id: true,
      nombre: true,
      _count: { select: { prodPropios: true } },
      subRubros: {
        orderBy: { nombre: "asc" },
        select: { id: true, nombre: true, _count: { select: { prodPropios: true } } },
      },
    },
  });
  return rubros.map((r) => ({
    id: r.id,
    nombre: r.nombre,
    productos: r._count.prodPropios,
    subRubros: r.subRubros.map((s) => ({ id: s.id, nombre: s.nombre, productos: s._count.prodPropios })),
  }));
}

export async function crearRubro(input: CrearRubroInput): Promise<ServiceResult<{ id: string }>> {
  const nombre = normalizarTextoMayusculasEsAr(input.nombre);
  try {
    const created = await prisma.prodRubro.create({ data: { nombre }, select: { id: true } });
    return { success: true, data: created };
  } catch (error) {
    if (esErrorUnicoPrisma(error)) {
      return { success: false, error: "Ya existe un rubro con ese nombre." };
    }
    console.error("[listaProductos.service] crearRubro:", error);
    return { success: false, error: "No se pudo crear el rubro." };
  }
}

/** Renombrar actualiza también el texto `proveedores_prod_lista.rubro` (listas de proveedor). */
export async function editarRubro(input: EditarRubroInput): Promise<ServiceResult<{ id: string }>> {
  const nombre = normalizarTextoMayusculasEsAr(input.nombre);
  const actual = await prisma.prodRubro.findUnique({
    where: { id: input.id },
    select: { nombre: true },
  });
  if (!actual) return { success: false, error: "Rubro no encontrado." };
  if (actual.nombre === nombre) return { success: true, data: { id: input.id } };
  try {
    await prisma.$transaction([
      prisma.prodRubro.update({ where: { id: input.id }, data: { nombre } }),
      prisma.listaPrecioProveedor.updateMany({
        where: { rubro: { equals: actual.nombre, mode: "insensitive" } },
        data: { rubro: nombre },
      }),
    ]);
    await refrescarNombresFamilia({ idRubro: input.id });
    return { success: true, data: { id: input.id } };
  } catch (error) {
    if (esErrorUnicoPrisma(error)) {
      return { success: false, error: "Ya existe un rubro con ese nombre." };
    }
    console.error("[listaProductos.service] editarRubro:", error);
    return { success: false, error: "No se pudo actualizar el rubro." };
  }
}

/**
 * Solo si ningún producto lo usa y no tiene reglas de descuento (la FK de reglas borra en cascada).
 * Sus sub-rubros (sin productos, porque el rubro no tiene) se borran en cascada.
 */
export async function eliminarRubro(id: string): Promise<ServiceResult<{ id: string }>> {
  const rubro = await prisma.prodRubro.findUnique({
    where: { id },
    select: {
      _count: { select: { prodPropios: true, reglasDescuentos: true, reglasDescEspecial: true } },
    },
  });
  if (!rubro) return { success: false, error: "Rubro no encontrado." };
  const productos = rubro._count.prodPropios;
  if (productos > 0) {
    return { success: false, error: `El rubro tiene ${productos} producto(s).` };
  }
  if (rubro._count.reglasDescuentos + rubro._count.reglasDescEspecial > 0) {
    return { success: false, error: "El rubro se usa en reglas de descuento de lista de precios." };
  }
  try {
    await prisma.prodRubro.delete({ where: { id } });
    return { success: true, data: { id } };
  } catch (error) {
    console.error("[listaProductos.service] eliminarRubro:", error);
    return { success: false, error: "No se pudo eliminar el rubro." };
  }
}

export async function crearSubRubro(input: CrearSubRubroInput): Promise<ServiceResult<{ id: string }>> {
  const nombre = normalizarTextoMayusculasEsAr(input.nombre);
  const rubro = await prisma.prodRubro.findUnique({ where: { id: input.idRubro }, select: { id: true } });
  if (!rubro) return { success: false, error: "Rubro no encontrado." };
  try {
    const created = await prisma.prodSubRubro.create({
      data: { idRubro: rubro.id, nombre },
      select: { id: true },
    });
    return { success: true, data: created };
  } catch (error) {
    if (esErrorUnicoPrisma(error)) {
      return { success: false, error: "El rubro ya tiene un sub-rubro con ese nombre." };
    }
    console.error("[listaProductos.service] crearSubRubro:", error);
    return { success: false, error: "No se pudo crear el sub-rubro." };
  }
}

export async function editarSubRubro(input: EditarSubRubroInput): Promise<ServiceResult<{ id: string }>> {
  const nombre = normalizarTextoMayusculasEsAr(input.nombre);
  try {
    await prisma.prodSubRubro.update({ where: { id: input.id }, data: { nombre } });
    await refrescarNombresFamilia({ idSubRubro: input.id });
    return { success: true, data: { id: input.id } };
  } catch (error) {
    if (esErrorPrisma(error, "P2025")) return { success: false, error: "Sub-rubro no encontrado." };
    if (esErrorUnicoPrisma(error)) {
      return { success: false, error: "El rubro ya tiene un sub-rubro con ese nombre." };
    }
    console.error("[listaProductos.service] editarSubRubro:", error);
    return { success: false, error: "No se pudo actualizar el sub-rubro." };
  }
}

/** Bloqueado si algún producto lo usa (FK Restrict). */
export async function eliminarSubRubro(id: string): Promise<ServiceResult<{ id: string }>> {
  const sub = await prisma.prodSubRubro.findUnique({
    where: { id },
    select: { _count: { select: { prodPropios: true } } },
  });
  if (!sub) return { success: false, error: "Sub-rubro no encontrado." };
  if (sub._count.prodPropios > 0) {
    return { success: false, error: `El sub-rubro tiene ${sub._count.prodPropios} producto(s).` };
  }
  try {
    await prisma.prodSubRubro.delete({ where: { id } });
    return { success: true, data: { id } };
  } catch (error) {
    console.error("[listaProductos.service] eliminarSubRubro:", error);
    return { success: false, error: "No se pudo eliminar el sub-rubro." };
  }
}
