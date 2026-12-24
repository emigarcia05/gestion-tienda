/** Estados de `prod_precios_competencia.estado` (vínculo producto × competidor). */
export const ESTADO_RELEVAMIENTO_COMPETENCIA = {
  SIN_URL: "SIN_URL",
  PENDIENTE: "PENDIENTE",
  OK: "OK",
  SIN_PRECIO: "SIN_PRECIO",
  ERROR: "ERROR",
} as const;

export function etiquetaEstadoRelevamiento(estado: string | null | undefined): string {
  switch (estado) {
    case ESTADO_RELEVAMIENTO_COMPETENCIA.OK:
      return "OK";
    case ESTADO_RELEVAMIENTO_COMPETENCIA.SIN_PRECIO:
      return "Sin Precio";
    case ESTADO_RELEVAMIENTO_COMPETENCIA.ERROR:
      return "Error";
    case ESTADO_RELEVAMIENTO_COMPETENCIA.PENDIENTE:
      return "Pendiente";
    case ESTADO_RELEVAMIENTO_COMPETENCIA.SIN_URL:
      return "Sin URL";
    default:
      return "Sin URL";
  }
}
