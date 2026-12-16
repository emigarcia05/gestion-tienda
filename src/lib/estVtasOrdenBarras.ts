/** Orden de las barras de los gráficos 1 y 2 (Vtas por Prod. y Vtas, Ptos y Cobros). */
export type OrdenBarrasVtas = "mayor" | "menor" | "abc";

export const ORDENES_BARRAS_VTAS: readonly { id: OrdenBarrasVtas; etiqueta: string }[] = [
  { id: "mayor", etiqueta: "MAYOR" },
  { id: "menor", etiqueta: "MENOR" },
  { id: "abc", etiqueta: "ABC" },
];

export function compararBarrasVtas(
  a: { valor: number; etiqueta: string },
  b: { valor: number; etiqueta: string },
  orden: OrdenBarrasVtas
): number {
  const alfa = a.etiqueta.localeCompare(b.etiqueta, "es", { sensitivity: "base" });
  if (orden === "abc") return alfa || b.valor - a.valor;
  const porValor = orden === "menor" ? a.valor - b.valor : b.valor - a.valor;
  return porValor || alfa;
}
