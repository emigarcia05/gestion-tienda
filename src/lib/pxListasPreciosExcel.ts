import { resolverCategoriaMargenPxListas } from "@/lib/pxListasPreciosCategoria";
import { PX_LISTAS_COMP_REF_NINGUNO } from "@/lib/pxListasCompetenciaRef";
import type { FinAnaMcCategoriaItem } from "@/lib/finAnaMcCategorias";
import type {
  ItemPxListasPreciosTabla,
  ListaPrecioPxListasColumna,
} from "@/lib/pxListasPrecios";
import { roundMargenPxListaPct, roundPxListaEntero } from "@/lib/pxListasPreciosFormat";

export type HojaPxListasExcel = {
  filas: (string | number | null)[][];
  anchos: { wch: number }[];
};

function celdaNumero(valor: number | null | undefined, redondear: (n: number) => number): number | null {
  if (valor == null || Number.isNaN(valor)) return null;
  return redondear(valor);
}

/**
 * Una fila de encabezado y una por producto activo.
 * Cada lista aporta PX y % MARCACION; **1 - GENERAL** también REF.
 */
export function armarHojaPxListasExcel(input: {
  items: readonly ItemPxListasPreciosTabla[];
  listas: readonly ListaPrecioPxListasColumna[];
  idListaGeneral: number | null;
  categoriasMc: readonly FinAnaMcCategoriaItem[];
}): HojaPxListasExcel {
  const encabezado: string[] = ["COD. TIENDA", "DESCRIPCIÓN", "CATEGORÍA M.C"];
  const anchos: { wch: number }[] = [{ wch: 16 }, { wch: 48 }, { wch: 18 }];

  for (const lista of input.listas) {
    const nombre = lista.nombreLista.trim().toUpperCase();
    const esGeneral = input.idListaGeneral != null && lista.idLista === input.idListaGeneral;
    if (esGeneral) {
      encabezado.push(`${nombre} REF.`);
      anchos.push({ wch: 12 });
    }
    encabezado.push(`${nombre} PX`, `${nombre} % MARCACION`);
    anchos.push({ wch: 14 }, { wch: 18 });
  }

  const filas: (string | number | null)[][] = [encabezado];
  for (const item of input.items) {
    const general = input.listas.find((lista) => lista.idLista === input.idListaGeneral);
    const celdaGeneral = general
      ? item.preciosPorLista.find((precio) => precio.idLista === general.idLista)
      : undefined;
    const categoria = resolverCategoriaMargenPxListas(celdaGeneral?.margenPct, [...input.categoriasMc]);
    const ref = item.opcionesCompetenciaRef.find(
      (opcion) => opcion.competenciaId === item.competenciaIdPxListaGeneral
    );
    const fila: (string | number | null)[] = [
      item.codTienda,
      item.descripcion,
      categoria,
    ];
    for (const lista of input.listas) {
      const celda = item.preciosPorLista.find((precio) => precio.idLista === lista.idLista);
      const esGeneral = input.idListaGeneral != null && lista.idLista === input.idListaGeneral;
      if (esGeneral) {
        fila.push(ref?.etiqueta ?? PX_LISTAS_COMP_REF_NINGUNO);
      }
      fila.push(
        celdaNumero(celda?.pxEfectivo, roundPxListaEntero),
        celdaNumero(celda?.margenPct, roundMargenPxListaPct)
      );
    }
    filas.push(fila);
  }

  return { filas, anchos };
}
