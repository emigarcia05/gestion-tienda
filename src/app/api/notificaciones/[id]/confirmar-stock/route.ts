import { NextResponse } from "next/server";
import { guardStockAcceso } from "@/lib/apiRouteAuth";
import { idCuidDeRuta, jsonDesdeServicio, jsonErrorInterno, parseJsonBody } from "@/lib/apiRouteJson";
import {
  confirmarStockNotificacionSchema,
  detalleConfirmacionStockQuerySchema,
} from "@/lib/validations/stockTransferencias";
import {
  confirmarStockNotificacion,
  obtenerConfirmacionStockNotificacion,
} from "@/services/notificaciones.service";

/** Ítem y saldo del aviso `STOCK_CONFIRMAR` de la sucursal del usuario. */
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
      await obtenerConfirmacionStockNotificacion(id, parsed.data.personalId)
    );
  } catch (e) {
    return jsonErrorInterno(
      "[api][notificaciones][confirmar-stock]",
      e,
      "No se pudo cargar el pedido de stock"
    );
  }
}

/** Deja el saldo en la cantidad confirmada y cierra el aviso. */
export async function POST(
  req: Request,
  ctx: { params: Promise<{ id: string }> }
) {
  try {
    const denied = await guardStockAcceso();
    if (denied) return denied;
    const id = await idCuidDeRuta(ctx, "ID de notificación inválido.");
    if (id instanceof NextResponse) return id;
    const parsed = await parseJsonBody(req, confirmarStockNotificacionSchema);
    if ("response" in parsed) return parsed.response;
    return jsonDesdeServicio(
      await confirmarStockNotificacion({
        notificacionId: id,
        personalId: parsed.data.personalId,
        items: parsed.data.items,
      })
    );
  } catch (e) {
    return jsonErrorInterno(
      "[api][notificaciones][confirmar-stock]",
      e,
      "No se pudo confirmar el stock"
    );
  }
}
