import { listarCatalogoCobroFacturaAction } from "@/actions/factura";
import type { CobrosCuotaItem } from "@/lib/cobrosCuotas";
import type { FinAnaCosFinaPagoItem } from "@/lib/finAnaCosFinaPagos";

/** Catálogo de cobro de la sucursal; sin sucursal, listas vacías. */
export function listarCatalogoCobroFacturaSiHaySucursal(sucursalCodigo: string | undefined) {
  if (sucursalCodigo) return listarCatalogoCobroFacturaAction({ sucursalCodigo });
  return Promise.resolve({
    ok: true as const,
    data: {
      pagos: [] as FinAnaCosFinaPagoItem[],
      cuotas: [] as CobrosCuotaItem[],
    },
  });
}
