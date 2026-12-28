import { NextResponse } from "next/server";
import { guardStockAcceso } from "@/lib/apiRouteAuth";
import { jsonDesdeServicio, jsonErrorInterno } from "@/lib/apiRouteJson";
import { prismaCuidSchema } from "@/lib/validations/common";
import { obtenerStockComprobanteDetalle } from "@/services/stockMovimientos.service";

/**
 * Detalle del justificante de stock (ajuste / transferencia / compra) como JSON HTTP.
 * Evita digests opacos de Server Actions en previews de producción.
 */
export async function GET(
  _req: Request,
  ctx: { params: Promise<{ id: string }> }
) {
  try {
    const denied = await guardStockAcceso();
    if (denied) return denied;

    const { id } = await ctx.params;
    const parsedId = prismaCuidSchema.safeParse(id);
    if (!parsedId.success) {
      return NextResponse.json(
        { ok: false as const, error: "ID de comprobante inválido." },
        { status: 400 }
      );
    }

    return jsonDesdeServicio(await obtenerStockComprobanteDetalle(parsedId.data));
  } catch (e) {
    return jsonErrorInterno(
      "[api][stock][comprobantes]",
      e,
      "No se pudo cargar el comprobante de stock"
    );
  }
}
