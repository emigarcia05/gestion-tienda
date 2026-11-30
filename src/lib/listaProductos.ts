/** `prod_familias` en **Gestionar Familias**. `descripciones` sirve para buscar la familia por el ítem. */
/** Fila del selector **Gestionar Items** (mismo criterio que Seleccionar Productos). */
export type ItemSelectorFamilia = {
  codTienda: string;
  descripcion: string;
  enFamilia: boolean;
};

export type FamiliaCatalogoItem = {
  id: string;
  nombre: string;
  descripciones: string[];
  /** Hay URL de ficha técnica. */
  tieneFicha: boolean;
  url: string;
};

/** `prod_marcas_linea` dentro de una marca. `productos` = filas `prod_lista` con ese `id_marca_linea`. */
export type LineaMarcaCatalogoItem = {
  id: string;
  nombre: string;
  productos: number;
};

/** Marca con sus líneas, en **Gestionar Líneas**. */
export type MarcaConLineasCatalogoItem = {
  id: string;
  nombre: string;
  lineas: LineaMarcaCatalogoItem[];
};

/** `prod_marcas` en **Gestionar Marcas**; `productos` = filas `prod_lista` vinculadas. */
export type MarcaCatalogoItem = {
  id: string;
  nombre: string;
  formatoCodTintometrico: string | null;
  /** `prod_marcas.cod_tintometrico`: se puede elegir como marca del COD. COLOR. */
  codTintometrico: boolean;
  productos: number;
};

/** `prod_sub_rubros` de un rubro; `productos` = filas `prod_lista` con ese `id_sub_rubro`. */
export type SubRubroCatalogoItem = {
  id: string;
  nombre: string;
  productos: number;
};

/** `prod_rubros` en **Gestionar Rubros**; `productos` = filas `prod_lista` con ese `id_rubro`. */
export type RubroCatalogoItem = {
  id: string;
  nombre: string;
  productos: number;
  subRubros: SubRubroCatalogoItem[];
};

/** Opción de un Select de **Agregar Item** (presentación = `texto`, color = `nombre`). */
export type OpcionCatalogoItem = {
  id: string;
  nombre: string;
};
