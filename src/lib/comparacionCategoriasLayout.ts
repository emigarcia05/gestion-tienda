/**
 * Ancho de Prioridad Vta (`ClassicFilteredTableLayout` `contentWidth="wide150"`).
 */

/** Ancho máximo de contenido (`ClassicFilteredTableLayout` `contentWidth="wide150"`). */
export const COMP_CATEGORIAS_CONTENT_WIDTH = "wide150" as const;

/** Padding horizontal reducido para maximizar el área de las tablas. */
export const COMP_CATEGORIAS_PAGE_CONTENT_CLASS = "!px-5";

/** Comparaciones arriba (40 %) e ítems o familias abajo (60 %). */
export const ANALISIS_CAT_STACK_CLASS = "flex h-full min-h-0 flex-1 flex-col gap-3 py-3";

/** Encabezado, filtros y grilla de comparaciones, sin thead. */
export const ANALISIS_CAT_PANEL_ARRIBA_CLASS = "flex min-h-0 flex-[2] basis-0 flex-col overflow-hidden";

/** Ítems de compra o familias de venta. */
export const ANALISIS_CAT_PANEL_ABAJO_CLASS = "flex min-h-0 flex-[3] basis-0 flex-col overflow-hidden";
