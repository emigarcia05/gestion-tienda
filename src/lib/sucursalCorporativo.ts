/**
 * Sucursal semilla de gastos sin local físico (`suc_corporativo`, nombre CORPORATIVO).
 * No es columna del balance: el monto entra al pool y se reparte en partes iguales
 * entre las demás sucursales.
 */
export const SUCURSAL_CORPORATIVO_ID = "suc_corporativo";

export function esSucursalCorporativo(s: {
  id?: string | null;
  nombre?: string | null;
}): boolean {
  if (s.id === SUCURSAL_CORPORATIVO_ID) return true;
  return (s.nombre ?? "").trim().toLocaleUpperCase("es") === "CORPORATIVO";
}
