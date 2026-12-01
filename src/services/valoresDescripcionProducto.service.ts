import { prisma } from "@/lib/prisma";
import {
  sugerirCatalogoDesdeDescripcion,
  type CatalogosSugerenciaProducto,
  type SugerenciaCatalogoProducto,
} from "@/lib/sugerirCatalogoProducto";
import { asegurarFamiliaCombinacion } from "@/services/prodProducto.service";
import type { ServiceResult } from "@/types";

const CHUNK = 400;

type Valores = {
  idRubro: string | null;
  idSubRubro: string | null;
  idMarca: string | null;
  idMarcaLinea: string | null;
  idColor: string | null;
  idPresentacion: string | null;
};

type Cambio = Valores & {
  codTienda: string;
  /** La combinación rubro + sub-rubro + marca + línea cambió y hay rubro y marca. */
  familiaCambia: boolean;
};

type Producto = Valores & {
  codTienda: string;
  descripcion: string | null;
};

function chunk<T>(items: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}

function hijoValido(
  idPadre: string | null,
  idHijo: string | null,
  padres: { id: string; hijos: { id: string }[] }[]
): string | null {
  if (!idPadre || !idHijo) return null;
  const padre = padres.find((item) => item.id === idPadre);
  if (!padre?.hijos.some((hijo) => hijo.id === idHijo)) return null;
  return idHijo;
}

/**
 * Completa cada columna solo si la descripción nombra ese catálogo.
 * Si no hay coincidencia, el valor actual queda. Un sub-rubro o una línea
 * que no pertenecen al padre resultante pasan a vacío.
 */
function resolverCambio(
  producto: Producto,
  sugerido: SugerenciaCatalogoProducto,
  catalogos: CatalogosSugerenciaProducto
): Cambio | null {
  const idRubro = sugerido.idRubro ?? producto.idRubro;
  const idMarca = sugerido.idMarca ?? producto.idMarca;
  const idSubRubro = hijoValido(
    idRubro,
    sugerido.idSubRubro ?? producto.idSubRubro,
    catalogos.rubros.map((rubro) => ({ id: rubro.id, hijos: rubro.subRubros }))
  );
  const idMarcaLinea = hijoValido(
    idMarca,
    sugerido.idMarcaLinea ?? producto.idMarcaLinea,
    catalogos.marcas.map((marca) => ({ id: marca.id, hijos: marca.lineas }))
  );
  const idColor = sugerido.idColor ?? producto.idColor;
  const idPresentacion = sugerido.idPresentacion ?? producto.idPresentacion;

  const combinacionCambia =
    idRubro !== producto.idRubro ||
    idSubRubro !== producto.idSubRubro ||
    idMarca !== producto.idMarca ||
    idMarcaLinea !== producto.idMarcaLinea;
  const cambia =
    combinacionCambia || idColor !== producto.idColor || idPresentacion !== producto.idPresentacion;
  if (!cambia) return null;

  return {
    codTienda: producto.codTienda,
    idRubro,
    idSubRubro,
    idMarca,
    idMarcaLinea,
    idColor,
    idPresentacion,
    familiaCambia: combinacionCambia && Boolean(idRubro && idMarca),
  };
}

function claveCambio(cambio: Cambio): string {
  return [
    cambio.idRubro ?? "-",
    cambio.idSubRubro ?? "-",
    cambio.idMarca ?? "-",
    cambio.idMarcaLinea ?? "-",
    cambio.idColor ?? "-",
    cambio.idPresentacion ?? "-",
    cambio.familiaCambia ? "1" : "0",
  ].join("|");
}

/**
 * Recorre `prod_lista` y guarda rubro, sub-rubro, marca, línea, color y
 * presentación cuando el nombre está en `descripcion`. Misma lectura que
 * Nuevo Item (`sugerirCatalogoDesdeDescripcion`). No vacía un dato que el
 * texto no nombra. Si cambia la combinación y hay rubro y marca, mueve
 * `familia_id`.
 */
export async function actualizarValoresDesdeDescripcion(): Promise<
  ServiceResult<{ revisados: number; actualizados: number }>
> {
  try {
    const [rubros, marcas, colores, presentaciones, productos] = await Promise.all([
      prisma.prodRubro.findMany({
        select: { id: true, nombre: true, subRubros: { select: { id: true, nombre: true } } },
      }),
      prisma.marca.findMany({
        select: { id: true, nombre: true, lineas: { select: { id: true, nombre: true } } },
      }),
      prisma.prodColor.findMany({ select: { id: true, nombre: true } }),
      prisma.prodPresentacion.findMany({ select: { id: true, texto: true } }),
      prisma.prodPropio.findMany({
        select: {
          codTienda: true,
          descripcionTienda: true,
          idRubro: true,
          idSubRubro: true,
          idMarca: true,
          idMarcaLinea: true,
          idColor: true,
          idPresentacion: true,
        },
      }),
    ]);

    const catalogos: CatalogosSugerenciaProducto = {
      rubros,
      marcas,
      colores,
      presentaciones: presentaciones.map((item) => ({ id: item.id, nombre: item.texto })),
    };

    const cambios: Cambio[] = [];
    for (const producto of productos) {
      const cambio = resolverCambio(
        {
          codTienda: producto.codTienda,
          descripcion: producto.descripcionTienda,
          idRubro: producto.idRubro,
          idSubRubro: producto.idSubRubro,
          idMarca: producto.idMarca,
          idMarcaLinea: producto.idMarcaLinea,
          idColor: producto.idColor,
          idPresentacion: producto.idPresentacion,
        },
        sugerirCatalogoDesdeDescripcion(producto.descripcionTienda, catalogos),
        catalogos
      );
      if (cambio) cambios.push(cambio);
    }

    const grupos = new Map<string, { base: Cambio; codigos: string[] }>();
    for (const cambio of cambios) {
      const clave = claveCambio(cambio);
      const grupo = grupos.get(clave);
      if (grupo) grupo.codigos.push(cambio.codTienda);
      else grupos.set(clave, { base: cambio, codigos: [cambio.codTienda] });
    }

    let actualizados = 0;
    for (const { base, codigos } of grupos.values()) {
      let familiaId: string | undefined;
      if (base.familiaCambia && base.idRubro && base.idMarca) {
        const idRubro = base.idRubro;
        const idMarca = base.idMarca;
        familiaId = await prisma.$transaction((tx) =>
          asegurarFamiliaCombinacion(tx, {
            idRubro,
            idSubRubro: base.idSubRubro,
            idMarca,
            idMarcaLinea: base.idMarcaLinea,
          })
        );
      }
      for (const lote of chunk(codigos, CHUNK)) {
        const res = await prisma.prodPropio.updateMany({
          where: { codTienda: { in: lote } },
          data: {
            idRubro: base.idRubro,
            idSubRubro: base.idSubRubro,
            idMarca: base.idMarca,
            idMarcaLinea: base.idMarcaLinea,
            idColor: base.idColor,
            idPresentacion: base.idPresentacion,
            ...(familiaId ? { familiaId } : {}),
          },
        });
        actualizados += res.count;
      }
    }

    return { success: true, data: { revisados: productos.length, actualizados } };
  } catch (error: unknown) {
    console.error(
      "[valoresDescripcion]",
      error instanceof Error ? error.name : "error"
    );
    return { success: false, error: "No se pudieron actualizar los valores desde la descripción." };
  }
}
