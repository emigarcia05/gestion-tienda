/**
 * Fila semilla (`suc_corporativo`). No es un local de venta ni una columna del balance.
 * Un gasto sin sucursal (o todavía apuntando a esta fila) se reparte en partes iguales
 * entre las sucursales reales.
 */
export const SUCURSAL_CORPORATIVO_ID = "suc_corporativo";

export function esSucursalCorporativo(s: {
  id?: string | null;
  nombre?: string | null;
  codigo?: string | null;
}): boolean {
  if (s.id === SUCURSAL_CORPORATIVO_ID) return true;
  if ((s.codigo ?? "").trim().toLowerCase() === "corporativo") return true;
  return (s.nombre ?? "").trim().toLocaleUpperCase("es") === "CORPORATIVO";
}
