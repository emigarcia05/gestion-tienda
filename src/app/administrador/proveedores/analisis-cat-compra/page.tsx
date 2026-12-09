import { redirect } from "next/navigation";
import { GP_ROUTES } from "@/lib/gestionProductosRoutes";
import { getRol } from "@/lib/sesion";
import { PERMISOS, puede } from "@/lib/permisos";
import {
  listarCalidadesAnalisisCat,
  listarCombinacionesAnalisisCat,
} from "@/services/analisisCatFamilias.service";
import AnalisisCatClient from "@/components/proveedores/analisis-cat/AnalisisCatClient";

export const dynamic = "force-dynamic";

export default async function ComparacionCompraPage() {
  const rol = await getRol();
  if (!puede(rol, PERMISOS.comparacionCategorias.acceso)) {
    redirect(GP_ROUTES.ayudaVendedor.pxVenta.pxVtaSugerido);
  }

  const [combinaciones, calidades] = await Promise.all([
    listarCombinacionesAnalisisCat(),
    listarCalidadesAnalisisCat(),
  ]);

  return (
    <div className="area-page-shell">
      <AnalisisCatClient
        combinaciones={combinaciones}
        calidades={calidades}
        rol={rol}
        modo="compra"
      />
    </div>
  );
}
