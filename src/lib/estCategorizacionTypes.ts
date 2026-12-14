/** Fila de Vtas por Prod. Los atributos salen de las columnas de `prod_lista`. */
export type EstCategorizacionItem = {
  codTienda: string;
  descripcionTienda: string;
  marca: string;
  rubro: string;
  subRubro: string;
  /** Nombre de `prod_lista.id_color`. Vacío si no tiene. */
  colores: string[];
  /** Texto para COLOR. */
  colorEtiqueta: string;
  /** Valor de `prod_lista.terminacion`. Vacío si no tiene. */
  terminaciones: string[];
  /** Texto para TERMINACION. */
  terminacionEtiqueta: string;
  /** `texto` de `prod_lista.id_presentacion`. Vacío si no tiene. */
  presentacionEtiqueta: string;
};
