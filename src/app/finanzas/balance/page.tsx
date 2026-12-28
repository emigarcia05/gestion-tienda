import { redirect } from "next/navigation";
import { GP_ROUTES } from "@/lib/gestionProductosRoutes";
import { clampAnioBalance } from "@/lib/balancePeriodo";
import { PERMISOS, puede } from "@/lib/permisos";
import { getRol } from "@/lib/sesion";
import { mesAnioCalendarioArgentina } from "@/services/finBalGastoMensualBalance.service";

export const dynamic = "force-dynamic";

/** Entrada del módulo Balance: primer submódulo = Balance mensual. */
export default async function BalanceIndexPage() {
  const rol = await getRol();
  if (!puede(rol, PERMISOS.finanzas.acceso)) {
    redirect(GP_ROUTES.ayudaVendedor.pxVenta.pxVtaSugerido);
  }
  const { mes, anio: anioRaw } = mesAnioCalendarioArgentina();
  const anio = clampAnioBalance(anioRaw);
  redirect(`/finanzas/balance/balance-mensual?mes=${mes}&anio=${anio}`);
}
