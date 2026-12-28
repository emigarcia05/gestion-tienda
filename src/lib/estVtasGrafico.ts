import {
  fmtCantidadEstadistica,
  fmtIngresosEstadistica,
  fmtPctMcProyeccion,
} from "@/lib/format";

/** Tres letras de la etiqueta del hijo. El nombre completo va en el tooltip. */
export function resumenTresLetrasEstVtas(etiqueta: string): string {
  const letras = etiqueta.replace(/[^0-9A-Za-zÁÉÍÓÚÜÑáéíóúüñ]/g, "");
  const base = (letras.length > 0 ? letras : etiqueta.trim()).slice(0, 3);
  return base.toLocaleUpperCase("es-AR");
}

/** Ancho de barra horizontal: mínimo 2 % si el valor es positivo. */
export function anchoBarraPctEstVtas(valor: number, max: number): number {
  if (max <= 0 || valor <= 0) return 0;
  return Math.max((valor / max) * 100, 2);
}

/** Cifra de gráfico: % de M.C., millones o cantidad. */
export function textoValorEstadistica(
  n: number,
  enPesos: boolean,
  enPorcentaje: boolean
): string {
  if (enPorcentaje) return fmtPctMcProyeccion(n);
  if (enPesos) return fmtIngresosEstadistica(n);
  return fmtCantidadEstadistica(n);
}
