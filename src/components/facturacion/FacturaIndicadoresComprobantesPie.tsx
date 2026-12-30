import { fmtPrecio } from "@/lib/format";
import {
  PIE_INDICADOR_VALOR_CLASS,
  PIE_RESUMEN_ETIQUETA_CLASS,
  PIE_W_FULL_SHRINK_PX2_PY2_CLASS,
  W_FULL_MIN_W_0_CLASS,
} from "@/lib/ui-classes";
import { cn } from "@/lib/utils";

/** Pie de indicadores de Comprobantes y Cuenta Corriente. */
export default function FacturaIndicadoresComprobantesPie({
  cantComprobantes,
  totalVendido,
  pendienteDeCobro,
  tituloTotalVendido,
}: {
  cantComprobantes: number;
  totalVendido: number;
  pendienteDeCobro: number;
  tituloTotalVendido: string;
}) {
  return (
    <div
      className={cn("pie-pagina", PIE_W_FULL_SHRINK_PX2_PY2_CLASS)}
      role="region"
      aria-label="Indicadores del listado visible"
    >
      <div className="grid w-full grid-cols-3 gap-2">
        <div className={cn("finanzas-resumen-tarjeta", W_FULL_MIN_W_0_CLASS)}>
          <span className={PIE_RESUMEN_ETIQUETA_CLASS}>CANT. COMPROBANTES</span>
          <span className={PIE_INDICADOR_VALOR_CLASS}>
            {cantComprobantes.toLocaleString("es-AR")}
          </span>
        </div>
        <div
          className={cn("finanzas-resumen-tarjeta", W_FULL_MIN_W_0_CLASS)}
          title={tituloTotalVendido}
        >
          <span className={PIE_RESUMEN_ETIQUETA_CLASS}>TOTAL VENDIDO</span>
          <span className={PIE_INDICADOR_VALOR_CLASS}>
            ${fmtPrecio(totalVendido)}
          </span>
        </div>
        <div className={cn("finanzas-resumen-tarjeta", W_FULL_MIN_W_0_CLASS)}>
          <span className={PIE_RESUMEN_ETIQUETA_CLASS}>PENDIENTE DE COBRO</span>
          <span className={PIE_INDICADOR_VALOR_CLASS}>
            ${fmtPrecio(pendienteDeCobro)}
          </span>
        </div>
      </div>
    </div>
  );
}
