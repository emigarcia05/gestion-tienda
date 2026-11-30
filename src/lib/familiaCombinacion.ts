/** Parte vacía de la clave. Los id de catálogo no usan este carácter. */
const VACIO = "-";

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

/** Texto que se muestra y se guarda en `familia_nombre`. El sub-rubro y la línea vacíos no se escriben. */
export function nombreCombinacionFamilia(partes: {
  rubro: string;
  subRubro: string | null;
  marca: string;
  linea: string | null;
}): string {
  return [partes.rubro, partes.subRubro, partes.marca, partes.linea]
    .map((parte) => parte?.trim() ?? "")
    .filter((parte) => parte.length > 0)
    .join(" · ");
}
