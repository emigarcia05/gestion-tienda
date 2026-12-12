import type { NotificacionTipo } from "@prisma/client";
import { fmtCantidad } from "@/lib/cantidadUnDecimal";
import { prisma } from "@/lib/prisma";
import { exigirPersonalDeSesion } from "@/services/facturaSucursalAutorizada.service";
import { buildMapSaldoStockPorSucursal } from "@/services/stockMovimientos.service";
import type { ServiceResult } from "@/types";

export type NotificacionDto = {
  id: string;
  tipo: NotificacionTipo;
  /** Módulo de la app al que pertenece el aviso (columna MÓDULO). */
  moduloEtiqueta: string;
  titulo: string;
  mensaje: string;
  createdAtIso: string;
  leida: boolean;
  transferenciaId: string | null;
  /** Ítem del pedido `STOCK_CONFIRMAR`. Acceder abre Control Stock con este código. */
  codTienda: string | null;
  /** Requiere acción (aceptar / rectificar / eliminar) de esta sucursal. */
  accionable: boolean;
};

function moduloEtiquetaDesdeTipo(tipo: NotificacionTipo): string {
  switch (tipo) {
    case "TRANSF_PENDIENTE":
    case "TRANSF_ACEPTADA":
    case "TRANSF_RECHAZADA":
    case "TRANSF_CANCELADA":
      return "TRANS. DEPÓSITOS";
    case "STOCK_CONFIRMAR":
      return "CONTROL STOCK";
  }
}

export type NotificacionesSucursal = {
  noLeidas: number;
  items: NotificacionDto[];
};

const LISTADO_MAX = 50;

/** Notificaciones de la sucursal: no leídas primero, luego las más recientes. */
export async function listarNotificacionesSucursal(
  sucursalCodigo: string
): Promise<ServiceResult<NotificacionesSucursal>> {
  try {
    const sucursal = await prisma.sucursal.findUnique({
      where: { codigo: sucursalCodigo },
      select: { id: true },
    });
    if (!sucursal) return { success: true, data: { noLeidas: 0, items: [] } };

    const [noLeidas, rows] = await Promise.all([
      prisma.notificacion.count({
        where: { sucursalId: sucursal.id, leidaAt: null },
      }),
      prisma.notificacion.findMany({
        where: { sucursalId: sucursal.id },
        orderBy: [{ leidaAt: { sort: "desc", nulls: "first" } }, { createdAt: "desc" }],
        take: LISTADO_MAX,
        select: {
          id: true,
          tipo: true,
          titulo: true,
          mensaje: true,
          createdAt: true,
          leidaAt: true,
          transferenciaId: true,
          codTienda: true,
          transferencia: { select: { estado: true } },
        },
      }),
    ]);

    return {
      success: true,
      data: {
        noLeidas,
        items: rows.map((n) => ({
          id: n.id,
          tipo: n.tipo,
          moduloEtiqueta: moduloEtiquetaDesdeTipo(n.tipo),
          titulo: n.titulo,
          mensaje: n.mensaje,
          createdAtIso: n.createdAt.toISOString(),
          leida: n.leidaAt !== null,
          transferenciaId: n.transferenciaId,
          codTienda: n.codTienda,
          accionable:
            n.tipo === "TRANSF_PENDIENTE" &&
            (n.transferencia?.estado === "EMITIDO_PENDIENTE" ||
              n.transferencia?.estado === "RECTIFICADO_PENDIENTE"),
        })),
      },
    };
  } catch (e) {
    console.error("[listarNotificacionesSucursal]", e);
    return { success: false, error: "No se pudieron cargar las notificaciones." };
  }
}

/**
 * Marca leída una notificación informativa de la sucursal del usuario.
 * Las `TRANSF_PENDIENTE` se cierran solas al resolver la transferencia.
 */
export async function marcarNotificacionLeida(
  id: string,
  personalId: number
): Promise<ServiceResult<void>> {
  try {
    const usuario = await prisma.globalPersonal.findUnique({
      where: { idPersonal: personalId },
      select: { sucursalDefault: { select: { id: true } } },
    });
    const sucursalId = usuario?.sucursalDefault?.id;
    if (!sucursalId) {
      return { success: false, error: "El usuario no tiene sucursal asignada." };
    }
    await prisma.notificacion.updateMany({
      where: {
        id,
        sucursalId,
        leidaAt: null,
        tipo: { not: "TRANSF_PENDIENTE" },
      },
      data: { leidaAt: new Date(), leidaPorId: personalId },
    });
    return { success: true, data: undefined };
  } catch (e) {
    console.error("[marcarNotificacionLeida]", e);
    return { success: false, error: "No se pudo marcar la notificación." };
  }
}

/**
 * Avisa a una sucursal para que corrobore el saldo de un ítem.
 * Si ya hay un pedido sin leer del mismo ítem, no crea otro.
 */
export async function pedirConfirmacionStockSucursal(input: {
  codTienda: string;
  sucursalCodigo: string;
  personalId: number;
}): Promise<ServiceResult<void>> {
  const personalOk = await exigirPersonalDeSesion(input.personalId);
  if (!personalOk.success) return personalOk;
  try {
    const [sucursal, producto, quienPide] = await Promise.all([
      prisma.sucursal.findUnique({
        where: { codigo: input.sucursalCodigo },
        select: { id: true, nombre: true },
      }),
      prisma.prodPropio.findUnique({
        where: { codTienda: input.codTienda },
        select: { codTienda: true, descripcionTienda: true },
      }),
      prisma.globalPersonal.findUnique({
        where: { idPersonal: input.personalId },
        select: { nombrePersonal: true },
      }),
    ]);
    if (!sucursal) return { success: false, error: "No se encontró la sucursal." };
    if (!producto) return { success: false, error: "No se encontró el producto." };

    const yaPedida = await prisma.notificacion.findFirst({
      where: {
        tipo: "STOCK_CONFIRMAR",
        sucursalId: sucursal.id,
        codTienda: producto.codTienda,
        leidaAt: null,
      },
      select: { id: true },
    });
    if (yaPedida) {
      return {
        success: false,
        error: "Esa sucursal ya tiene un pedido sin leer para este ítem.",
      };
    }

    const saldos = await buildMapSaldoStockPorSucursal([producto.codTienda], sucursal.id);
    const stock = saldos.get(producto.codTienda) ?? 0;
    const descripcion = producto.descripcionTienda?.trim() || producto.codTienda;
    const quien = quienPide?.nombrePersonal?.trim() || "Una sucursal";

    await prisma.notificacion.create({
      data: {
        tipo: "STOCK_CONFIRMAR",
        sucursalId: sucursal.id,
        codTienda: producto.codTienda,
        titulo: "Confirmar stock",
        mensaje: `${quien} pide confirmar el stock de ${descripcion} (${producto.codTienda}). En ${sucursal.nombre} figura ${fmtCantidad(stock)}.`,
      },
    });
    return { success: true, data: undefined };
  } catch (e) {
    console.error("[pedirConfirmacionStockSucursal]", e);
    return { success: false, error: "No se pudo pedir la confirmación de stock." };
  }
}
