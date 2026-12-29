import { esImpuestoIvaIibbBalance } from "@/lib/balanceMensualLibros";
import { fmtPrecio } from "@/lib/format";
import { esSucursalCorporativo } from "@/lib/sucursalCorporativo";
import type { BalanceGastoMensualFila } from "@/services/finBalGastoMensualBalance.service";

/** Monto de la grilla y de los drill-down: 0 se lee «—»; el negativo lleva el signo adelante. */
export function fmtMontoBalanceMensual(n: number) {
  if (n === 0) return "—";
  const texto = `$${fmtPrecio(Math.abs(n))}`;
  return n < 0 ? `-${texto}` : texto;
}

export interface BalanceMensualBloque {
  ventas: number;
  costosVariables: number;
  costosFijos: number;
  /** IVA + IIBB de la columna (ya incluidos en `costosVariables`). */
  impuestosIvaIibb: number;
  /** Igual que `resultadoOperativoConIibbIva`. Lo usan margen y punto de equilibrio. */
  resultadoOperativo: number;
  resultadoOperativoSinIibbIva: number;
  resultadoOperativoConIibbIva: number;
  /** Porcentaje sobre ventas del resultado operativo con IIBB e IVA; `null` si no hay ventas. */
  margenContribucionPct: number | null;
  /** Igual que `resultadoEjercicioConIibbIva`. */
  resultadoEjercicio: number;
  resultadoEjercicioSinIibbIva: number;
  resultadoEjercicioConIibbIva: number;
}

export interface BalanceMensualSucursalBloque {
  /** `sucursalNombre` en MAYÚSCULAS (como en imputaciones). */
  nombre: string;
  /** `sucursales.id` (vacío si solo aparece por imputaciones huérfanas). */
  sucursalId: string;
  bloque: BalanceMensualBloque;
}

export interface BalanceMensualResumen {
  global: BalanceMensualBloque;
  /**
   * Una entrada por sucursal, orden alfabético por nombre.
   * Cada bloque = imputaciones directas a esa sucursal + parte de lo que no tiene sucursal
   * (IVA e IIBB según las ventas del mes; el resto, en partes iguales).
   */
  sucursales: BalanceMensualSucursalBloque[];
}

/**
 * Misma lista ordenada que usa `resumenBalanceMensualDesdeFilas` para columnas por sucursal.
 */
export function sucursalesOrdenadasComoResumen(
  filas: BalanceGastoMensualFila[],
  sucursalesGeneranBalance: { id: string; nombre: string }[],
): string[] {
  const nombresSet = new Set<string>();
  for (const s of sucursalesGeneranBalance) {
    if (!esSucursalCorporativo(s)) nombresSet.add(s.nombre);
  }
  for (const f of filas) {
    if (f.sucursalGeneraBalance && !esSucursalCorporativo({ nombre: f.sucursalNombre })) {
      nombresSet.add(f.sucursalNombre);
    }
  }
  return [...nombresSet].sort((a, b) => a.localeCompare(b, "es"));
}

export function partCostosVariablesFijos(tipoGastoNombre: string, monto: number): {
  costosVariables: number;
  costosFijos: number;
} {
  const u = tipoGastoNombre.toUpperCase();
  if (u.includes("VARIABLE")) return { costosVariables: monto, costosFijos: 0 };
  if (u.includes("FIJO")) return { costosVariables: 0, costosFijos: monto };
  return { costosVariables: 0, costosFijos: monto };
}

/** Texto para UI: porcentaje de margen de contribución sobre ventas. */
export function fmtMargenContribucionPct(p: number | null): string {
  if (p === null) return "—";
  return `${p.toLocaleString("es-AR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} %`;
}

/**
 * Ventas mínimas en pesos para cubrir costos fijos, con el mix actual
 * (ratio de contribución = resultado operativo / ventas).
 * `null` si no es calculable (sin ventas, sin margen positivo o sin costos fijos).
 */
export function puntoEquilibrioVentasPesos(b: BalanceMensualBloque): number | null {
  const { ventas, resultadoOperativo, costosFijos } = b;
  if (ventas <= 0 || resultadoOperativo <= 0 || costosFijos <= 0) return null;
  const ratio = resultadoOperativo / ventas;
  if (ratio <= 0) return null;
  return Math.round(costosFijos / ratio);
}

function construirBloque(
  ventas: number,
  cv: number,
  cf: number,
  impuestos: number,
): BalanceMensualBloque {
  const resultadoOperativoConIibbIva = ventas - cv;
  const resultadoOperativoSinIibbIva = ventas - (cv - impuestos);
  const resultadoEjercicioConIibbIva = resultadoOperativoConIibbIva - cf;
  const resultadoEjercicioSinIibbIva = resultadoOperativoSinIibbIva - cf;
  const margenContribucionPct =
    ventas > 0 ? Math.round((resultadoOperativoConIibbIva / ventas) * 10000) / 100 : null;
  return {
    ventas,
    costosVariables: cv,
    costosFijos: cf,
    impuestosIvaIibb: impuestos,
    resultadoOperativo: resultadoOperativoConIibbIva,
    resultadoOperativoSinIibbIva,
    resultadoOperativoConIibbIva,
    margenContribucionPct,
    resultadoEjercicio: resultadoEjercicioConIibbIva,
    resultadoEjercicioSinIibbIva,
    resultadoEjercicioConIibbIva,
  };
}

/**
 * Reparte `total` en `cantidad` partes enteras lo más iguales posible (el resto se suma
 * a las primeras entradas del arreglo).
 */
export function repartoIgualEnteros(total: number, cantidad: number): number[] {
  if (cantidad <= 0) return [];
  if (total === 0) return Array(cantidad).fill(0);
  const base = Math.floor(total / cantidad);
  const rem = total - base * cantidad;
  const out: number[] = [];
  for (let i = 0; i < cantidad; i++) {
    out.push(base + (i < rem ? 1 : 0));
  }
  return out;
}

/**
 * Reparte `total` en enteros según el peso de cada entrada (las partes suman `total`).
 * Un peso ≤ 0 no recibe nada. Si la suma de pesos es ≤ 0, reparte en partes iguales.
 * El resto de la división se suma a las mayores partes fraccionarias.
 */
export function repartoProporcionalEnteros(total: number, pesos: number[]): number[] {
  const n = pesos.length;
  if (n === 0) return [];
  if (total === 0) return Array(n).fill(0);
  const signo = total < 0 ? -1 : 1;
  const absTotal = Math.abs(Math.trunc(total));
  const w = pesos.map((p) => (p > 0 ? p : 0));
  const suma = w.reduce((acc, p) => acc + p, 0);
  if (suma <= 0) return repartoIgualEnteros(total, n);
  const exactos = w.map((p) => (absTotal * p) / suma);
  const base = exactos.map((x) => Math.floor(x));
  const resto = absTotal - base.reduce((acc, x) => acc + x, 0);
  const orden = exactos
    .map((x, i) => ({ i, frac: x - Math.floor(x) }))
    .sort((a, b) => b.frac - a.frac || a.i - b.i);
  const out = base.slice();
  for (let k = 0; k < resto && k < orden.length; k++) {
    const idx = orden[k]?.i ?? 0;
    out[idx] = (out[idx] ?? 0) + 1;
  }
  return signo < 0 ? out.map((x) => -x) : out;
}

/**
 * Resume las filas del mes para balance mensual: imputaciones de Gastos + filas de libros
 * (Cx Merc., Cx Fin, IVA, IIBB; ver `listarFilasBalanceMensual`).
 *
 * - **Global:** todas las imputaciones (cualquier sucursal).
 * - **Por sucursal:** las sucursales reales (sin CORPORATIVO). A cada una se le suman
 *   los montos imputados directamente a esa sucursal **más** una parte **igual** del total de
 *   costos variables/fijos sin sucursal (incluye lo que sigue cargado en CORPORATIVO).
 *   IVA e IIBB llegan siempre sin sucursal: el total del libro se reparte según las ventas
 *   del mes de cada sucursal (`repartoProporcionalEnteros`). Si ninguna tiene ventas, en partes iguales.
 *
 * Clasificación costos: tipo contiene `VARIABLE` → variable; `FIJO` → fijo; si no, **fijo**.
 *
 * **Ventas:** suma de comprobantes de venta por sucursal / mes (`ventasPorSucursalNombreMes`, NC restan).
 * El bloque **Global** usa la suma de esas ventas.
 */
export function resumenBalanceMensualDesdeFilas(
  filas: BalanceGastoMensualFila[],
  ventasPorSucursalNombre: Record<string, number>,
  sucursalesGeneranBalance: { id: string; nombre: string }[]
): BalanceMensualResumen {
  let gCv = 0;
  let gCf = 0;
  let gImp = 0;
  let poolCv = 0;
  let poolCf = 0;
  let poolImp = 0;

  const operativas = sucursalesGeneranBalance.filter((s) => !esSucursalCorporativo(s));
  const byNombreFromDb = new Map(operativas.map((s) => [s.nombre, s.id] as const));
  const sucursalesOrdenadas = sucursalesOrdenadasComoResumen(
    filas,
    sucursalesGeneranBalance,
  );

  const directCv: Record<string, number> = Object.fromEntries(
    sucursalesOrdenadas.map((n) => [n, 0])
  );
  const directCf: Record<string, number> = Object.fromEntries(
    sucursalesOrdenadas.map((n) => [n, 0])
  );
  const directImp: Record<string, number> = Object.fromEntries(
    sucursalesOrdenadas.map((n) => [n, 0])
  );

  for (const f of filas) {
    const { costosVariables: cv, costosFijos: cf } = partCostosVariablesFijos(
      f.tipoGastoNombre,
      f.monto
    );
    const impuestos = esImpuestoIvaIibbBalance(f.gastoNombre) ? cv : 0;
    gCv += cv;
    gCf += cf;
    gImp += impuestos;

    if (f.sucursalCentroCosto && !f.sucursalGeneraBalance) {
      poolCv += cv;
      poolCf += cf;
      poolImp += impuestos;
    } else if (f.sucursalGeneraBalance) {
      const k = f.sucursalNombre;
      directCv[k] = (directCv[k] ?? 0) + cv;
      directCf[k] = (directCf[k] ?? 0) + cf;
      directImp[k] = (directImp[k] ?? 0) + impuestos;
    }
  }

  const n = sucursalesOrdenadas.length;
  const poolCvSinImp = poolCv - poolImp;
  const addCvSinImp = n > 0 ? repartoIgualEnteros(poolCvSinImp, n) : [];
  const addCf = n > 0 ? repartoIgualEnteros(poolCf, n) : [];
  const pesosVentas = sucursalesOrdenadas.map((nombre) => ventasPorSucursalNombre[nombre] ?? 0);
  const addImp = n > 0 ? repartoProporcionalEnteros(poolImp, pesosVentas) : [];

  const sucursales: BalanceMensualSucursalBloque[] = sucursalesOrdenadas.map((nombre, i) => {
    const v = ventasPorSucursalNombre[nombre] ?? 0;
    const cv = (directCv[nombre] ?? 0) + (addCvSinImp[i] ?? 0) + (addImp[i] ?? 0);
    const cf = (directCf[nombre] ?? 0) + (addCf[i] ?? 0);
    const impuestos = (directImp[nombre] ?? 0) + (addImp[i] ?? 0);
    return {
      nombre,
      sucursalId: byNombreFromDb.get(nombre) ?? "",
      bloque: construirBloque(v, cv, cf, impuestos),
    };
  });

  const ventasGlobal = Object.values(ventasPorSucursalNombre).reduce((acc, n) => acc + n, 0);
  return {
    global: construirBloque(ventasGlobal, gCv, gCf, gImp),
    sucursales,
  };
}
