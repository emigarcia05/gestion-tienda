import type {
  CompetidorFalloRelevamientoFila,
  CompetidorPrecioFila,
} from "@/lib/competenciaPreciosFilaResumen";
import type { VinculoPxCompetencia } from "@/lib/pxCompetenciaVinculos";

/** Misma clave que usa el modal PX COMPETENCIA de Comp. Para Compra. */
export function idReferenciaPxCompetencia(codTienda: string, competenciaId: string): string {
  return `${codTienda}:${competenciaId}`;
}

/** Opción de competidor con precio (armado en servidor para resumen/detalle). */
export type OpcionPxCompetencia = {
  competenciaId: string;
  nombre: string;
  px: number | null;
};

export type ItemPxCompetenciaTabla = {
  id: string;
  codItem: string;
  descripcion: string;
  costoCompra: number;
  /** Precio lista principal DUX (`prod_lista_precios`, id lista principal). Referencia DIF TIENDA vs promedio. */
  pxListaTienda: number;
  pxPromedio: number | null;
  difPctTiendaVsPromedio: number | null;
  competidoresPrecioDetalle: CompetidorPrecioFila[];
  competidoresFalloDetalle: CompetidorFalloRelevamientoFila[];
  vinculosCompetencia: VinculoPxCompetencia[];
};
