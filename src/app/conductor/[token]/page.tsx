import EnviosConductorPageClient from "@/components/envios/EnviosConductorPageClient";
import { LinkPublicoInvalido } from "@/components/shared/LinkPublicoInvalido";
import { tokenEnviosConductorValido } from "@/services/enviosConductorPublico.service";
import { cargarDatosPaginaConductor } from "@/services/enviosFinal.service";

export const dynamic = "force-dynamic";

/** Link público del Conductor: sin login; el middleware encierra al visitante en esta ruta. */
export default async function EnviosConductorPublicoPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  if (!tokenEnviosConductorValido(token)) {
    return <LinkPublicoInvalido />;
  }

  const { envios, clientes, direcciones, sucursales } =
    await cargarDatosPaginaConductor();

  return (
    <div className="area-page-shell">
      <EnviosConductorPageClient
        envios={envios}
        clientes={clientes}
        direcciones={direcciones}
        sucursales={sucursales}
        tokenPublico={token}
      />
    </div>
  );
}
