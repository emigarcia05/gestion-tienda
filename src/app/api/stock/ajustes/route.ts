import { guardStockAcceso } from "@/lib/apiRouteAuth";
import { jsonDesdeServicio, jsonErrorInterno, parseJsonBody } from "@/lib/apiRouteJson";
import { confirmarAjusteControlStockSchema } from "@/lib/validations/stockMovimientos";
import { confirmarAjusteControlStock } from "@/services/stockMovimientos.service";

/**
 * Confirmar Ajuste de Control Stock → `stock_comprobantes` AJUSTE_STOCK +
 * líneas `stock_movimientos` (VARIACIÓN ≠ 0).
 * JSON HTTP para evitar digests opacos de Server Actions en previews.
 */
export async function POST(req: Request) {
  try {
    const denied = await guardStockAcceso();
    if (denied) return denied;

    const parsed = await parseJsonBody(req, confirmarAjusteControlStockSchema);
    if ("response" in parsed) return parsed.response;

    return jsonDesdeServicio(await confirmarAjusteControlStock(parsed.data));
  } catch (e) {
    return jsonErrorInterno(
      "[api][stock][ajustes]",
      e,
      "No se pudo confirmar el ajuste"
    );
  }
}
