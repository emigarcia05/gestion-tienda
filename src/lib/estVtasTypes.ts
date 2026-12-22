import type { EstCategorizacionItem } from "@/lib/estCategorizacionTypes";

/** Modo de agregación para gráficos de Estadísticas Vtas. */
export type EstVtasModoUnidad = "unidad" | "suma";

/**
 * Valor del filtro TIPO.
 * Vtas por Prod. solo usa `unidad` y `suma`.
 * En Proyecciones, `ingresos`, `mc` y `mcPesos` se calculan en pesos.
 * `mc` se muestra en porcentaje. `mcPesos` se muestra en pesos.
 */
export type EstVtasTipoVista = EstVtasModoUnidad | "ingresos" | "mc" | "mcPesos";

/** Unidad, litros, pesos de INGRESOS o pesos de M.C. en Proyecciones. */
export type EstVtasModoMedida = EstVtasModoUnidad | "ingresos" | "mc";

/** Pesos: el aporte 0 se descarta y el negativo (NC) se conserva. */
export function esEstVtasModoPesos(modo: EstVtasModoMedida): boolean {
  return modo === "ingresos" || modo === "mc";
}

export function esEstVtasTipoEnConstruccion(_tipo: EstVtasTipoVista): boolean {
  return false;
}

export function etiquetaEstVtasTipoEnConstruccion(tipo: EstVtasTipoVista): string {
  if (tipo === "ingresos") return "INGRESOS";
  if (tipo === "mc") return "M.C. EN %";
  if (tipo === "mcPesos") return "M.C. EN $";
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

/** Dimensión usable en los gráficos, incluida sucursal. */
export type EstVtasDimensionGrafico = EstVtasEjeY | "sucursal";

/**
 * Orden único de Dimensión y Desglose.
 * SUCURSAL va siempre primera. `variante` se muestra como PRESENTACION.
 */
const EST_VTAS_DIMENSION_OPTIONS: readonly {
  value: EstVtasDimensionGrafico;
  label: string;
}[] = [
  { value: "sucursal", label: "SUCURSAL" },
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
 * de la elegida en el select Dimensión, incluida sucursal.
 */
export type EstVtasDesglose = "ninguno" | EstVtasDimensionGrafico;

const EST_VTAS_DESGLOSE_NINGUNO = {
  value: "ninguno" as const,
  label: "SIN DESGLOSE",
};

function opcionesDesgloseConSucursalPrimero(
  excluir: readonly EstVtasDimensionGrafico[]
): { value: EstVtasDesglose; label: string }[] {
  const dimensiones = EST_VTAS_DIMENSION_OPTIONS.filter((o) => !excluir.includes(o.value));
  const sucursal = dimensiones.find((o) => o.value === "sucursal");
  const resto = dimensiones.filter((o) => o.value !== "sucursal");
  return [
    ...(sucursal ? [{ value: sucursal.value, label: sucursal.label }] : []),
    EST_VTAS_DESGLOSE_NINGUNO,
    ...resto,
  ];
}

/** Desglose del gráfico de tiempo: SUCURSAL primero, después SIN DESGLOSE y el resto. */
export function opcionesDesgloseTiempoEstVtas(): readonly { value: EstVtasDesglose; label: string }[] {
  return opcionesDesgloseConSucursalPrimero([]);
}

/** Opciones de desglose excluyendo la dimensión ya elegida (sin repetir). SUCURSAL va primera si entra. */
export function opcionesDesgloseEstVtas(
  dimension: EstVtasDimensionGrafico
): readonly { value: EstVtasDesglose; label: string }[] {
  return opcionesDesgloseConSucursalPrimero([dimension]);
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
   * Litros por unidad vendida. La presentación está en LTS o convierte a LTS.
   * `null` si el ítem no se mide en litros.
   */
  factorLitros: number | null;
  /**
   * Pesos por unidad de la proyección de INGRESOS.
   * En la fila proyectada vale 1: `vtasEnUn` ya trae los pesos estimados.
   */
  factorIngresos?: number;
  /**
   * Pesos de M.C. por peso de ingreso proyectado.
   * M.C. POND. PROM. de la marcación / 100. El histórico no usa este factor.
   */
  factorMc?: number;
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
  /**
   * Pesos registrados de la línea: `importe × cotizacion`. La NC resta.
   * En una fila proyectada no viene: ahí `vtasEnUn` ya trae los pesos estimados.
   */
  vtasEnPesos?: number;
  /**
   * M.C. registrado: ingreso sin IVA de la línea menos el costo congelado
   * en `bal_cx_mercaderia`. La NC resta. En una fila proyectada no viene.
   */
  vtasEnMc?: number;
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
