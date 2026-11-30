/** Parte vacía de la clave. Los id de catálogo no usan este carácter. */
const VACIO = "-";

export const FAMILIA_SIN_SUB_RUBRO = "SIN SUB-RUBRO";
export const FAMILIA_SIN_LINEA = "SIN LÍNEA";

export type CombinacionFamiliaIds = {
  idRubro: string;
  idSubRubro: string | null;
  idMarca: string;
  idMarcaLinea: string | null;
};

/** Identidad estable de la familia. El vacío entra en la clave. */
export function claveCombinacionFamilia(ids: CombinacionFamiliaIds): string {
  return [ids.idRubro, ids.idSubRubro ?? VACIO, ids.idMarca, ids.idMarcaLinea ?? VACIO].join("|");
}

/** Texto que se muestra y se guarda en `familia_nombre`. */
export function nombreCombinacionFamilia(partes: {
  rubro: string;
  subRubro: string | null;
  marca: string;
  linea: string | null;
}): string {
  return [
    partes.rubro,
    partes.subRubro ?? FAMILIA_SIN_SUB_RUBRO,
    partes.marca,
    partes.linea ?? FAMILIA_SIN_LINEA,
  ].join(" · ");
}
