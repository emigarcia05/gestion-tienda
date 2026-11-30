import { esSucursalCorporativo } from "@/lib/sucursalCorporativo";
import type { BalanceGastoMensualFila } from "@/services/finBalGastoMensualBalance.service";

export interface BalanceMensualBloque {
  ventas: number;
  costosVariables: number;
  costosFijos: number;
  resultadoOperativo: number;
  /** Porcentaje sobre ventas; `null` si no hay ventas. */
  margenContribucionPct: number | null;
  resultadoEjercicio: number;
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
   * Cada bloque = imputaciones directas a esa sucursal + parte **igual** de lo que
   * no tiene sucursal (libros: compras y ajustes).
   */
  sucursales: BalanceMensualSucursalBloque[];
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

function construirBloque(ventas: number, cv: number, cf: number): BalanceMensualBloque {
  const resultadoOperativo = ventas - cv;
  const resultadoEjercicio = ventas - cv - cf;
  const margenContribucionPct =
    ventas > 0 ? Math.round((resultadoOperativo / ventas) * 10000) / 100 : null;
  return {
    ventas,
    costosVariables: cv,
    costosFijos: cf,
    resultadoOperativo,
    margenContribucionPct,
    resultadoEjercicio,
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
 * Resume las filas del mes para balance mensual: imputaciones de Gastos + filas de libros
 * (Cx Merc., Cx Fin, IVA, IIBB; ver `listarFilasBalanceMensual`).
 *
 * - **Global:** todas las imputaciones (cualquier sucursal).
 * - **Por sucursal:** las sucursales reales (sin CORPORATIVO). A cada una se le suman
 *   los montos imputados directamente a esa sucursal **más** una parte **igual** del total de
 *   costos variables/fijos sin sucursal (incluye lo que sigue cargado en CORPORATIVO).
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
  let poolCv = 0;
  let poolCf = 0;

  const operativas = sucursalesGeneranBalance.filter((s) => !esSucursalCorporativo(s));
  const byNombreFromDb = new Map(operativas.map((s) => [s.nombre, s.id] as const));
  const nombresSet = new Set<string>();
  for (const s of operativas) nombresSet.add(s.nombre);
  for (const f of filas) {
    if (f.sucursalGeneraBalance && !esSucursalCorporativo({ nombre: f.sucursalNombre })) {
      nombresSet.add(f.sucursalNombre);
    }
  }
  const sucursalesOrdenadas = [...nombresSet].sort((a, b) => a.localeCompare(b, "es"));

  const directCv: Record<string, number> = Object.fromEntries(
    sucursalesOrdenadas.map((n) => [n, 0])
  );
  const directCf: Record<string, number> = Object.fromEntries(
    sucursalesOrdenadas.map((n) => [n, 0])
  );

  for (const f of filas) {
    const { costosVariables: cv, costosFijos: cf } = partCostosVariablesFijos(
      f.tipoGastoNombre,
      f.monto
    );
    gCv += cv;
    gCf += cf;

    if (f.sucursalCentroCosto && !f.sucursalGeneraBalance) {
      poolCv += cv;
      poolCf += cf;
    } else if (f.sucursalGeneraBalance) {
      const k = f.sucursalNombre;
      directCv[k] = (directCv[k] ?? 0) + cv;
      directCf[k] = (directCf[k] ?? 0) + cf;
    }
  }

  const n = sucursalesOrdenadas.length;
  const addCv = n > 0 ? repartoIgualEnteros(poolCv, n) : [];
  const addCf = n > 0 ? repartoIgualEnteros(poolCf, n) : [];

  const sucursales: BalanceMensualSucursalBloque[] = sucursalesOrdenadas.map((nombre, i) => {
    const v = ventasPorSucursalNombre[nombre] ?? 0;
    const cv = (directCv[nombre] ?? 0) + (addCv[i] ?? 0);
    const cf = (directCf[nombre] ?? 0) + (addCf[i] ?? 0);
    return {
      nombre,
      sucursalId: byNombreFromDb.get(nombre) ?? "",
      bloque: construirBloque(v, cv, cf),
    };
  });

  const ventasGlobal = Object.values(ventasPorSucursalNombre).reduce((acc, n) => acc + n, 0);
  return {
    global: construirBloque(ventasGlobal, gCv, gCf),
    sucursales,
  };
}
