import FacturaCuentaCorrientePageClient from "@/components/facturacion/FacturaCuentaCorrientePageClient";
import { LinkPublicoInvalido } from "@/components/shared/LinkPublicoInvalido";
import { tokenCuentaCorrientePublicaSchema } from "@/lib/validations/factura";
import { resolverSesionCuentaCorrientePublica } from "@/services/clientes.service";
import { cargarCatalogosMarcaRubroProdTienda } from "@/services/rubrosProdTienda.service";

export const dynamic = "force-dynamic";

export default async function CuentaCorrientePublicaPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const parsed = tokenCuentaCorrientePublicaSchema.safeParse(token);
  if (!parsed.success) {
    return <LinkPublicoInvalido />;
  }

  const [sesion, catalogos] = await Promise.all([
    resolverSesionCuentaCorrientePublica(parsed.data),
    cargarCatalogosMarcaRubroProdTienda(),
  ]);

  if (!sesion.success) {
    return <LinkPublicoInvalido />;
  }

  return (
    <div className="area-page-shell">
      <FacturaCuentaCorrientePageClient
        marcasCatalogo={catalogos.marcasCatalogo}
        rubrosCatalogo={catalogos.rubrosCatalogo}
        visorPublico={{ token: parsed.data, sesion: sesion.data }}
      />
    </div>
  );
}
