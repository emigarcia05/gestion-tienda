import { NextResponse } from "next/server";
import { guardStockAcceso } from "@/lib/apiRouteAuth";
import { idCuidDeRuta, jsonDesdeServicio, jsonErrorInterno, parseJsonBody } from "@/lib/apiRouteJson";
import {
  detalleConfirmacionStockQuerySchema,
  reservarStockNotificacionSchema,
} from "@/lib/validations/stockTransferencias";
import {
  obtenerReservaStockNotificacion,
  reservarStockNotificacion,
} from "@/services/notificaciones.service";

/** Ítem y cantidad confirmada para reservar stock. */
export async function GET(
  req: Request,
  ctx: { params: Promise<{ id: string }> }
) {
  try {
    const denied = await guardStockAcceso();
    if (denied) return denied;
    const id = await idCuidDeRuta(ctx, "ID de notificación inválido.");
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
    const id = await idCuidDeRuta(ctx, "ID de notificación inválido.");
    if (id instanceof NextResponse) return id;
    const parsed = await parseJsonBody(req, reservarStockNotificacionSchema);
    if ("response" in parsed) return parsed.response;
    return jsonDesdeServicio(
      await reservarStockNotificacion({
        notificacionId: id,
        personalId: parsed.data.personalId,
        items: parsed.data.items,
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
