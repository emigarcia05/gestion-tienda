import { redirect } from "next/navigation";
import MarketingObjetivosPageClient from "@/components/marketing/MarketingObjetivosPageClient";
import { GP_ROUTES } from "@/lib/gestionProductosRoutes";
import { PERMISOS, puede } from "@/lib/permisos";
import { getRol } from "@/lib/sesion";
import { cargarCatalogosPublicacionesMarketing } from "@/services/mktPublicacionesCatalogo.service";

export const dynamic = "force-dynamic";

export default async function MarketingObjetivosPublicacionesPage() {
  const rol = await getRol();
  if (!puede(rol, PERMISOS.marketing.acceso)) {
    redirect(GP_ROUTES.defaultEntry);
  }

  const esEditor = rol === "editor";
  const catalogos = await cargarCatalogosPublicacionesMarketing();

  const secciones = catalogos.seccionesIdeas.map((s) => ({
    id: s.id,
    nombre: s.nombre,
  }));

  return (
    <div className="area-page-shell">
      <MarketingObjetivosPageClient
        objetivosIniciales={catalogos.objetivos}
        redes={catalogos.redes}
        contenidos={catalogos.contenidos}
        secciones={secciones}
        esEditor={esEditor}
      />
    </div>
  );
}
