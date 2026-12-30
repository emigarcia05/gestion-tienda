"use client";

import type { FacturaResumenTotales } from "@/lib/factura";
import { fmtNumero, fmtPorcentajeTabla, fmtPrecio } from "@/lib/format";
import {
  PIE_RESUMEN_ETIQUETA_CLASS,
  PIE_RESUMEN_VALOR_CLASS,
  MIN_W_0_FLEX_1_CLASS,
} from "@/lib/ui-classes";
import { cn } from "@/lib/utils";

/** Pie de cinco tarjetas del remito Crear y del detalle de comprobante. */
export default function FacturaRemitoPieTotales({
  resumen,
}: {
  resumen: FacturaResumenTotales;
}) {
  return (
    <div
      className={cn(
        "pie-pagina flex min-h-12 shrink-0 items-center justify-center gap-2 overflow-hidden rounded-md px-2 py-1.5"
      )}
      aria-label="Resumen de totales"
    >
      <div className={cn("finanzas-resumen-tarjeta", MIN_W_0_FLEX_1_CLASS)}>
        <span className={PIE_RESUMEN_ETIQUETA_CLASS}>CANT. ITEMS</span>
        <span className={PIE_RESUMEN_VALOR_CLASS}>{fmtNumero(resumen.totalItem)}</span>
      </div>
      <div className={cn("finanzas-resumen-tarjeta", MIN_W_0_FLEX_1_CLASS)}>
        <span className={PIE_RESUMEN_ETIQUETA_CLASS}>TOTAL S/ DESC.</span>
        <span className={PIE_RESUMEN_VALOR_CLASS}>{`$${fmtPrecio(resumen.totalLista)}`}</span>
      </div>
      <div className={cn("finanzas-resumen-tarjeta", MIN_W_0_FLEX_1_CLASS)}>
        <span className={PIE_RESUMEN_ETIQUETA_CLASS}>DESC. PROMEDIO</span>
        <span className={PIE_RESUMEN_VALOR_CLASS}>
          {fmtPorcentajeTabla(resumen.descPctPromedio)}
        </span>
      </div>
      <div className={cn("finanzas-resumen-tarjeta", MIN_W_0_FLEX_1_CLASS)}>
        <span className={PIE_RESUMEN_ETIQUETA_CLASS}>DESC.</span>
        <span className={PIE_RESUMEN_VALOR_CLASS}>{`$${fmtPrecio(resumen.descPesos)}`}</span>
      </div>
      <div className={cn("finanzas-resumen-tarjeta", MIN_W_0_FLEX_1_CLASS)}>
        <span className={PIE_RESUMEN_ETIQUETA_CLASS}>TOTAL C/ DESC.</span>
        <span className={PIE_RESUMEN_VALOR_CLASS}>{`$${fmtPrecio(resumen.totalConDesc)}`}</span>
      </div>
    </div>
  );
}
