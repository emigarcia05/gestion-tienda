/** Texto de la comparación: solo los atributos que el usuario eligió, en este orden. */
export function textoCombinacionAnalisisCat(partes: {
  rubro: string;
  subrubro?: string | null;
  color?: string | null;
  terminacion?: string | null;
  calidad?: string | null;
}): string {
  return [partes.rubro, partes.subrubro, partes.color, partes.terminacion, partes.calidad]
    .map((parte) => parte?.trim() ?? "")
    .filter((parte) => parte.length > 0)
    .join(" ");
}
