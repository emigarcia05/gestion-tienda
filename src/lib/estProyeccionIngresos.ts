/** Pesos netos cobrados de una columna de Margen Contribución en un mes de la base. */
export type FormaMesIngresoProyeccion = {
  anio: number;
  mes: number;
  /** Fila `cobros_cx_fin`: forma × entidad × cuota. */
  cxFinId: string;
  monto: number;
};

/**
 * Descuento actual de la columna en Margen Contribución.
 * Negativo baja el precio (−25 → se cobra el 75 %).
 */
export type DescuentoActualFormaProyeccion = {
  cxFinId: string;
  descuentoPct: number;
};

/** PX actual por `cod_tienda` y la mezcla cobrada de la base. */
export type BaseIngresosProyeccion = {
  pxPorCod: Record<string, number>;
  /**
   * M.C. de la marcación del producto, recalculado con la misma mezcla cobrada.
   * Puntos porcentuales: 22,6 = 22,6 %. Sin marcación o sin mezcla, el producto no entra.
   */
  mcPondPromPorCod: Record<string, number>;
  formas: FormaMesIngresoProyeccion[];
  descuentosActuales: DescuentoActualFormaProyeccion[];
};

export const BASE_INGRESOS_PROYECCION_VACIA: BaseIngresosProyeccion = {
  pxPorCod: {},
  mcPondPromPorCod: {},
  formas: [],
  descuentosActuales: [],
};

/**
 * Clave entera 0…300 de `fin_ana_mc_marcacion`.
 * PORC. UTILIDAD publicado se redondea al entero más cercano.
 */
export function marcacionDePorcUtilidadProyeccion(
  porcUtilidad: number | null
): number | null {
  if (porcUtilidad == null || !Number.isFinite(porcUtilidad)) return null;
  const marcacion = Math.round(porcUtilidad);
  if (marcacion < 0 || marcacion > 300) return null;
  return marcacion;
}

/**
 * M.C. en pesos de un ingreso.
 * `mcPondProm` está en puntos porcentuales (22,6 → 22,6 %).
 */
export function mcPesosDesdeIngreso(
  ingreso: number,
  mcPondProm: number | null | undefined
): number {
  if (!Number.isFinite(ingreso)) return 0;
  if (mcPondProm == null || !Number.isFinite(mcPondProm)) return 0;
  return ingreso * (mcPondProm / 100);
}

/**
 * Pesos netos por columna en los meses de la base.
 * La nota de crédito resta. Una columna con neto ≤ 0 no entra.
 */
export function pesosNetosPorColumnaIngresos(params: {
  periodos: readonly { mes: number; anio: number }[];
  formas: readonly FormaMesIngresoProyeccion[];
}): Record<string, number> {
  const periodosSet = new Set(params.periodos.map((p) => `${p.anio}-${p.mes}`));
  const montos = new Map<string, number>();
  for (const fila of params.formas) {
    if (!periodosSet.has(`${fila.anio}-${fila.mes}`)) continue;
    if (!Number.isFinite(fila.monto) || fila.monto === 0) continue;
    montos.set(fila.cxFinId, (montos.get(fila.cxFinId) ?? 0) + fila.monto);
  }
  const out: Record<string, number> = {};
  for (const [cxFinId, monto] of montos) {
    if (monto > 0) out[cxFinId] = monto;
  }
  return out;
}

/**
 * Factor que multiplica el PX actual.
 * Cada columna pesa según los pesos netos cobrados en la base.
 * El descuento es el actual de esa columna.
 * Sin cobros netos en la base, el factor es 0.
 */
export function factorMezclaIngresos(params: {
  periodos: readonly { mes: number; anio: number }[];
  formas: readonly FormaMesIngresoProyeccion[];
  descuentosActuales: readonly DescuentoActualFormaProyeccion[];
}): number {
  const montos = pesosNetosPorColumnaIngresos(params);
  let total = 0;
  for (const monto of Object.values(montos)) total += monto;
  if (!(total > 0)) return 0;

  const desc = new Map<string, number>(
    params.descuentosActuales.map((d) => [d.cxFinId, d.descuentoPct])
  );
  let mezcla = 0;
  for (const [cxFinId, monto] of Object.entries(montos)) {
    const descuento = desc.get(cxFinId) ?? 0;
    const factor = Math.max(0, 1 + descuento / 100);
    mezcla += (monto / total) * factor;
  }
  return Number.isFinite(mezcla) ? mezcla : 0;
}
