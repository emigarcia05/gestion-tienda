import type { EstCategorizacionItem } from "@/lib/estCategorizacionTypes";

/** Modo de agregación para gráficos de Estadísticas Vtas. */
export type EstVtasModoUnidad = "unidad" | "suma";

/**
 * Valor del filtro TIPO.
 * `pesos`, `ingresosTotal` y `mcNeto` se listan y quedan en construcción.
 */
export type EstVtasTipoVista =
  | EstVtasModoUnidad
  | "pesos"
  | "ingresosTotal"
  | "mcNeto";

export function esEstVtasTipoEnConstruccion(tipo: EstVtasTipoVista): boolean {
  return tipo === "pesos" || tipo === "ingresosTotal" || tipo === "mcNeto";
}

export function etiquetaEstVtasTipoEnConstruccion(tipo: EstVtasTipoVista): string {
  if (tipo === "pesos") return "PESOS $";
  if (tipo === "ingresosTotal") return "INGRESOS TOTAL";
  if (tipo === "mcNeto") return "M.C NETO";
  return "";
}

/** Dimensiones de producto del eje Y. */
export type EstVtasEjeY =
  | "rubro"
  | "subRubro"
  | "marca"
  | "linea"
  | "variante"
  | "color"
  | "terminacion";

/** Dimensión usable en los gráficos. `sucursal` queda en el tipo por el filtro de página. */
export type EstVtasDimensionGrafico = EstVtasEjeY | "sucursal";

/**
 * Orden único de Dimensión y Desglose.
 * `variante` se muestra como PRESENTACION.
 */
const EST_VTAS_DIMENSION_OPTIONS: readonly {
  value: EstVtasEjeY;
  label: string;
}[] = [
  { value: "rubro", label: "RUBRO" },
  { value: "subRubro", label: "SUBRUBRO" },
  { value: "marca", label: "MARCA" },
  { value: "linea", label: "LINEA" },
  { value: "variante", label: "PRESENTACION" },
  { value: "color", label: "COLOR" },
  { value: "terminacion", label: "TERMINACION" },
] as const;

export function etiquetaEstVtasDimension(d: EstVtasDimensionGrafico): string {
  return (
    EST_VTAS_DIMENSION_OPTIONS.find((o) => o.value === d)?.label ??
    "PRESENTACION"
  );
}

export function esEstVtasEjeY(d: EstVtasDimensionGrafico): d is EstVtasEjeY {
  return d !== "sucursal";
}

/**
 * Desglose del gráfico 1: sin desglose, o cualquier dimensión distinta
 * de la elegida en el select Dimensión (eje Y).
 */
export type EstVtasDesglose = "ninguno" | EstVtasDimensionGrafico;

const EST_VTAS_DESGLOSE_NINGUNO = {
  value: "ninguno" as const,
  label: "SIN DESGLOSE",
};

/** Desglose del gráfico de tiempo: SIN DESGLOSE y todas las dimensiones de producto. */
export function opcionesDesgloseTiempoEstVtas(): readonly { value: EstVtasDesglose; label: string }[] {
  return [EST_VTAS_DESGLOSE_NINGUNO, ...EST_VTAS_DIMENSION_OPTIONS];
}

/** Opciones de desglose excluyendo la dimensión ya elegida (sin repetir). */
export function opcionesDesgloseEstVtas(
  dimension: EstVtasDimensionGrafico
): readonly { value: EstVtasDesglose; label: string }[] {
  return [
    EST_VTAS_DESGLOSE_NINGUNO,
    ...EST_VTAS_DIMENSION_OPTIONS.filter((o) => o.value !== dimension),
  ];
}

/** Opciones de dimensión (eje Y) excluyendo el desglose activo (si no es ninguno). */
export function opcionesDimensionEstVtas(
  desglose: EstVtasDesglose
): readonly { value: EstVtasDimensionGrafico; label: string }[] {
  if (desglose === "ninguno") return EST_VTAS_DIMENSION_OPTIONS;
  return EST_VTAS_DIMENSION_OPTIONS.filter((o) => o.value !== desglose);
}

/** Producto tipado para Estadísticas Vtas (categorización + factor de suma). */
export type EstVtasProductoItem = EstCategorizacionItem & {
  /**
   * Multiplicador para el tipo **UN. MEDIDA**:
   * conversión a unidad con suma, o presentación numérica si la unidad medida suma; si no, 1.
   */
  factorSuma: number;
};

/** Unidades netas de un producto, sucursal y mes (NC restan). Salen de las líneas de comprobantes. */
export type EstVtasVentaItem = {
  sucursalId: string;
  mes: number;
  anio: number;
  /** Día del mes (1–31), en fecha UTC del comprobante. */
  dia: number;
  /** 1 = lunes … 7 = domingo. */
  diaSemana: number;
  codTienda: string;
  vtasEnUn: number;
};

/** Punto del gráfico dimensión (eje Y) × Un. vendidas (eje X). */
export type EstVtasBarraDimension = {
  etiqueta: string;
  unidades: number;
  /** Id estable (p. ej. sucursalId); si falta, se usa la etiqueta. */
  id?: string;
};

/** Barra hija dentro de un grupo (desglose del gráfico 1). */
type EstVtasBarraHija = {
  id: string;
  etiqueta: string;
  unidades: number;
};

/**
 * Grupo del gráfico 1 con desglose:
 * categoría de la dimensión + barras hijas del desglose.
 */
export type EstVtasGrupoDimension = {
  etiqueta: string;
  id: string;
  unidades: number;
  hijos: EstVtasBarraHija[];
};

/** Selección en desglose jerárquico (dimensión + valor de desglose). */
export type EstVtasSeleccionDesglose = {
  categoria: string;
  categoriaId: string;
  hijoEtiqueta: string;
  hijoId: string;
};

/** Filtro dimensional de producto (categoría elegida en un gráfico). */
export type EstVtasFiltroDimension = {
  ejeY: EstVtasEjeY;
  etiqueta: string;
};

/** Punto del gráfico temporal: mes (1–12) × Un. vendidas. */
export type EstVtasPuntoMensual = {
  mes: number;
  unidades: number;
};

/** Fila del Top 10 productos (gráfico 2 · tabla). */
export type EstVtasBarraProducto = {
  codTienda: string;
  /** Descripción del producto (columna DESCRIPCION). */
  etiqueta: string;
  /**
   * TO. — total de unidades (o suma) con los filtros activos
   * (página + selección G1 si hay).
   */
  totalPeriodo: number;
  /**
   * PM. — `totalPeriodo / cantidadPeriodos`.
   * `cantidadPeriodos` = años seleccionados × meses seleccionados
   * (ej. JUN+JUL = 2; 2025+2026 con 12 meses = 24).
   */
  promedioMensual: number;
};
