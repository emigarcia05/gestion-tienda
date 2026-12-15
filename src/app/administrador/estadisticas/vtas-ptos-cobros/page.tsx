import { redirect } from "next/navigation";
import EstVtasPtosCobrosPageClient from "@/components/estadisticas-productos/EstVtasPtosCobrosPageClient";
import { GP_ROUTES } from "@/lib/gestionProductosRoutes";
import { PERMISOS, puede } from "@/lib/permisos";
import { getRol } from "@/lib/sesion";
import { listarSucursalesParaEstPorProd } from "@/services/estPorProd.service";
import { listarVtasPtosCobros } from "@/services/estVtasIva.service";
import { mesAnioCalendarioArgentina } from "@/services/finBalGastoMensualBalance.service";

export const dynamic = "force-dynamic";

export default async function EstVtasPtosCobrosPage() {
  const rol = await getRol();
  if (!puede(rol, PERMISOS.estadisticasProductos.acceso)) {
    redirect(GP_ROUTES.defaultEntry);
  }

  const { mes, anio } = mesAnioCalendarioArgentina();
  const [celdas, sucursales] = await Promise.all([
    listarVtasPtosCobros(),
    listarSucursalesParaEstPorProd(),
  ]);

  return (
    <div className="area-page-shell">
      <EstVtasPtosCobrosPageClient
        celdas={celdas}
        sucursales={sucursales}
        mesActual={mes}
        anioActual={anio}
      />
    </div>
  );
}
