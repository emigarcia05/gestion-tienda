import { fmtPrecio } from "@/lib/format";

/** Categoría de monto de venta (`est_vtas_monto_cat`). */
export interface EstVtasMontoCatItem {
  id: string;
  nombre: string;
  /** Inclusive. */
  desde: number;
  /** Exclusivo: este peso entra en la categoría que empieza acá. */
  hasta: number;
}

export interface RangoMontoVenta {
  desde: number;
  hasta: number;
}

/** `[desde, hasta)`. El monto igual a `hasta` no entra en este rango. */
export function montoVentaEnRango(montoVenta: number, rango: RangoMontoVenta): boolean {
  return montoVenta >= rango.desde && montoVenta < rango.hasta;
}

/** Dos rangos `[desde, hasta)` se pisan. Tocarse en el borde no es solape. */
export function rangosMontoSeSolapan(a: RangoMontoVenta, b: RangoMontoVenta): boolean {
  return a.desde < b.hasta && b.desde < a.hasta;
}

/** `1 – 10.000`, con el punto de miles de los precios. */
export function etiquetaRangoMontoVenta(desde: number, hasta: number): string {
  return `${fmtPrecio(desde)} – ${fmtPrecio(hasta)}`;
}
