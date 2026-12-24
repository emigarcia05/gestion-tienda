import { Prisma, type EstadoChequeTesoreria } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import type { ServiceResult } from "@/types";

type DbClient = Prisma.TransactionClient | typeof prisma;

/**
 * Alta EN_CARTERA desde un cobro a caja con `recibe_cheque` (misma transacción que el movimiento).
 * Cliente: el de la venta (`comprobanteId`) o el del pago CC (`clienteCobroId`).
 */
export async function crearChequeEnCarteraDesdeCobro(
  args: {
    cajaId: string;
    monto: number;
    montoAcreditado: number;
    fechaRecepcion: Date;
    fechaAcreditacion: Date;
    comprobanteId: string | null;
    clienteCobroId: string | null;
  },
  db: DbClient = prisma
): Promise<{ id: string }> {
  let clienteId: string | null = null;
  let clienteNombre = "";
  if (args.comprobanteId) {
    const venta = await db.comprobanteVta.findUnique({
      where: { id: args.comprobanteId },
      select: {
        clienteId: true,
        receptorNombre: true,
        cliente: { select: { nombreCompleto: true } },
      },
    });
    clienteId = venta?.clienteId ?? null;
    clienteNombre = venta?.cliente?.nombreCompleto ?? venta?.receptorNombre ?? "";
  } else if (args.clienteCobroId) {
    const cobro = await db.clienteCobro.findUnique({
      where: { id: args.clienteCobroId },
      select: { clienteId: true, cliente: { select: { nombreCompleto: true } } },
    });
    clienteId = cobro?.clienteId ?? null;
    clienteNombre = cobro?.cliente.nombreCompleto ?? "";
  }
  return db.tesoreriaCheque.create({
    data: {
      cajaId: args.cajaId,
      monto: args.monto,
      montoAcreditado: args.montoAcreditado,
      fechaRecepcion: args.fechaRecepcion,
      fechaAcreditacion: args.fechaAcreditacion,
      clienteId,
      clienteNombre: clienteNombre.trim().toLocaleUpperCase("es-AR"),
      comprobanteId: args.comprobanteId,
      clienteCobroId: args.clienteCobroId,
    },
    select: { id: true },
  });
}

/**
 * Antes de borrar movimientos de cobro (reescritura de cobros / baja de comprobante):
 * devuelve los cheques ligados. Falla si alguno ya salió de cartera.
 */
export async function chequesEnCarteraDeMovimientos(
  where: Prisma.TesoreriaMovimientoWhereInput,
  db: DbClient = prisma
): Promise<ServiceResult<string[]>> {
  const movs = await db.tesoreriaMovimiento.findMany({
    where: { ...where, chequeId: { not: null } },
    select: { cheque: { select: { id: true, estado: true } } },
  });
  const cheques = new Map<string, EstadoChequeTesoreria>();
  for (const m of movs) {
    if (m.cheque) cheques.set(m.cheque.id, m.cheque.estado);
  }
  if ([...cheques.values()].some((estado) => estado !== "EN_CARTERA")) {
    return {
      success: false,
      error: "El cobro tiene un cheque que ya se depositó o se entregó a un proveedor.",
    };
  }
  return { success: true, data: [...cheques.keys()] };
}

/** Borra cheques EN_CARTERA cuyos movimientos de entrada ya se eliminaron. */
export async function eliminarChequesSinMovimientos(
  ids: readonly string[],
  db: DbClient = prisma
): Promise<void> {
  if (ids.length === 0) return;
  await db.tesoreriaCheque.deleteMany({
    where: { id: { in: [...ids] }, estado: "EN_CARTERA", movimientos: { none: {} } },
  });
}
