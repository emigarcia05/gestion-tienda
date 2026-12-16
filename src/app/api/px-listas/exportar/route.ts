import { NextResponse } from "next/server";
import { guardPxListasAcceso } from "@/lib/apiRouteAuth";
import { armarExcelPxListasActivas } from "@/services/pxListasPreciosExcel.service";

export const dynamic = "force-dynamic";

export async function GET() {
  const denied = await guardPxListasAcceso();
  if (denied) return denied;

  try {
    const { filename, bytes } = await armarExcelPxListasActivas();
    return new NextResponse(new Uint8Array(bytes), {
      status: 200,
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("[px-listas/exportar]", error);
    return NextResponse.json(
      { ok: false as const, error: "No se pudo exportar la lista de precios." },
      { status: 500 }
    );
  }
}
