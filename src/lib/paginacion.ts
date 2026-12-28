/** Páginas visibles: primera, última y ±2 de la actual; el resto se resume con "...". */
export function paginasVisiblesPaginacion(
  paginaActual: number,
  totalPaginas: number
): (number | "...")[] {
  const paginas: (number | "...")[] = [];
  for (let i = 1; i <= totalPaginas; i++) {
    if (i === 1 || i === totalPaginas || (i >= paginaActual - 2 && i <= paginaActual + 2)) {
      paginas.push(i);
    } else if (paginas[paginas.length - 1] !== "...") {
      paginas.push("...");
    }
  }
  return paginas;
}
