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
  formas: FormaMesIngresoProyeccion[];
  descuentosActuales: DescuentoActualFormaProyeccion[];
};

export const BASE_INGRESOS_PROYECCION_VACIA: BaseIngresosProyeccion = {
  pxPorCod: {},
  formas: [],
  descuentosActuales: [],
};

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
