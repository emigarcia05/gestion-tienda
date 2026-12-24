"use server";

import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { filtroTexto } from "@/lib/busqueda";
import { getRol } from "@/lib/sesion";
import { PERMISOS, puede } from "@/lib/permisos";
import type { ActionResult } from "@/lib/types";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { upsertPedidoMercaderiaReposicionConfig } from "@/services/pedidosEnvio.service";
import {
  obtenerReglaReposicionCorp,
  validarPisoReposicionCorp,
} from "@/services/reposicionCorp.service";
import { buildMapBultosProdTienda, guardarBultoProdTienda } from "@/services/tiendaBultos.service";
import { REVALIDATE_CX_COMPRA } from "@/lib/gestionProductosRoutes";
import {
  productosReposicionSelectorSchema,
  reposicionFormaPedidoVendedorSchema,
  sucursalReposicionSchema,
  type ReposicionFormaPedido,
  type ReposicionFormaPedidoVendedor,
} from "@/lib/validations/reposicion";

export type SucursalReposicion = "guaymallen" | "maipu";

export type FormaPedirReposicionOption = ReposicionFormaPedido | "";

export interface ItemReposicion {
  /** Clave estable de fila tienda (= `prod_lista.cod_tienda`). El nombre conserva compatibilidad con la UI */
  idListaTienda: string;
  codExt: string;
  codTienda: string;
  descripcionTienda: string | null;
  stock: number;
  idProveedor: string | null;
  nombreProveedor: string | null;
  /** Id de fila `prod_ped_merc` (tipo REPOSICION). */
  idReposicion: string | null;
  formaPedir: FormaPedirReposicionOption;
  puntoReposicion: number;
  /** `reposicion_cant_conf` (regla: cant. fija / tope máximo). */
  cant: number;
  /** `reposicion_cant_pedir` en `prod_ped_merc2` (cantidad pedida del pedido Reposición). */
  cantPedidaReposicion: number;
  /** Cantidad a pedir recalculada (stock / forma); misma regla que Generar pedido. */
  cantPedir: number;
  /** Unidades por bulto (`prod_lista.bulto`). `null` = vacío. */
  bulto: number | null;
  /** Hay piso corporativo: no se puede borrar la config de sucursal. */
  tienePisoCorp?: boolean;
  pisoCorp?: {
    forma: ReposicionFormaPedidoVendedor;
    punto: number;
    cantConf: number;
  } | null;
}

async function sucursalPedidoHabilitada(codigo: SucursalReposicion): Promise<boolean> {
  const row = await prisma.sucursal.findUnique({
    where: { codigo },
    select: { pedido: true },
  });
  return row?.pedido === true;
}

export interface ItemSelectorReposicion {
  /** Igual que `ItemReposicion.idListaTienda` (= `cod_tienda`). */
  idListaTienda: string;
  codExt: string;
  codTienda: string;
  descripcionTienda: string | null;
}

const SELECTOR_LIMIT = 300;
const getProductosReposicionSelectorSchema = z.object({
  sucursal: sucursalReposicionSchema.nullable(),
  q: z.string().max(500).optional().default(""),
  bultoReferencia: z.preprocess(
    (v) => (v === undefined || v === "" ? null : v),
    z.coerce.number().int().min(1).nullable()
  ),
});

/**
 * Productos de lista_tienda con proveedor para el selector del modal "Agregar configuración".
 * Con `bultoReferencia` (solo POR_BULTO) incluye ítems con `bulto` vacío o igual (al guardar se persiste ese valor);
 * sin él no filtra por bulto.
 * Búsqueda por descripción; máximo SELECTOR_LIMIT resultados.
 */
export async function getProductosReposicionSelector(
  raw: unknown
): Promise<ItemSelectorReposicion[]> {
  const rol = await getRol();
  if (!puede(rol, PERMISOS.pedidos.acceso)) return [];
  const parsed = getProductosReposicionSelectorSchema.safeParse(raw);
  if (!parsed.success) return [];
  const { sucursal, bultoReferencia } = parsed.data;
  if (!sucursal) return [];
  if (!(await sucursalPedidoHabilitada(sucursal))) return [];
  const parsedQ = productosReposicionSelectorSchema.safeParse({ q: parsed.data.q });
  const qNorm = parsedQ.success ? parsedQ.data.q : "";

  const textFilter = filtroTexto(qNorm, ["descripcionTienda", "codTienda"]);
  const whereParts: Prisma.ProdPropioWhereInput[] = [
    { habilitado: true },
    {
      listaPreciosProveedores: {
        some: {
          habilitado: true,
          proveedor: { esFabrica: false },
        },
      },
    },
  ];
  if (bultoReferencia != null) {
    whereParts.push({ OR: [{ bulto: null }, { bulto: bultoReferencia }] });
  }
  if (textFilter.AND?.length) whereParts.push(textFilter);
  const where: Prisma.ProdPropioWhereInput = { AND: whereParts };

  const rows = await prisma.prodPropio.findMany({
    where,
    orderBy: { descripcionTienda: "asc" },
    take: SELECTOR_LIMIT,
  });

  return rows.map((r) => ({
      idListaTienda: r.codTienda,
      codExt: "",
      codTienda: r.codTienda,
      descripcionTienda: r.descripcionTienda,
    }));
}

const upsertReglaSchema = z.object({
  sucursalCodigo: z.enum(["guaymallen", "maipu"]),
  codTienda: z.string().min(1, "Código tienda requerido"),
  formaPedir: reposicionFormaPedidoVendedorSchema,
  puntoReposicion: z.number().int().min(0, "Punto reposición inválido"),
  cant: z.number().int().min(1, "Cant. reposición requerida"),
  unidadesPorBulto: z.number().int().min(1).max(1_000_000).optional(),
});

/**
 * Crea o actualiza la regla de reposición para (sucursal, cod_tienda),
 * resolviendo proveedor/cod_ext vigentes desde `prod_lista`.
 * Validación estricta: no guarda nada si falta Forma/Punto/Cant.
 */
export async function upsertReglaReposicion(raw: unknown): Promise<ActionResult<void>> {
  const rol = await getRol();
  if (!puede(rol, PERMISOS.pedidos.acceso)) {
    return { ok: false, error: "Sin acceso." };
  }
  const parsed = upsertReglaSchema.safeParse(raw);
  if (!parsed.success) {
    const msg = parsed.error.flatten().fieldErrors;
    const first = Object.values(msg).flat().find(Boolean);
    return { ok: false, error: (first as string) ?? "Datos inválidos." };
  }
  const { sucursalCodigo, codTienda, formaPedir, puntoReposicion, cant, unidadesPorBulto } =
    parsed.data;
  if (!(await sucursalPedidoHabilitada(sucursalCodigo))) {
    return { ok: false, error: "La sucursal no está habilitada para pedidos." };
  }
  if (formaPedir === "POR_BULTO") {
    if (unidadesPorBulto != null) {
      const saved = await guardarBultoProdTienda(codTienda, unidadesPorBulto);
      if (!saved.success) {
        return { ok: false, error: saved.error };
      }
    }
    const bultosMap = await buildMapBultosProdTienda([codTienda]);
    const bulto = bultosMap.get(codTienda);
    if (bulto == null || bulto < 1) {
      return {
        ok: false,
        error: "Completá Un. por bulto.",
      };
    }
  }

  const bultosMapPiso = await buildMapBultosProdTienda([codTienda]);
  const violaPiso = await validarPisoReposicionCorp({
    codTienda,
    formaPedir,
    puntoReposicion,
    cant,
    bulto: bultosMapPiso.get(codTienda) ?? null,
  });
  if (violaPiso) {
    return { ok: false, error: violaPiso };
  }

  try {
    const result = await upsertPedidoMercaderiaReposicionConfig({
      sucursal: sucursalCodigo,
      codTienda,
      formaPedir,
      puntoReposicion,
      cantConf: cant,
    });
    if (!result.ok) return { ok: false, error: result.error };
    revalidatePath("/ventas/compras/pedir-mercaderia");
    if (formaPedir === "POR_BULTO" && unidadesPorBulto != null) {
      for (const path of REVALIDATE_CX_COMPRA) {
        revalidatePath(path);
      }
    }
    return { ok: true, data: undefined };
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : "Error al guardar la regla.";
    return { ok: false, error: message };
  }
}

const deleteReglaSchema = z.object({
  id: z.string().uuid("ID de regla inválido"),
});

/**
 * Elimina la regla de reposición por ID.
 */
export async function deleteReglaReposicion(raw: unknown): Promise<ActionResult<void>> {
  const rol = await getRol();
  if (!puede(rol, PERMISOS.pedidos.acceso)) {
    return { ok: false, error: "Sin acceso." };
  }
  const parsed = deleteReglaSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: "ID inválido." };
  }
  try {
    const fila = await prisma.prodPedMerc2.findFirst({
      where: { id: parsed.data.id, tipoDePedido: "REPOSICION" },
      select: { reposicionCodTienda: true },
    });
    const cod = (fila?.reposicionCodTienda ?? "").trim();
    if (cod) {
      const corp = await obtenerReglaReposicionCorp(cod);
      if (corp) {
        return {
          ok: false,
          error: "No se puede borrar una configuración hecha desde REPOSICION CORP.",
        };
      }
    }
    await prisma.prodPedMerc2.deleteMany({
      where: { id: parsed.data.id, tipoDePedido: "REPOSICION" },
    });
    revalidatePath("/ventas/compras/pedir-mercaderia");
    return { ok: true, data: undefined };
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : "Error al eliminar la regla.";
    return { ok: false, error: message };
  }
}
