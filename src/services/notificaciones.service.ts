import type { NotificacionTipo } from "@prisma/client";
import {
  cantidadDesdePrisma,
  fmtCantidad,
  redondearCantidadUnDecimal,
} from "@/lib/cantidadUnDecimal";
import { prisma } from "@/lib/prisma";
import { exigirPersonalDeSesion } from "@/services/facturaSucursalAutorizada.service";
import {
  buildMapSaldoStockPorSucursal,
  confirmarAjusteControlStock,
} from "@/services/stockMovimientos.service";
import { crearStockTransferencia } from "@/services/stockTransferencias.service";
import type { ServiceResult } from "@/types";

export type NotificacionDto = {
  id: string;
  tipo: NotificacionTipo;
  /** Columna NOTIFICACIÓN: TRANSFERENCIA o STOCK. */
  notificacionEtiqueta: string;
  /** Columna TAREA. */
  tareaEtiqueta: string;
  emiteSucursal: string;
  emiteUsuario: string;
  /** Sucursal destinataria del aviso. */
  recibeSucursal: string;
  /** Quien ya lo abrió; vacío si nadie lo leyó. */
  recibeUsuario: string;
  titulo: string;
  mensaje: string;
  createdAtIso: string;
  leida: boolean;
  transferenciaId: string | null;
  /** Ítem de un aviso de stock. */
  codTienda: string | null;
  /** Requiere acción (aceptar / rectificar / eliminar) de esta sucursal. */
  accionable: boolean;
  /**
   * Interrumpe con el cartel. EMITIÓ TRANS. y toda CONSULTA STOCK.
   * CORRIGIÓ TRANS. no.
   */
  urgente: boolean;
};

function notificacionEtiquetaDesdeTipo(tipo: NotificacionTipo): string {
  switch (tipo) {
    case "TRANSF_PENDIENTE":
    case "TRANSF_ACEPTADA":
    case "TRANSF_RECHAZADA":
    case "TRANSF_CANCELADA":
      return "TRANSFERENCIA";
    case "STOCK_CONFIRMAR":
    case "STOCK_CONFIRMADO":
    case "STOCK_CORREGIDO":
    case "STOCK_RESERVAR":
      return "CONSULTA STOCK";
  }
}

/** EMITIÓ TRANS. (versión 1) y las consultas de stock. Una rectificación no. */
function esNotificacionUrgente(
  tipo: NotificacionTipo,
  version: number | null,
  estado: string | null
): boolean {
  switch (tipo) {
    case "TRANSF_PENDIENTE":
      return !((version != null && version > 1) || estado === "RECTIFICADO_PENDIENTE");
    case "STOCK_CONFIRMAR":
    case "STOCK_CONFIRMADO":
    case "STOCK_CORREGIDO":
    case "STOCK_RESERVAR":
      return true;
    case "TRANSF_ACEPTADA":
    case "TRANSF_RECHAZADA":
    case "TRANSF_CANCELADA":
      return false;
  }
}

function tareaEtiquetaDesdeTipo(
  tipo: NotificacionTipo,
  version: number | null,
  estado: string | null
): string {
  switch (tipo) {
    case "STOCK_CONFIRMAR":
      return "PIDE CONFIRMAR STOCK";
    case "STOCK_CONFIRMADO":
      return "CONFIRMA STOCK";
    case "STOCK_CORREGIDO":
      return "CORRIGE STOCK";
    case "STOCK_RESERVAR":
      return "PIDE RESERVAR";
    case "TRANSF_ACEPTADA":
    case "TRANSF_RECHAZADA":
      return "ACEPTÓ TRANS.";
    case "TRANSF_CANCELADA":
      return "ELIMINÓ TRANS.";
    case "TRANSF_PENDIENTE":
      return (version != null && version > 1) || estado === "RECTIFICADO_PENDIENTE"
        ? "CORRIGIÓ TRANS."
        : "EMITIÓ TRANS.";
  }
}

export type NotificacionesSucursal = {
  noLeidas: number;
  items: NotificacionDto[];
};

const LISTADO_MAX = 50;

type AvisoListado = {
  tipo: NotificacionTipo;
  sucursalEmite: { nombre: string } | null;
  personalEmite: { nombrePersonal: string } | null;
  transferencia: {
    estado: string;
    creadaPor: { nombrePersonal: string; sucursalPorDefecto: string | null };
    resueltaPor: { nombrePersonal: string } | null;
    sucursalOrigen: { id: string; codigo: string; nombre: string };
    sucursalDestino: { id: string; codigo: string; nombre: string };
    sucursalConfirma: { id: string; codigo: string; nombre: string };
  } | null;
};

function sucursalDeQuienCreo(t: NonNullable<AvisoListado["transferencia"]>): string {
  const codigo = t.creadaPor.sucursalPorDefecto;
  if (codigo === t.sucursalOrigen.codigo) return t.sucursalOrigen.nombre;
  if (codigo === t.sucursalDestino.codigo) return t.sucursalDestino.nombre;
  return t.sucursalConfirma.id === t.sucursalOrigen.id
    ? t.sucursalDestino.nombre
    : t.sucursalOrigen.nombre;
}

/** Sucursal y usuario que originaron el aviso. En stock sale de la fila; en transferencias, de la versión. */
function quienEmite(n: AvisoListado): { sucursal: string; usuario: string } {
  const usuarioStock = n.personalEmite?.nombrePersonal?.trim() ?? "";
  const sucursalStock = n.sucursalEmite?.nombre?.trim() ?? "";
  if (usuarioStock || sucursalStock) {
    return { sucursal: sucursalStock, usuario: usuarioStock };
  }
  const t = n.transferencia;
  if (!t) return { sucursal: "", usuario: "" };
  if (n.tipo === "TRANSF_ACEPTADA" || n.tipo === "TRANSF_RECHAZADA") {
    return {
      sucursal: t.sucursalConfirma.nombre,
      usuario: t.resueltaPor?.nombrePersonal?.trim() || t.creadaPor.nombrePersonal.trim(),
    };
  }
  return {
    sucursal: sucursalDeQuienCreo(t),
    usuario: t.creadaPor.nombrePersonal.trim(),
  };
}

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
          sucursal: { select: { nombre: true } },
          sucursalEmite: { select: { nombre: true } },
          personalEmite: { select: { nombrePersonal: true } },
          leidaPor: { select: { nombrePersonal: true } },
          transferencia: {
            select: {
              estado: true,
              version: true,
              creadaPor: { select: { nombrePersonal: true, sucursalPorDefecto: true } },
              resueltaPor: { select: { nombrePersonal: true } },
              sucursalOrigen: { select: { id: true, codigo: true, nombre: true } },
              sucursalDestino: { select: { id: true, codigo: true, nombre: true } },
              sucursalConfirma: { select: { id: true, codigo: true, nombre: true } },
            },
          },
        },
      }),
    ]);

    return {
      success: true,
      data: {
        noLeidas,
        items: rows.map((n) => {
          const quien = quienEmite(n);
          return {
            id: n.id,
            tipo: n.tipo,
            notificacionEtiqueta: notificacionEtiquetaDesdeTipo(n.tipo),
            tareaEtiqueta: tareaEtiquetaDesdeTipo(
              n.tipo,
              n.transferencia?.version ?? null,
              n.transferencia?.estado ?? null
            ),
            emiteSucursal: quien.sucursal,
            emiteUsuario: quien.usuario,
            recibeSucursal: n.sucursal.nombre,
            recibeUsuario: n.leidaPor?.nombrePersonal?.trim() ?? "",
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
            urgente: esNotificacionUrgente(
              n.tipo,
              n.transferencia?.version ?? null,
              n.transferencia?.estado ?? null
            ),
          };
        }),
      },
    };
  } catch (e) {
    console.error("[listarNotificacionesSucursal]", e);
    return { success: false, error: "No se pudieron cargar las notificaciones." };
  }
}

/**
 * Marca leída una notificación informativa de la sucursal del usuario.
 * `TRANSF_PENDIENTE` se cierra al resolver la transferencia.
 * `STOCK_CONFIRMAR` se cierra al confirmar la cantidad en el modal.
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
        tipo: { notIn: ["TRANSF_PENDIENTE", "STOCK_CONFIRMAR", "STOCK_RESERVAR"] },
      },
      data: { leidaAt: new Date(), leidaPorId: personalId },
    });
    return { success: true, data: undefined };
  } catch (e) {
    console.error("[marcarNotificacionLeida]", e);
    return { success: false, error: "No se pudo marcar la notificación." };
  }
}

type ItemPedidoTexto = {
  codTienda: string;
  descripcion: string;
  stock: number;
};

function mensajePideConfirmar(input: {
  quien: string;
  sucursalPide: string;
  sucursalDestino: string;
  items: ItemPedidoTexto[];
}): string {
  const primero = input.items[0];
  if (!primero || input.items.length === 1) {
    const item = primero ?? { descripcion: "", codTienda: "", stock: 0 };
    return `${input.quien} (${input.sucursalPide}) pide confirmar el stock de ${item.descripcion} (${item.codTienda}). En ${input.sucursalDestino} figura ${fmtCantidad(item.stock)}.`;
  }
  const lista = input.items
    .map(
      (item) =>
        `${item.descripcion} (${item.codTienda}, figura ${fmtCantidad(item.stock)})`
    )
    .join("; ");
  return `${input.sucursalPide} pide confirmar el stock de ${input.items.length} ítems en ${input.sucursalDestino}: ${lista}.`;
}

async function describirItemsPedido(
  cods: string[],
  sucursalId: string
): Promise<ItemPedidoTexto[]> {
  const [productos, saldos] = await Promise.all([
    prisma.prodPropio.findMany({
      where: { codTienda: { in: cods } },
      select: { codTienda: true, descripcionTienda: true },
    }),
    buildMapSaldoStockPorSucursal(cods, sucursalId),
  ]);
  const porCod = new Map(productos.map((p) => [p.codTienda, p.descripcionTienda]));
  return cods.map((cod) => ({
    codTienda: cod,
    descripcion: porCod.get(cod)?.trim() || cod,
    stock: saldos.get(cod) ?? 0,
  }));
}

/**
 * Avisa a una sucursal para que corrobore el saldo de un ítem.
 * Si esa sucursal ya tiene un pedido sin leer del mismo par (quien pide → quien confirma),
 * el ítem se suma a esa notificación. El mismo ítem no se pide dos veces.
 */
export async function pedirConfirmacionStockSucursal(input: {
  codTienda: string;
  sucursalCodigo: string;
  personalId: number;
}): Promise<ServiceResult<{ agrupada: boolean }>> {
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
        select: {
          nombrePersonal: true,
          sucursalDefault: { select: { id: true, nombre: true } },
        },
      }),
    ]);
    if (!sucursal) return { success: false, error: "No se encontró la sucursal." };
    if (!producto) return { success: false, error: "No se encontró el producto." };
    if (!quienPide?.sucursalDefault) {
      return { success: false, error: "El usuario no tiene sucursal asignada." };
    }
    const sucursalPide = quienPide.sucursalDefault;
    const quien = quienPide.nombrePersonal?.trim() || "Una sucursal";

    const yaPedida = await prisma.notificacion.findFirst({
      where: {
        tipo: "STOCK_CONFIRMAR",
        sucursalId: sucursal.id,
        leidaAt: null,
        OR: [
          { codTienda: producto.codTienda },
          { stockItems: { some: { codTienda: producto.codTienda } } },
        ],
      },
      select: { id: true },
    });
    if (yaPedida) {
      return {
        success: false,
        error: "Esa sucursal ya tiene un pedido sin leer para este ítem.",
      };
    }

    const abierta = await prisma.notificacion.findFirst({
      where: {
        tipo: "STOCK_CONFIRMAR",
        sucursalId: sucursal.id,
        sucursalEmiteId: sucursalPide.id,
        leidaAt: null,
      },
      orderBy: { createdAt: "asc" },
      select: {
        id: true,
        codTienda: true,
        stockItems: { orderBy: { orden: "asc" }, select: { codTienda: true } },
      },
    });

    const codsActuales =
      abierta == null
        ? []
        : abierta.stockItems.length > 0
          ? abierta.stockItems.map((item) => item.codTienda)
          : abierta.codTienda
            ? [abierta.codTienda]
            : [];

    if (abierta && codsActuales.length > 0) {
      const cods = [...codsActuales, producto.codTienda];
      const items = await describirItemsPedido(cods, sucursal.id);
      const mensaje = mensajePideConfirmar({
        quien,
        sucursalPide: sucursalPide.nombre,
        sucursalDestino: sucursal.nombre,
        items,
      });
      const faltanFilas = abierta.stockItems.length === 0;
      await prisma.$transaction([
        ...(faltanFilas
          ? [
              prisma.notificacionStockItem.createMany({
                data: codsActuales.map((cod, orden) => ({
                  notificacionId: abierta.id,
                  codTienda: cod,
                  orden,
                })),
              }),
            ]
          : []),
        prisma.notificacionStockItem.create({
          data: {
            notificacionId: abierta.id,
            codTienda: producto.codTienda,
            orden: codsActuales.length,
          },
        }),
        prisma.notificacion.update({
          where: { id: abierta.id },
          data: { mensaje },
        }),
      ]);
      return { success: true, data: { agrupada: true } };
    }

    const descripcion = producto.descripcionTienda?.trim() || producto.codTienda;
    const saldos = await buildMapSaldoStockPorSucursal([producto.codTienda], sucursal.id);
    await prisma.notificacion.create({
      data: {
        tipo: "STOCK_CONFIRMAR",
        sucursalId: sucursal.id,
        sucursalEmiteId: sucursalPide.id,
        personalEmiteId: input.personalId,
        codTienda: producto.codTienda,
        titulo: "Pide confirmar stock",
        mensaje: mensajePideConfirmar({
          quien,
          sucursalPide: sucursalPide.nombre,
          sucursalDestino: sucursal.nombre,
          items: [
            {
              codTienda: producto.codTienda,
              descripcion,
              stock: saldos.get(producto.codTienda) ?? 0,
            },
          ],
        }),
        stockItems: {
          create: { codTienda: producto.codTienda, orden: 0 },
        },
      },
    });
    return { success: true, data: { agrupada: false } };
  } catch (e) {
    console.error("[pedirConfirmacionStockSucursal]", e);
    return { success: false, error: "No se pudo pedir la confirmación de stock." };
  }
}

export type ConfirmacionStockItem = {
  codTienda: string;
  descripcion: string;
  /** Saldo del ledger de la sucursal del aviso. */
  stock: number;
};

export type ConfirmacionStockNotificacion = {
  items: ConfirmacionStockItem[];
};

type ItemPedidoStock = {
  codTienda: string;
  descripcion: string;
};

type PedidoStockPendiente = {
  notificacionId: string;
  items: ItemPedidoStock[];
  sucursalId: string;
  sucursalCodigo: string;
  sucursalNombre: string;
  /** Sucursal que pidió la confirmación. Null en avisos viejos. */
  sucursalEmiteId: string | null;
};

async function cargarPedidoStockPendiente(
  notificacionId: string,
  personalId: number
): Promise<ServiceResult<PedidoStockPendiente>> {
  const usuario = await prisma.globalPersonal.findUnique({
    where: { idPersonal: personalId },
    select: { sucursalDefault: { select: { id: true, codigo: true, nombre: true } } },
  });
  const sucursal = usuario?.sucursalDefault;
  if (!sucursal) {
    return { success: false, error: "El usuario no tiene sucursal asignada." };
  }
  const aviso = await prisma.notificacion.findFirst({
    where: {
      id: notificacionId,
      tipo: "STOCK_CONFIRMAR",
      sucursalId: sucursal.id,
      leidaAt: null,
    },
    select: {
      id: true,
      codTienda: true,
      sucursalEmiteId: true,
      stockItems: {
        orderBy: { orden: "asc" },
        select: {
          codTienda: true,
          prodTienda: { select: { descripcionTienda: true } },
        },
      },
    },
  });
  if (!aviso) {
    return { success: false, error: "Ese pedido de stock ya no está pendiente." };
  }
  const desdeFilas = aviso.stockItems.map((item) => ({
    codTienda: item.codTienda,
    descripcion: item.prodTienda.descripcionTienda?.trim() || item.codTienda,
  }));
  let items = desdeFilas;
  if (items.length === 0) {
    const codTienda = aviso.codTienda?.trim() ?? "";
    if (!codTienda) {
      return { success: false, error: "Ese pedido de stock ya no está pendiente." };
    }
    const producto = await prisma.prodPropio.findUnique({
      where: { codTienda },
      select: { descripcionTienda: true },
    });
    if (!producto) return { success: false, error: "No se encontró el producto." };
    items = [
      {
        codTienda,
        descripcion: producto.descripcionTienda?.trim() || codTienda,
      },
    ];
  }
  return {
    success: true,
    data: {
      notificacionId: aviso.id,
      items,
      sucursalId: sucursal.id,
      sucursalCodigo: sucursal.codigo,
      sucursalNombre: sucursal.nombre,
      sucursalEmiteId: aviso.sucursalEmiteId,
    },
  };
}

async function saldosDelPedido(
  pedido: PedidoStockPendiente
): Promise<Map<string, number>> {
  const cods = pedido.items.map((item) => item.codTienda);
  const saldos = await buildMapSaldoStockPorSucursal(cods, pedido.sucursalId);
  const out = new Map<string, number>();
  for (const cod of cods) {
    out.set(cod, redondearCantidadUnDecimal(saldos.get(cod) ?? 0));
  }
  return out;
}

/** Ítems y saldos para el modal Confirmar Stock. */
export async function obtenerConfirmacionStockNotificacion(
  notificacionId: string,
  personalId: number
): Promise<ServiceResult<ConfirmacionStockNotificacion>> {
  try {
    const pedido = await cargarPedidoStockPendiente(notificacionId, personalId);
    if (!pedido.success) return pedido;
    const saldos = await saldosDelPedido(pedido.data);
    return {
      success: true,
      data: {
        items: pedido.data.items.map((item) => ({
          codTienda: item.codTienda,
          descripcion: item.descripcion,
          stock: saldos.get(item.codTienda) ?? 0,
        })),
      },
    };
  } catch (e) {
    console.error("[obtenerConfirmacionStockNotificacion]", e);
    return { success: false, error: "No se pudo cargar el pedido de stock." };
  }
}

/**
 * Deja el saldo de la sucursal en `cantidad` (ajuste solo si difiere) y cierra el aviso.
 * Reclama el aviso antes del ajuste para que dos confirmaciones no muevan el stock dos veces.
 */
export async function confirmarStockNotificacion(input: {
  notificacionId: string;
  personalId: number;
  items: Array<{ codTienda: string; cantidad: number }>;
}): Promise<ServiceResult<void>> {
  try {
    const pedido = await cargarPedidoStockPendiente(input.notificacionId, input.personalId);
    if (!pedido.success) return pedido;

    const recibidos = new Set(input.items.map((item) => item.codTienda));
    const mismoPedido =
      input.items.length === recibidos.size &&
      recibidos.size === pedido.data.items.length &&
      pedido.data.items.every((item) => recibidos.has(item.codTienda));
    if (!mismoPedido) {
      return { success: false, error: "El pedido cambió. Volvé a abrirlo." };
    }

    const ahora = new Date();
    const reclamo = await prisma.notificacion.updateMany({
      where: {
        id: pedido.data.notificacionId,
        tipo: "STOCK_CONFIRMAR",
        sucursalId: pedido.data.sucursalId,
        leidaAt: null,
      },
      data: { leidaAt: ahora, leidaPorId: input.personalId },
    });
    if (reclamo.count === 0) {
      return { success: false, error: "Ese pedido de stock ya no está pendiente." };
    }

    const saldos = await saldosDelPedido(pedido.data);
    const porCod = new Map(pedido.data.items.map((item) => [item.codTienda, item]));
    const lineas: Array<{
      codItem: string;
      cantidad: number;
      tipoMovimiento: "INGRESO" | "EGRESO";
    }> = [];
    const resultados: Array<{
      item: ItemPedidoStock;
      stock: number;
      cantidad: number;
    }> = [];
    for (const recibido of input.items) {
      const item = porCod.get(recibido.codTienda);
      if (!item) continue;
      const stock = saldos.get(item.codTienda) ?? 0;
      const objetivo = redondearCantidadUnDecimal(recibido.cantidad);
      const delta = redondearCantidadUnDecimal(objetivo - stock);
      if (delta !== 0) {
        lineas.push({
          codItem: item.codTienda,
          cantidad: redondearCantidadUnDecimal(Math.abs(delta)),
          tipoMovimiento: delta > 0 ? "INGRESO" : "EGRESO",
        });
      }
      resultados.push({ item, stock, cantidad: objetivo });
    }

    if (lineas.length > 0) {
      const ajuste = await confirmarAjusteControlStock({
        sucursalCodigo: pedido.data.sucursalCodigo,
        personalId: input.personalId,
        lineas,
      });
      if (!ajuste.success) {
        await prisma.notificacion.updateMany({
          where: {
            id: pedido.data.notificacionId,
            tipo: "STOCK_CONFIRMAR",
            leidaPorId: input.personalId,
          },
          data: { leidaAt: null, leidaPorId: null },
        });
        return { success: false, error: ajuste.error };
      }
    }

    for (const resultado of resultados) {
      try {
        await avisarResultadoStock({
          pedido: pedido.data,
          item: resultado.item,
          personalId: input.personalId,
          stockFigura: resultado.stock,
          cantidad: resultado.cantidad,
        });
      } catch (avisoError) {
        console.error("[confirmarStockNotificacion][aviso]", avisoError);
      }
    }
    return { success: true, data: undefined };
  } catch (e) {
    console.error("[confirmarStockNotificacion]", e);
    return { success: false, error: "No se pudo confirmar el stock." };
  }
}

const SUCURSALES_TRANSFERENCIA = new Set(["guaymallen", "maipu"]);

function esSucursalTransferencia(codigo: string): codigo is "guaymallen" | "maipu" {
  return SUCURSALES_TRANSFERENCIA.has(codigo);
}

/** Avisa a quien pidió la confirmación: CONFIRMA si el saldo no cambió, CORRIGE si cambió. */
async function avisarResultadoStock(input: {
  pedido: PedidoStockPendiente;
  item: ItemPedidoStock;
  personalId: number;
  stockFigura: number;
  cantidad: number;
}): Promise<void> {
  const destinoId = input.pedido.sucursalEmiteId;
  if (!destinoId || destinoId === input.pedido.sucursalId) return;

  const quien = await prisma.globalPersonal.findUnique({
    where: { idPersonal: input.personalId },
    select: { nombrePersonal: true },
  });
  const nombre = quien?.nombrePersonal?.trim() || "Una sucursal";
  const corrigio = input.cantidad !== input.stockFigura;
  const cantidadTxt = fmtCantidad(input.cantidad);
  const descripcion = input.item.descripcion;
  const cod = input.item.codTienda;
  const sucursal = input.pedido.sucursalNombre;

  await prisma.notificacion.create({
    data: {
      tipo: corrigio ? "STOCK_CORREGIDO" : "STOCK_CONFIRMADO",
      sucursalId: destinoId,
      sucursalEmiteId: input.pedido.sucursalId,
      personalEmiteId: input.personalId,
      codTienda: cod,
      cantidad: input.cantidad,
      titulo: corrigio ? "Corrige stock" : "Confirma stock",
      mensaje: corrigio
        ? `${nombre} (${sucursal}) corrigió el stock de ${descripcion} (${cod}). Figuraba ${fmtCantidad(input.stockFigura)} y quedó en ${cantidadTxt}.`
        : `${nombre} (${sucursal}) confirmó el stock de ${descripcion} (${cod}). Quedó en ${cantidadTxt}.`,
    },
  });
}

export type ReservaStockNotificacion = {
  codTienda: string;
  descripcion: string;
  /** Saldo que confirmó la otra sucursal. Tope de la reserva. */
  cantidadConfirmada: number;
  sucursalStockNombre: string;
  yaReservada: boolean;
};

/** Datos para reservar a partir de un aviso CONFIRMA / CORRIGE. */
export async function obtenerReservaStockNotificacion(
  notificacionId: string,
  personalId: number
): Promise<ServiceResult<ReservaStockNotificacion>> {
  try {
    const aviso = await cargarRespuestaStock(notificacionId, personalId);
    if (!aviso.success) return aviso;
    return {
      success: true,
      data: {
        codTienda: aviso.data.codTienda,
        descripcion: aviso.data.descripcion,
        cantidadConfirmada: aviso.data.cantidadConfirmada,
        sucursalStockNombre: aviso.data.sucursalStockNombre,
        yaReservada: aviso.data.transferenciaId != null,
      },
    };
  } catch (e) {
    console.error("[obtenerReservaStockNotificacion]", e);
    return { success: false, error: "No se pudo cargar la reserva de stock." };
  }
}

type RespuestaStock = {
  notificacionId: string;
  codTienda: string;
  descripcion: string;
  cantidadConfirmada: number;
  sucursalDestinoCodigo: "guaymallen" | "maipu";
  sucursalOrigenCodigo: "guaymallen" | "maipu";
  sucursalStockNombre: string;
  transferenciaId: string | null;
};

async function cargarRespuestaStock(
  notificacionId: string,
  personalId: number
): Promise<ServiceResult<RespuestaStock>> {
  const usuario = await prisma.globalPersonal.findUnique({
    where: { idPersonal: personalId },
    select: { sucursalDefault: { select: { id: true, codigo: true } } },
  });
  const destino = usuario?.sucursalDefault;
  if (!destino) {
    return { success: false, error: "El usuario no tiene sucursal asignada." };
  }
  const aviso = await prisma.notificacion.findFirst({
    where: {
      id: notificacionId,
      sucursalId: destino.id,
      tipo: { in: ["STOCK_CONFIRMADO", "STOCK_CORREGIDO"] },
    },
    select: {
      id: true,
      codTienda: true,
      cantidad: true,
      transferenciaId: true,
      sucursalEmite: { select: { codigo: true, nombre: true } },
      prodTienda: { select: { descripcionTienda: true } },
    },
  });
  if (!aviso?.codTienda || !aviso.sucursalEmite) {
    return { success: false, error: "Ese aviso de stock ya no está disponible." };
  }
  if (!esSucursalTransferencia(destino.codigo) || !esSucursalTransferencia(aviso.sucursalEmite.codigo)) {
    return {
      success: false,
      error: "La reserva solo puede armar una transferencia entre Guaymallén y Maipú.",
    };
  }
  if (destino.codigo === aviso.sucursalEmite.codigo) {
    return { success: false, error: "Origen y destino de la reserva deben ser distintos." };
  }
  const descripcion = aviso.prodTienda?.descripcionTienda?.trim() || aviso.codTienda;
  return {
    success: true,
    data: {
      notificacionId: aviso.id,
      codTienda: aviso.codTienda,
      descripcion,
      cantidadConfirmada: redondearCantidadUnDecimal(cantidadDesdePrisma(aviso.cantidad)),
      sucursalDestinoCodigo: destino.codigo,
      sucursalOrigenCodigo: aviso.sucursalEmite.codigo,
      sucursalStockNombre: aviso.sucursalEmite.nombre,
      transferenciaId: aviso.transferenciaId,
    },
  };
}

/**
 * Avisa a la sucursal que tiene el stock: le pidieron reservarlo y el cartel es urgente.
 */
async function avisarPideReservar(input: {
  origenCodigo: "guaymallen" | "maipu";
  destinoCodigo: "guaymallen" | "maipu";
  personalId: number;
  codTienda: string;
  descripcion: string;
  cantidad: number;
  transferenciaId: string;
}): Promise<void> {
  const [origen, destino, quien] = await Promise.all([
    prisma.sucursal.findUnique({
      where: { codigo: input.origenCodigo },
      select: { id: true },
    }),
    prisma.sucursal.findUnique({
      where: { codigo: input.destinoCodigo },
      select: { id: true, nombre: true },
    }),
    prisma.globalPersonal.findUnique({
      where: { idPersonal: input.personalId },
      select: { nombrePersonal: true },
    }),
  ]);
  if (!origen || !destino) return;
  const nombre = quien?.nombrePersonal?.trim() || "Una sucursal";
  await prisma.notificacion.create({
    data: {
      tipo: "STOCK_RESERVAR",
      sucursalId: origen.id,
      sucursalEmiteId: destino.id,
      personalEmiteId: input.personalId,
      codTienda: input.codTienda,
      cantidad: input.cantidad,
      transferenciaId: input.transferenciaId,
      titulo: "Pide reservar",
      mensaje: `${nombre} (${destino.nombre}) pide reservar ${fmtCantidad(input.cantidad)} de ${input.descripcion} (${input.codTienda}). Hay que reservarlo ahora.`,
    },
  });
}

/**
 * Reserva una cantidad del saldo confirmado y la suma a la transferencia
 * desde la sucursal que corroboró hacia la sucursal que pidió.
 */
export async function reservarStockNotificacion(input: {
  notificacionId: string;
  personalId: number;
  cantidad: number;
}): Promise<ServiceResult<{ numero: string; actualizada: boolean; confirmaNombre: string }>> {
  try {
    const aviso = await cargarRespuestaStock(input.notificacionId, input.personalId);
    if (!aviso.success) return aviso;
    if (aviso.data.transferenciaId) {
      return { success: false, error: "Ese stock ya se reservó en una transferencia." };
    }
    const cantidad = redondearCantidadUnDecimal(input.cantidad);
    if (cantidad <= 0) {
      return { success: false, error: "La cantidad a reservar tiene que ser mayor a 0." };
    }
    if (aviso.data.cantidadConfirmada <= 0) {
      return { success: false, error: "No hay stock confirmado para reservar." };
    }
    if (cantidad > aviso.data.cantidadConfirmada) {
      return {
        success: false,
        error: `La reserva no puede superar ${fmtCantidad(aviso.data.cantidadConfirmada)}.`,
      };
    }

    const creada = await crearStockTransferencia({
      origenCodigo: aviso.data.sucursalOrigenCodigo,
      destinoCodigo: aviso.data.sucursalDestinoCodigo,
      personalId: input.personalId,
      items: [{ codItem: aviso.data.codTienda, cantidad }],
    });
    if (!creada.success) return creada;

    try {
      await avisarPideReservar({
        origenCodigo: aviso.data.sucursalOrigenCodigo,
        destinoCodigo: aviso.data.sucursalDestinoCodigo,
        personalId: input.personalId,
        codTienda: aviso.data.codTienda,
        descripcion: aviso.data.descripcion,
        cantidad,
        transferenciaId: creada.data.id,
      });
    } catch (avisoError) {
      console.error("[reservarStockNotificacion][aviso]", avisoError);
    }

    const enlace = await prisma.notificacion.updateMany({
      where: { id: aviso.data.notificacionId, transferenciaId: null },
      data: {
        transferenciaId: creada.data.id,
        leidaAt: new Date(),
        leidaPorId: input.personalId,
      },
    });
    if (enlace.count === 0) {
      return { success: false, error: "Ese stock ya se reservó en una transferencia." };
    }
    return {
      success: true,
      data: {
        numero: creada.data.numero,
        actualizada: creada.data.actualizada,
        confirmaNombre: creada.data.confirmaNombre,
      },
    };
  } catch (e) {
    console.error("[reservarStockNotificacion]", e);
    return { success: false, error: "No se pudo reservar el stock." };
  }
}
