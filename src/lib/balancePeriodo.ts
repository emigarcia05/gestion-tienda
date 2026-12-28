export const ANIO_BALANCE_MIN = 2026;
export const ANIO_BALANCE_MAX = 2046;

/** Años de Balance y Gastos, de `ANIO_BALANCE_MIN` a `ANIO_BALANCE_MAX`. */
export const ANIOS_BALANCE: number[] = Array.from(
  { length: ANIO_BALANCE_MAX - ANIO_BALANCE_MIN + 1 },
  (_, i) => ANIO_BALANCE_MIN + i
);

export function clampAnioBalance(a: number): number {
  return Math.min(ANIO_BALANCE_MAX, Math.max(ANIO_BALANCE_MIN, a));
}

/** Primer valor de un query param (Next puede devolver `string[]`). */
export function primerSearchParam(
  v: string | string[] | undefined
): string | undefined {
  if (v === undefined) return undefined;
  const s = Array.isArray(v) ? v[0] : v;
  if (s === undefined || s === "") return undefined;
  return s;
}
