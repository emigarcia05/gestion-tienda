import { NextResponse } from "next/server";
import { guardStockAcceso } from "@/lib/apiRouteAuth";
import { jsonDesdeServicio, jsonErrorInterno, parseJsonBody } from "@/lib/apiRouteJson";
import { prismaCuidSchema } from "@/lib/validations/common";
import {
  confirmarStockNotificacionSchema,
  detalleConfirmacionStockQuerySchema,
} from "@/lib/validations/stockTransferencias";
import {
  confirmarStockNotificacion,
  obtenerConfirmacionStockNotificacion,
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

/** Ítem y saldo del aviso `STOCK_CONFIRMAR` de la sucursal del usuario. */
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
    const id = await idNotificacion(ctx);
    if (id instanceof NextResponse) return id;
    const parsed = await parseJsonBody(req, confirmarStockNotificacionSchema);
    if ("response" in parsed) return parsed.response;
    return jsonDesdeServicio(
      await confirmarStockNotificacion({
        notificacionId: id,
        personalId: parsed.data.personalId,
        cantidad: parsed.data.cantidad,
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
