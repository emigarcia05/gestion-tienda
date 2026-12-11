/** Una fila por mes y sucursal. `sucursalId` null = venta sin sucursal resuelta. */
export interface VentaIvaMesSucursal {
  anio: number;
  mes: number;
  sucursalId: string | null;
  /** Neto de facturas y NC fiscales (`imp_total × cotizacion`). */
  iva: number;
  /** Neto de facturas y NC no fiscales. */
  noIva: number;
}

export interface SumaVtasIva {
  iva: number;
  noIva: number;
  total: number;
}

/** Suma las filas del sucursal elegido (null = todas) y de los años × meses marcados. */
export function sumarVtasIva(
  filas: readonly VentaIvaMesSucursal[],
  filtro: { sucursalId: string | null; anios: readonly number[]; meses: readonly number[] }
): SumaVtasIva {
  let iva = 0;
  let noIva = 0;
  for (const fila of filas) {
    if (filtro.sucursalId != null && fila.sucursalId !== filtro.sucursalId) continue;
    if (filtro.anios.length > 0 && !filtro.anios.includes(fila.anio)) continue;
    if (filtro.meses.length > 0 && !filtro.meses.includes(fila.mes)) continue;
    iva += fila.iva;
    noIva += fila.noIva;
  }
  iva = Math.round(iva * 100) / 100;
  noIva = Math.round(noIva * 100) / 100;
  return { iva, noIva, total: Math.round((iva + noIva) * 100) / 100 };
}
