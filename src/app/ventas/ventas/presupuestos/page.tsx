import { redirect } from "next/navigation";
import FacturaListadoPageClient from "@/components/facturacion/FacturaListadoPageClient";
import { GP_ROUTES } from "@/lib/gestionProductosRoutes";
import { PERMISOS, puede } from "@/lib/permisos";
import { getRol } from "@/lib/sesion";
import {
  cargarFiltrosListadoFacturas,
  listarPresupuestosComprobantes,
} from "@/services/facturaComprobantesListado.service";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export default async function FacturaPresupuestosPage() {
  const rol = await getRol();
  if (!puede(rol, PERMISOS.facturacion.acceso)) {
    redirect(GP_ROUTES.defaultEntry);
  }

  const [items, filtros] = await Promise.all([
    listarPresupuestosComprobantes(),
    cargarFiltrosListadoFacturas(),
  ]);

  return (
    <div className="area-page-shell">
      <FacturaListadoPageClient
        items={items}
        sucursales={filtros.sucursales}
        usuarios={filtros.usuarios}
        variant="presupuestos"
      />
    </div>
  );
}
