import { redirect } from "next/navigation";
import MarketingCalendarioPageClient from "@/components/marketing/MarketingCalendarioPageClient";
import { GP_ROUTES } from "@/lib/gestionProductosRoutes";
import { PERMISOS, puede } from "@/lib/permisos";
import { getRol } from "@/lib/sesion";
import { cargarCatalogosPublicacionesMarketing } from "@/services/mktPublicacionesCatalogo.service";
import { listarMktPublicacionesCalendario } from "@/services/mktPublicaciones.service";

export const dynamic = "force-dynamic";

export default async function MarketingCalendarioPublicacionesPage() {
  const rol = await getRol();
  if (!puede(rol, PERMISOS.marketing.acceso)) {
    redirect(GP_ROUTES.defaultEntry);
  }

  const esEditor = rol === "editor";
  const [catalogos, publicaciones] = await Promise.all([
    cargarCatalogosPublicacionesMarketing(),
    listarMktPublicacionesCalendario(),
  ]);

  return (
    <div className="area-page-shell">
      <MarketingCalendarioPageClient
        redesIniciales={catalogos.redes}
        contenidosIniciales={catalogos.contenidos}
        seccionesIdeas={catalogos.seccionesIdeas}
        objetivosIniciales={catalogos.objetivos}
        publicaciones={publicaciones}
        esEditor={esEditor}
      />
    </div>
  );
}
