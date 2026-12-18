import { redirect } from "next/navigation";
import { GP_ROUTES } from "@/lib/gestionProductosRoutes";
import { PERMISOS, puede } from "@/lib/permisos";
import { getRol } from "@/lib/sesion";
import { dateToIsoYmdArgentina } from "@/lib/fechaArgentina";
import { mesAnioCalendarioArgentina } from "@/services/finBalGastoMensualBalance.service";
import { listarSucursalesParaEstPorProd } from "@/services/estPorProd.service";
import {
  listarProductosEstVtas,
  listarVentasEstVtas,
} from "@/services/estVtas.service";
import { listarBaseIngresosProyeccion } from "@/services/estProyeccionIngresos.service";
import EstVtasPageClient from "@/components/estadisticas-productos/EstVtasPageClient";

export const dynamic = "force-dynamic";

export default async function ProyeccionesPage() {
  const rol = await getRol();
  if (!puede(rol, PERMISOS.estadisticasProductos.acceso)) {
    redirect(GP_ROUTES.defaultEntry);
  }

  const { mes: mesActual, anio: anioActual } = mesAnioCalendarioArgentina();
  const diaActual = Number(dateToIsoYmdArgentina(new Date()).slice(8, 10));
  const [filas, ventas, sucursales, baseIngresos] = await Promise.all([
    listarProductosEstVtas(),
    listarVentasEstVtas(),
    listarSucursalesParaEstPorProd(),
    listarBaseIngresosProyeccion({ mes: mesActual, anio: anioActual, dia: diaActual }),
  ]);

  return (
    <div className="area-page-shell">
      <EstVtasPageClient
        modo="proyecciones"
        filas={filas}
        ventas={ventas}
        sucursales={sucursales}
        mesActual={mesActual}
        anioActual={anioActual}
        diaActual={diaActual}
        baseIngresos={baseIngresos}
      />
    </div>
  );
}
