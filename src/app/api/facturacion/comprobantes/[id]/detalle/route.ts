import { NextResponse } from "next/server";
import { guardFacturacionOStockLectura } from "@/lib/apiRouteAuth";
import { jsonDesdeServicio, jsonErrorInterno } from "@/lib/apiRouteJson";
import { prismaCuidSchema } from "@/lib/validations/common";
import { obtenerFacturaComprobantePdfDatos } from "@/services/facturaComprobantes.service";

/**
 * Datos del comprobante para preview modal / PDF (JSON HTTP).
 * Alternativa al Flight de `obtenerFacturaComprobantePdfAction` en previews
 * donde Server Actions quedan colgadas o devuelven solo digest.
 */
export async function GET(
  _req: Request,
  ctx: { params: Promise<{ id: string }> }
) {
  try {
    const denied = await guardFacturacionOStockLectura();
    if (denied) return denied;

    const { id } = await ctx.params;
    const parsedId = prismaCuidSchema.safeParse(id);
    if (!parsedId.success) {
      return NextResponse.json(
        { ok: false as const, error: "ID de comprobante inválido." },
        { status: 400 }
      );
    }

    return jsonDesdeServicio(await obtenerFacturaComprobantePdfDatos(parsedId.data));
  } catch (e) {
    return jsonErrorInterno(
      "[api][facturacion][comprobantes][detalle]",
      e,
      "No se pudo leer el comprobante"
    );
  }
}
