import { redirect } from "next/navigation";
import EstVtasPtosCobrosPageClient from "@/components/estadisticas-productos/EstVtasPtosCobrosPageClient";
import { GP_ROUTES } from "@/lib/gestionProductosRoutes";
import { PERMISOS, puede } from "@/lib/permisos";
import { esEditor, getRol } from "@/lib/sesion";
import { listarSucursalesParaEstPorProd } from "@/services/estPorProd.service";
import { listarVtasPtosCobros } from "@/services/estVtasIva.service";
import { listarEstVtasMontoCat } from "@/services/estVtasMontoCat.service";
import { mesAnioCalendarioArgentina } from "@/services/finBalGastoMensualBalance.service";

export const dynamic = "force-dynamic";

export default async function EstVtasPtosCobrosPage() {
  const rol = await getRol();
  if (!puede(rol, PERMISOS.estadisticasProductos.acceso)) {
    redirect(GP_ROUTES.defaultEntry);
  }

  const { mes, anio } = mesAnioCalendarioArgentina();
  const [celdas, sucursales, categoriasMonto, editor] = await Promise.all([
    listarVtasPtosCobros(),
    listarSucursalesParaEstPorProd(),
    listarEstVtasMontoCat(),
    esEditor(),
  ]);

  return (
    <div className="area-page-shell">
      <EstVtasPtosCobrosPageClient
        celdas={celdas}
        sucursales={sucursales}
        categoriasMonto={categoriasMonto}
        esEditor={editor}
        mesActual={mes}
        anioActual={anio}
      />
    </div>
  );
}
