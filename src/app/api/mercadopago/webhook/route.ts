import { NextResponse } from "next/server";
import { leerMercadoPagoWebhookEnv } from "@/lib/mercadopago/env";
import { firmaWebhookPointValida } from "@/lib/mercadopago/firmaWebhook";
import { consultarOrdenPointSchema } from "@/lib/validations/mercadoPagoPoint";
import { consultarOrdenPoint } from "@/services/mercadoPagoPoint.service";

export const runtime = "nodejs";

/** Aviso de Order. Mercado Pago llama. No escribe tesorería. */
export async function POST(request: Request) {
  const cfg = leerMercadoPagoWebhookEnv();
  if ("error" in cfg) {
    console.error("[mercadopago][webhook] config");
    return new NextResponse(null, { status: 500 });
  }

  const url = new URL(request.url);
  const dataId = url.searchParams.get("data.id");
  const valida = firmaWebhookPointValida({
    xSignature: request.headers.get("x-signature"),
    xRequestId: request.headers.get("x-request-id"),
    dataId,
    secret: cfg.secret,
  });
  if (!valida) {
    console.error("[mercadopago][webhook] firma", {
      tieneFirma: Boolean(request.headers.get("x-signature")),
      tieneRequestId: Boolean(request.headers.get("x-request-id")),
      tieneDataId: Boolean(dataId?.trim()),
    });
    return new NextResponse(null, { status: 401 });
  }

  const orderId = dataId?.trim() ?? "";
  if (consultarOrdenPointSchema.safeParse({ orderId }).success) {
    const orden = await consultarOrdenPoint({ orderId });
    if (!orden.success) {
      console.error("[mercadopago][webhook] consulta");
      return new NextResponse(null, { status: 500 });
    }
    console.info("[mercadopago][webhook]", {
      orderId: orden.data.orderId,
      status: orden.data.status,
      statusDetail: orden.data.statusDetail,
    });
  }

  return new NextResponse(null, { status: 200 });
}
