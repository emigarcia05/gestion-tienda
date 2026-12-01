import { redirect } from "next/navigation";
import { GP_ROUTES } from "@/lib/gestionProductosRoutes";
import { getRol } from "@/lib/sesion";
import { PERMISOS, puede } from "@/lib/permisos";
import {
  listarCalidadesAnalisisCat,
  listarRubrosAnalisisCat,
} from "@/services/analisisCatFamilias.service";
import AnalisisCatClient from "@/components/proveedores/analisis-cat/AnalisisCatClient";

export const dynamic = "force-dynamic";

export default async function ComparacionCategoriasPage() {
  const rol = await getRol();
  if (!puede(rol, PERMISOS.comparacionCategorias.acceso)) {
    redirect(GP_ROUTES.ayudaVendedor.pxVenta.pxVtaSugerido);
  }

  const [rubros, calidades] = await Promise.all([
    listarRubrosAnalisisCat(),
    listarCalidadesAnalisisCat(),
  ]);

  return (
    <div className="area-page-shell">
      <AnalisisCatClient rubros={rubros} calidades={calidades} rol={rol} />
    </div>
  );
}
