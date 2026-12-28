import { redirect } from "next/navigation";
import AsistenteIaBuscarColorImagenPageClient from "@/components/asistente-ia/AsistenteIaBuscarColorImagenPageClient";
import { GP_ROUTES } from "@/lib/gestionProductosRoutes";
import { PERMISOS, puede } from "@/lib/permisos";
import { getRol } from "@/lib/sesion";
import { cargarDatosPaginaAsistenteIa } from "@/services/prodIaDisenoPromp.service";

export const dynamic = "force-dynamic";

export default async function AsistenteIaBuscarColorImagenPage() {
  const rol = await getRol();
  if (!puede(rol, PERMISOS.asistenteIa.acceso)) {
    redirect(GP_ROUTES.ayudaVendedor.pxVenta.pxVtaSugerido);
  }

  const data = await cargarDatosPaginaAsistenteIa();

  return (
    <AsistenteIaBuscarColorImagenPageClient
      configBuscarCodigo={data.configBuscarCodigo}
      configDisenarColores={data.configDisenarColores}
      catalogoInicial={data.catalogo}
      catalogosDiseno={data.catalogosDiseno}
      esEditor={rol === "editor"}
      initialVista="buscar-codigo"
    />
  );
}
