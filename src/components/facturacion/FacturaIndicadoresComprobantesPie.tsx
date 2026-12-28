import { fmtPrecio } from "@/lib/format";
import {
  PIE_INDICADOR_VALOR_CLASS,
  PIE_RESUMEN_ETIQUETA_CLASS,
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
      className={cn("pie-pagina", "w-full shrink-0 px-2 py-2")}
      role="region"
      aria-label="Indicadores del listado visible"
    >
      <div className="grid w-full grid-cols-3 gap-2">
        <div className={cn("finanzas-resumen-tarjeta", "min-w-0 w-full")}>
          <span className={PIE_RESUMEN_ETIQUETA_CLASS}>CANT. COMPROBANTES</span>
          <span className={PIE_INDICADOR_VALOR_CLASS}>
            {cantComprobantes.toLocaleString("es-AR")}
          </span>
        </div>
        <div
          className={cn("finanzas-resumen-tarjeta", "min-w-0 w-full")}
          title={tituloTotalVendido}
        >
          <span className={PIE_RESUMEN_ETIQUETA_CLASS}>TOTAL VENDIDO</span>
          <span className={PIE_INDICADOR_VALOR_CLASS}>
            ${fmtPrecio(totalVendido)}
          </span>
        </div>
        <div className={cn("finanzas-resumen-tarjeta", "min-w-0 w-full")}>
          <span className={PIE_RESUMEN_ETIQUETA_CLASS}>PENDIENTE DE COBRO</span>
          <span className={PIE_INDICADOR_VALOR_CLASS}>
            ${fmtPrecio(pendienteDeCobro)}
          </span>
        </div>
      </div>
    </div>
  );
}
