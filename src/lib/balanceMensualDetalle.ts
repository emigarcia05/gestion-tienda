import type { BalanceGastoMensualFila } from "@/services/finBalGastoMensualBalance.service";
import {
  partCostosVariablesFijos,
  repartoIgualEnteros,
  repartoProporcionalEnteros,
} from "@/lib/balanceMensual";
import {
  claveImpuestoBalance,
  esImpuestoIvaIibbBalance,
  LIBROS_BALANCE_MENSUAL,
} from "@/lib/balanceMensualLibros";
import { esSucursalCorporativo } from "@/lib/sucursalCorporativo";

export type BalanceMensualColumnaDetalle =
  | { ambito: "global" }
  | { ambito: "sucursal"; nombre: string };

/**
 * Misma lista ordenada que usa `resumenBalanceMensualDesdeFilas` para columnas por sucursal.
 */
function sucursalesOrdenadasComoResumen(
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

function montoTipo(f: BalanceGastoMensualFila, tipo: "variables" | "fijos"): number {
  const { costosVariables, costosFijos } = partCostosVariablesFijos(
    f.tipoGastoNombre,
    f.monto,
  );
  return tipo === "variables" ? costosVariables : costosFijos;
}

/** Orden de filas en modales de detalle (CV/CF, rubro, tipo, líneas): mayor monto primero. */
function ordenarDetalleBalancePorMontoDesc<T extends { monto: number }>(
  items: T[],
  desempate: (a: T, b: T) => number,
): void {
  items.sort((a, b) => {
    const d = b.monto - a.monto;
    if (d !== 0) return d;
    return desempate(a, b);
  });
}

/** Totales directos, pool y reparto por sucursal (misma lógica que el resumen del balance). */
export function contextoRepartoBalanceMensual(
  filas: BalanceGastoMensualFila[],
  sucursalesGeneranBalance: { id: string; nombre: string }[],
  ventasPorSucursalNombre: Record<string, number> = {},
): {
  sucursalesOrdenadas: string[];
  /** Pool de variables en la sucursal: parte igual (sin IVA/IIBB) + parte según ventas. */
  repartoPoolCv: number[];
  repartoPoolCf: number[];
  /** Parte de IVA + IIBB según las ventas de cada sucursal. */
  repartoPoolImp: number[];
  directCv: Record<string, number>;
  directCf: Record<string, number>;
  poolCvTotal: number;
  poolCfTotal: number;
  poolImpTotal: number;
} {
  const sucursalesOrdenadas = sucursalesOrdenadasComoResumen(
    filas,
    sucursalesGeneranBalance,
  );
  const n = sucursalesOrdenadas.length;
  let poolCvTotal = 0;
  let poolCfTotal = 0;
  let poolImpTotal = 0;
  const directCv: Record<string, number> = Object.fromEntries(
    sucursalesOrdenadas.map((nombre) => [nombre, 0]),
  );
  const directCf: Record<string, number> = Object.fromEntries(
    sucursalesOrdenadas.map((nombre) => [nombre, 0]),
  );

  for (const f of filas) {
    const { costosVariables, costosFijos } = partCostosVariablesFijos(
      f.tipoGastoNombre,
      f.monto,
    );
    if (f.sucursalCentroCosto && !f.sucursalGeneraBalance) {
      poolCvTotal += costosVariables;
      poolCfTotal += costosFijos;
      if (esImpuestoIvaIibbBalance(f.gastoNombre)) poolImpTotal += costosVariables;
    } else if (f.sucursalGeneraBalance) {
      const k = f.sucursalNombre;
      directCv[k] = (directCv[k] ?? 0) + costosVariables;
      directCf[k] = (directCf[k] ?? 0) + costosFijos;
    }
  }

  const poolCvSinImp = poolCvTotal - poolImpTotal;
  const repartoCvSinImp = n > 0 ? repartoIgualEnteros(poolCvSinImp, n) : [];
  const repartoPoolCf = n > 0 ? repartoIgualEnteros(poolCfTotal, n) : [];
  const pesosVentas = sucursalesOrdenadas.map((nombre) => ventasPorSucursalNombre[nombre] ?? 0);
  const repartoPoolImp = n > 0 ? repartoProporcionalEnteros(poolImpTotal, pesosVentas) : [];
  const repartoPoolCv = repartoCvSinImp.map((parte, i) => parte + (repartoPoolImp[i] ?? 0));

  return {
    sucursalesOrdenadas,
    repartoPoolCv,
    repartoPoolCf,
    repartoPoolImp,
    directCv,
    directCf,
    poolCvTotal,
    poolCfTotal,
    poolImpTotal,
  };
}

export interface BalanceMensualGastoDescripcion {
  clave: string;
  gastoNombre: string;
  rubroNombre: string;
  monto: number;
  gastoFinalId: string;
  tieneHistorialDisponible: boolean;
}

/**
 * Parte `total` según pesos con signo. Si todos son positivos, el mismo reparto de la grilla.
 * Un costo negativo (IVA o IIBB) se queda en su fila y las partes siguen sumando `total`.
 */
function repartoPartesDetalle(total: number, pesos: number[]): number[] {
  if (pesos.every((p) => p > 0)) return repartoProporcionalEnteros(total, pesos);
  const n = pesos.length;
  if (n === 0) return [];
  if (total === 0) return Array(n).fill(0);
  const suma = pesos.reduce((acc, p) => acc + p, 0);
  if (suma === 0) return repartoProporcionalEnteros(total, pesos);
  const out = pesos.map((p) => Math.round((total * p) / suma));
  const diff = total - out.reduce((acc, x) => acc + x, 0);
  if (diff !== 0) {
    let idx = 0;
    for (let i = 1; i < n; i++) {
      if (Math.abs(pesos[i] ?? 0) > Math.abs(pesos[idx] ?? 0)) idx = i;
    }
    out[idx] = (out[idx] ?? 0) + diff;
  }
  return out;
}

/**
 * Gastos de la columna (global o sucursal) para costos variables o fijos.
 * En sucursal, lo que no tiene sucursal entra con la misma parte que la columna:
 * IVA e IIBB según las ventas; el resto, en partes iguales.
 * El historial usa el `gastoFinalId` de la línea de mayor monto del grupo.
 * IVA e IIBB negativos se muestran: son costo, no se aplanan a cero.
 */
export function listarGastosDescripcionCostoMensual(
  filas: BalanceGastoMensualFila[],
  sucursalesGeneranBalance: { id: string; nombre: string }[],
  columna: BalanceMensualColumnaDetalle,
  tipo: "variables" | "fijos",
  ventasPorSucursalNombre: Record<string, number> = {},
): BalanceMensualGastoDescripcion[] {
  const ctx = contextoRepartoBalanceMensual(
    filas,
    sucursalesGeneranBalance,
    ventasPorSucursalNombre,
  );
  let parteImp = 0;
  let parteOtros = 0;
  if (columna.ambito === "sucursal") {
    const idx = ctx.sucursalesOrdenadas.indexOf(columna.nombre);
    if (idx < 0) return [];
    parteImp = tipo === "variables" ? ctx.repartoPoolImp[idx] ?? 0 : 0;
    parteOtros =
      tipo === "variables"
        ? (ctx.repartoPoolCv[idx] ?? 0) - parteImp
        : ctx.repartoPoolCf[idx] ?? 0;
  }

  const mapa = new Map<
    string,
    {
      gastoNombre: string;
      rubroNombre: string;
      monto: number;
      gastoFinalId: string;
      maxLinea: number;
    }
  >();

  function sumar(f: BalanceGastoMensualFila, monto: number) {
    if (monto === 0) return;
    const rubroNombre = f.rubroNombre.trim() || "Sin rubro";
    const clave = `${rubroNombre}\u0000${f.gastoNombre}`;
    const cur = mapa.get(clave) ?? {
      gastoNombre: f.gastoNombre,
      rubroNombre,
      monto: 0,
      gastoFinalId: "",
      maxLinea: -1,
    };
    cur.monto += monto;
    const id = f.gastoFinalId.trim();
    if (id && monto > cur.maxLinea) {
      cur.maxLinea = monto;
      cur.gastoFinalId = id;
    }
    mapa.set(clave, cur);
  }

  const poolImpFilas: { fila: BalanceGastoMensualFila; monto: number }[] = [];
  const poolOtrosFilas: { fila: BalanceGastoMensualFila; monto: number }[] = [];

  for (const f of filas) {
    const m = montoTipo(f, tipo);
    if (m === 0) continue;
    if (m < 0 && !esImpuestoIvaIibbBalance(f.gastoNombre)) continue;
    if (columna.ambito === "global") {
      sumar(f, m);
      continue;
    }
    if (f.sucursalGeneraBalance && f.sucursalNombre === columna.nombre) {
      sumar(f, m);
      continue;
    }
    if (!(f.sucursalCentroCosto && !f.sucursalGeneraBalance)) continue;
    if (tipo === "variables" && esImpuestoIvaIibbBalance(f.gastoNombre)) {
      poolImpFilas.push({ fila: f, monto: m });
    } else {
      poolOtrosFilas.push({ fila: f, monto: m });
    }
  }

  function sumarPartes(
    grupo: { fila: BalanceGastoMensualFila; monto: number }[],
    objetivo: number,
  ) {
    if (grupo.length === 0 || objetivo === 0) return;
    const partes = repartoPartesDetalle(
      objetivo,
      grupo.map((g) => g.monto),
    );
    grupo.forEach((g, i) => sumar(g.fila, partes[i] ?? 0));
  }

  if (columna.ambito === "sucursal") {
    sumarPartes(poolImpFilas, parteImp);
    sumarPartes(poolOtrosFilas, parteOtros);
  }

  const out: BalanceMensualGastoDescripcion[] = [];
  for (const [clave, g] of mapa) {
    if (g.monto === 0) continue;
    out.push({
      clave,
      gastoNombre: g.gastoNombre,
      rubroNombre: g.rubroNombre,
      monto: g.monto,
      gastoFinalId: g.gastoFinalId,
      tieneHistorialDisponible: g.gastoFinalId.length > 0,
    });
  }
  ordenarDetalleBalancePorMontoDesc(out, (a, b) =>
    a.gastoNombre.localeCompare(b.gastoNombre, "es"),
  );
  return out;
}

const FILAS_IMPUESTO_DETALLE = [LIBROS_BALANCE_MENSUAL.iva, LIBROS_BALANCE_MENSUAL.iibb] as const;

/**
 * En costos variables, IVA e IIBB quedan en el detalle aunque el costo del mes sea 0
 * (monto 0: la grilla no los suma). Si la fila ya está, no se duplica.
 */
export function conFilasIvaIibbEnDetalle(
  gastos: BalanceMensualGastoDescripcion[],
  tipo: "variables" | "fijos",
): BalanceMensualGastoDescripcion[] {
  if (tipo !== "variables") return gastos;
  const out = [...gastos];
  for (const def of FILAS_IMPUESTO_DETALLE) {
    const clave = claveImpuestoBalance(def.gasto);
    if (clave !== null && out.some((g) => claveImpuestoBalance(g.gastoNombre) === clave)) continue;
    out.push({
      clave: `impuesto-composicion:${def.gasto}`,
      gastoNombre: def.gasto,
      rubroNombre: def.rubro,
      monto: 0,
      gastoFinalId: "",
      tieneHistorialDisponible: false,
    });
  }
  return out;
}
