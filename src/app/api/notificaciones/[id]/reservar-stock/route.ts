import { NextResponse } from "next/server";
import { guardStockAcceso } from "@/lib/apiRouteAuth";
import { jsonDesdeServicio, jsonErrorInterno, parseJsonBody } from "@/lib/apiRouteJson";
import { prismaCuidSchema } from "@/lib/validations/common";
import {
  detalleConfirmacionStockQuerySchema,
  reservarStockNotificacionSchema,
} from "@/lib/validations/stockTransferencias";
import {
  obtenerReservaStockNotificacion,
  reservarStockNotificacion,
} from "@/services/notificaciones.service";

async function idNotificacion(
  ctx: { params: Promise<{ id: string }> }
): Promise<string | NextResponse> {
  const parsedId = prismaCuidSchema.safeParse((await ctx.params).id);
  if (!parsedId.success) {
    return NextResponse.json(
      { ok: false as const, error: "ID de notificación inválido." },
      { status: 400 }
    );
  }
  return parsedId.data;
}

/** Ítem y cantidad confirmada para reservar stock. */
export async function GET(
  req: Request,
  ctx: { params: Promise<{ id: string }> }
) {
  try {
    const denied = await guardStockAcceso();
    if (denied) return denied;
    const id = await idNotificacion(ctx);
    if (id instanceof NextResponse) return id;
    const url = new URL(req.url);
    const parsed = detalleConfirmacionStockQuerySchema.safeParse({
      personalId: url.searchParams.get("personalId"),
    });
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false as const, error: "Usuario inválido." },
        { status: 400 }
      );
    }
    return jsonDesdeServicio(
      await obtenerReservaStockNotificacion(id, parsed.data.personalId)
    );
  } catch (e) {
    return jsonErrorInterno(
      "[api][notificaciones][reservar-stock]",
      e,
      "No se pudo cargar la reserva de stock"
    );
  }
}

/** Suma la cantidad reservada a la transferencia hacia la sucursal que pidió. */
export async function POST(
  req: Request,
  ctx: { params: Promise<{ id: string }> }
) {
  try {
    const denied = await guardStockAcceso();
    if (denied) return denied;
    const id = await idNotificacion(ctx);
    if (id instanceof NextResponse) return id;
    const parsed = await parseJsonBody(req, reservarStockNotificacionSchema);
    if ("response" in parsed) return parsed.response;
    return jsonDesdeServicio(
      await reservarStockNotificacion({
        notificacionId: id,
        personalId: parsed.data.personalId,
        cantidad: parsed.data.cantidad,
      })
    );
  } catch (e) {
    return jsonErrorInterno(
      "[api][notificaciones][reservar-stock]",
      e,
      "No se pudo reservar el stock"
    );
  }
}
