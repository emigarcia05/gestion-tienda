/** Cuota ausente en el cobro y en la fila de Margen Contribución. */
export const CUOTA_SIN_FORMA_PROYECCION = "sin_cuotas";

/** Pesos cobrados de una forma × cuota en un mes de la base. */
export type FormaMesIngresoProyeccion = {
  anio: number;
  mes: number;
  formaId: string;
  cuotaId: string;
  monto: number;
};

/**
 * Descuento actual de la forma × cuota en Margen Contribución.
 * Negativo baja el precio (−25 → se cobra el 75 %).
 */
export type DescuentoActualFormaProyeccion = {
  formaId: string;
  cuotaId: string;
  descuentoPct: number;
};

/** PX actual por `cod_tienda` y la mezcla histórica de formas de pago. */
export type BaseIngresosProyeccion = {
  pxPorCod: Record<string, number>;
  /**
   * M.C. POND. PROM. de la marcación del producto (PORC. UTILIDAD de 1 - GENERAL).
   * Puntos porcentuales: 22,6 = 22,6 %. Sin fila o sin promedio, el producto no entra.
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
 * Factor que multiplica el PX actual.
 * Cada forma pesa según los pesos cobrados en los meses de la base.
 * El descuento es el actual de esa forma (tabla de Margen Contribución).
 * Sin cobros en la base, el factor es 0.
 */
export function factorMezclaIngresos(params: {
  periodos: readonly { mes: number; anio: number }[];
  formas: readonly FormaMesIngresoProyeccion[];
  descuentosActuales: readonly DescuentoActualFormaProyeccion[];
}): number {
  const periodosSet = new Set(params.periodos.map((p) => `${p.anio}-${p.mes}`));
  const montos = new Map<string, number>();
  for (const fila of params.formas) {
    if (!periodosSet.has(`${fila.anio}-${fila.mes}`)) continue;
    if (!(fila.monto > 0)) continue;
    const key = `${fila.formaId}|${fila.cuotaId}`;
    montos.set(key, (montos.get(key) ?? 0) + fila.monto);
  }
  let total = 0;
  for (const monto of montos.values()) total += monto;
  if (!(total > 0)) return 0;

  const desc = new Map<string, number>(
    params.descuentosActuales.map((d) => [`${d.formaId}|${d.cuotaId}`, d.descuentoPct])
  );
  let mezcla = 0;
  for (const [key, monto] of montos) {
    const descuento = desc.get(key) ?? 0;
    const factor = Math.max(0, 1 + descuento / 100);
    mezcla += (monto / total) * factor;
  }
  return Number.isFinite(mezcla) ? mezcla : 0;
}
