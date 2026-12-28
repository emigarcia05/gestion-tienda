import { CELDA_NUMERO_DERECHA_CLASS } from "@/lib/ui-classes";
import { cn } from "@/lib/utils";

/** Importe de libro: negativo en `text-destructive`. */
export function claseImporteLibro(n: number) {
  return cn(CELDA_NUMERO_DERECHA_CLASS, n < 0 && "text-destructive");
}

/** Pie de Balance IVA / IIBB según el filtro de mes y año. */
export function etiquetaTotalPeriodoLibro(mes: number | null, anio: number | null): string {
  if (mes != null && anio != null) return "TOTAL DEL MES";
  if (anio != null) return "TOTAL DEL AÑO";
  return "TOTAL";
}
