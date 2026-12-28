/** Etiqueta de proveedor en selects de lista de precios: `[PREFIJO] NOMBRE`. */
export function etiquetaProveedorConPrefijo(prefijo: string, nombre: string): string {
  return `[${prefijo}] ${nombre}`;
}
