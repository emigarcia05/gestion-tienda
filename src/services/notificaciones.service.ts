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
      return "STOCK";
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
    case "TRANSF_ACEPTADA":
      return "ACEPTÓ TRANS.";
    case "TRANSF_CANCELADA":
      return "ELIMINÓ TRANS.";
    case "TRANSF_RECHAZADA":
      return "RECHAZÓ TRANS.";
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
        tipo: { notIn: ["TRANSF_PENDIENTE", "STOCK_CONFIRMAR"] },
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
    const quien = quienPide.nombrePersonal?.trim() || "Una sucursal";

    await prisma.notificacion.create({
      data: {
        tipo: "STOCK_CONFIRMAR",
        sucursalId: sucursal.id,
        sucursalEmiteId: sucursalPide.id,
        personalEmiteId: input.personalId,
        codTienda: producto.codTienda,
        titulo: "Pide confirmar stock",
        mensaje: `${quien} (${sucursalPide.nombre}) pide confirmar el stock de ${descripcion} (${producto.codTienda}). En ${sucursal.nombre} figura ${fmtCantidad(stock)}.`,
      },
    });
    return { success: true, data: undefined };
  } catch (e) {
    console.error("[pedirConfirmacionStockSucursal]", e);
    return { success: false, error: "No se pudo pedir la confirmación de stock." };
  }
}

export type ConfirmacionStockNotificacion = {
  codTienda: string;
  descripcion: string;
  /** Saldo del ledger de la sucursal del aviso. */
  stock: number;
};

type PedidoStockPendiente = {
  notificacionId: string;
  codTienda: string;
  descripcion: string;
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
    select: { id: true, codTienda: true, sucursalEmiteId: true },
  });
  const codTienda = aviso?.codTienda?.trim() ?? "";
  if (!aviso || !codTienda) {
    return { success: false, error: "Ese pedido de stock ya no está pendiente." };
  }
  const producto = await prisma.prodPropio.findUnique({
    where: { codTienda },
    select: { descripcionTienda: true },
  });
  if (!producto) return { success: false, error: "No se encontró el producto." };
  return {
    success: true,
    data: {
      notificacionId: aviso.id,
      codTienda,
      descripcion: producto.descripcionTienda?.trim() || codTienda,
      sucursalId: sucursal.id,
      sucursalCodigo: sucursal.codigo,
      sucursalNombre: sucursal.nombre,
      sucursalEmiteId: aviso.sucursalEmiteId,
    },
  };
}

async function saldoDelPedido(pedido: PedidoStockPendiente): Promise<number> {
  const saldos = await buildMapSaldoStockPorSucursal([pedido.codTienda], pedido.sucursalId);
  return redondearCantidadUnDecimal(saldos.get(pedido.codTienda) ?? 0);
}

/** Ítem y saldo para el modal Confirmar Stock. */
export async function obtenerConfirmacionStockNotificacion(
  notificacionId: string,
  personalId: number
): Promise<ServiceResult<ConfirmacionStockNotificacion>> {
  try {
    const pedido = await cargarPedidoStockPendiente(notificacionId, personalId);
    if (!pedido.success) return pedido;
    const stock = await saldoDelPedido(pedido.data);
    return {
      success: true,
      data: {
        codTienda: pedido.data.codTienda,
        descripcion: pedido.data.descripcion,
        stock,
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
  cantidad: number;
}): Promise<ServiceResult<void>> {
  try {
    const pedido = await cargarPedidoStockPendiente(input.notificacionId, input.personalId);
    if (!pedido.success) return pedido;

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

    const stock = await saldoDelPedido(pedido.data);
    const objetivo = redondearCantidadUnDecimal(input.cantidad);
    const delta = redondearCantidadUnDecimal(objetivo - stock);
    if (delta !== 0) {
      const ajuste = await confirmarAjusteControlStock({
        sucursalCodigo: pedido.data.sucursalCodigo,
        personalId: input.personalId,
        lineas: [
          {
            codItem: pedido.data.codTienda,
            cantidad: redondearCantidadUnDecimal(Math.abs(delta)),
            tipoMovimiento: delta > 0 ? "INGRESO" : "EGRESO",
          },
        ],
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

    try {
      await avisarResultadoStock({
        pedido: pedido.data,
        personalId: input.personalId,
        stockFigura: stock,
        cantidad: objetivo,
      });
    } catch (avisoError) {
      console.error("[confirmarStockNotificacion][aviso]", avisoError);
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
  const descripcion = input.pedido.descripcion;
  const cod = input.pedido.codTienda;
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
