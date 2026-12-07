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

/** Clave sintética para la fila de reparto de lo que no tiene sucursal (pool). */
export const BALANCE_MENSUAL_RUBRO_REPARTO_CC = "__reparto_cc__" as const;

export type BalanceMensualColumnaDetalle =
  | { ambito: "global" }
  | { ambito: "sucursal"; nombre: string };

export interface BalanceMensualFilaDetalleGasto {
  imputacionId: string;
  gastoFinalId: string;
  gastoNombre: string;
  proveedorNombre: string;
  sucursalNombre: string;
  rubroNombre: string;
  tipoGastoNombre: string;
  monto: number;
}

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

export interface BalanceMensualRubroAgrupado {
  clave: string;
  etiqueta: string;
  monto: number;
  esRepartoPool: boolean;
}

/** Selección de rubro dentro de una sección por tipo (modal 1 → 2). */
export type ElegirRubroBalancePayload = {
  rubro: BalanceMensualRubroAgrupado;
  tipoGastoNombre: string | null;
  etiquetaTipo: string;
};

/** Rubros con montos coherentes con la celda del balance (global o sucursal × variable/fijo). */
export function agruparRubrosCostoMensual(
  filas: BalanceGastoMensualFila[],
  sucursalesGeneranBalance: { id: string; nombre: string }[],
  columna: BalanceMensualColumnaDetalle,
  tipo: "variables" | "fijos",
  ventasPorSucursalNombre: Record<string, number> = {},
): BalanceMensualRubroAgrupado[] {
  const ctx = contextoRepartoBalanceMensual(
    filas,
    sucursalesGeneranBalance,
    ventasPorSucursalNombre,
  );
  const mapa = new Map<string, number>();

  if (columna.ambito === "global") {
    for (const f of filas) {
      const m = montoTipo(f, tipo);
      if (m <= 0) continue;
      const r = f.rubroNombre.trim() || "Sin rubro";
      mapa.set(r, (mapa.get(r) ?? 0) + m);
    }
  } else {
    const nombre = columna.nombre;
    const idx = ctx.sucursalesOrdenadas.indexOf(nombre);
    if (idx < 0) return [];

    for (const f of filas) {
      const m = montoTipo(f, tipo);
      if (m <= 0) continue;
      if (f.sucursalGeneraBalance && f.sucursalNombre === nombre) {
        const r = f.rubroNombre.trim() || "Sin rubro";
        mapa.set(r, (mapa.get(r) ?? 0) + m);
      }
    }

    const poolPart =
      tipo === "variables"
        ? ctx.repartoPoolCv[idx] ?? 0
        : ctx.repartoPoolCf[idx] ?? 0;

    if (poolPart > 0) {
      mapa.set(BALANCE_MENSUAL_RUBRO_REPARTO_CC, poolPart);
    }
  }

  const filasOut: BalanceMensualRubroAgrupado[] = [];
  for (const [clave, monto] of mapa) {
    if (monto <= 0) continue;
    filasOut.push({
      clave,
      etiqueta:
        clave === BALANCE_MENSUAL_RUBRO_REPARTO_CC
          ? "Sin sucursal (reparto entre sucursales)"
          : clave,
      monto,
      esRepartoPool: clave === BALANCE_MENSUAL_RUBRO_REPARTO_CC,
    });
  }
  ordenarDetalleBalancePorMontoDesc(filasOut, (a, b) =>
    a.etiqueta.localeCompare(b.etiqueta, "es"),
  );
  return filasOut;
}

/** Sección por tipo de gasto con rubros (modal 1 del balance mensual). */
export interface BalanceMensualSeccionTipoRubros {
  /** `null` solo en el bloque de reparto de centros de costo (sucursal). */
  tipoGastoNombre: string | null;
  etiquetaTipo: string;
  rubros: BalanceMensualRubroAgrupado[];
}

export function agruparTiposYRubrosCostoMensual(
  filas: BalanceGastoMensualFila[],
  sucursalesGeneranBalance: { id: string; nombre: string }[],
  columna: BalanceMensualColumnaDetalle,
  tipoCosto: "variables" | "fijos",
  ventasPorSucursalNombre: Record<string, number> = {},
): BalanceMensualSeccionTipoRubros[] {
  const secciones: BalanceMensualSeccionTipoRubros[] = [];
  const tiposOrden: string[] = [];
  const mapaTipoRubro = new Map<string, Map<string, number>>();

  function acumular(tipo: string, rubro: string, m: number) {
    if (!mapaTipoRubro.has(tipo)) {
      mapaTipoRubro.set(tipo, new Map());
      tiposOrden.push(tipo);
    }
    const mr = mapaTipoRubro.get(tipo)!;
    mr.set(rubro, (mr.get(rubro) ?? 0) + m);
  }

  if (columna.ambito === "global") {
    for (const f of filas) {
      const m = montoTipo(f, tipoCosto);
      if (m <= 0) continue;
      const r = f.rubroNombre.trim() || "Sin rubro";
      acumular(f.tipoGastoNombre, r, m);
    }
  } else {
    const nombre = columna.nombre;
    const ctx = contextoRepartoBalanceMensual(
      filas,
      sucursalesGeneranBalance,
      ventasPorSucursalNombre,
    );
    const idx = ctx.sucursalesOrdenadas.indexOf(nombre);
    if (idx < 0) return [];

    for (const f of filas) {
      const m = montoTipo(f, tipoCosto);
      if (m <= 0) continue;
      if (f.sucursalGeneraBalance && f.sucursalNombre === nombre) {
        const r = f.rubroNombre.trim() || "Sin rubro";
        acumular(f.tipoGastoNombre, r, m);
      }
    }
  }

  function sumaMontosTipo(t: string): number {
    let s = 0;
    for (const m of mapaTipoRubro.get(t)!.values()) s += m;
    return s;
  }
  tiposOrden.sort((a, b) => {
    const d = sumaMontosTipo(b) - sumaMontosTipo(a);
    if (d !== 0) return d;
    return a.localeCompare(b, "es");
  });
  for (const tipo of tiposOrden) {
    const mr = mapaTipoRubro.get(tipo)!;
    const rubros: BalanceMensualRubroAgrupado[] = [];
    for (const [clave, monto] of mr) {
      if (monto <= 0) continue;
      rubros.push({
        clave,
        etiqueta: clave,
        monto,
        esRepartoPool: false,
      });
    }
    ordenarDetalleBalancePorMontoDesc(rubros, (a, b) =>
      a.etiqueta.localeCompare(b.etiqueta, "es"),
    );
    secciones.push({
      tipoGastoNombre: tipo,
      etiquetaTipo: tipo,
      rubros,
    });
  }

  if (columna.ambito === "sucursal") {
    const ctx = contextoRepartoBalanceMensual(
      filas,
      sucursalesGeneranBalance,
      ventasPorSucursalNombre,
    );
    const idx = ctx.sucursalesOrdenadas.indexOf(columna.nombre);
    if (idx >= 0) {
      const poolPart =
        tipoCosto === "variables"
          ? ctx.repartoPoolCv[idx] ?? 0
          : ctx.repartoPoolCf[idx] ?? 0;
      if (poolPart > 0) {
        secciones.push({
          tipoGastoNombre: null,
          etiquetaTipo: "Reparto entre sucursales",
          rubros: [
            {
              clave: BALANCE_MENSUAL_RUBRO_REPARTO_CC,
              etiqueta: "Sin sucursal (reparto entre sucursales)",
              monto: poolPart,
              esRepartoPool: true,
            },
          ],
        });
      }
    }
  }

  return secciones;
}

/**
 * Total del tipo de gasto en la celda del balance (para % sobre tipo).
 * En sucursal incluye la parte proporcional del pool de centros de costo.
 */
export function totalMontoTipoEnCelda(
  filas: BalanceGastoMensualFila[],
  sucursalesGeneranBalance: { id: string; nombre: string }[],
  columna: BalanceMensualColumnaDetalle,
  tipoCosto: "variables" | "fijos",
  tipoGastoNombre: string,
  ventasPorSucursalNombre: Record<string, number> = {},
): number {
  if (columna.ambito === "global") {
    let t = 0;
    for (const f of filas) {
      if (f.tipoGastoNombre !== tipoGastoNombre) continue;
      const m = montoTipo(f, tipoCosto);
      if (m > 0) t += m;
    }
    return t;
  }

  const ctx = contextoRepartoBalanceMensual(
    filas,
    sucursalesGeneranBalance,
    ventasPorSucursalNombre,
  );
  const nombre = columna.nombre;
  const idx = ctx.sucursalesOrdenadas.indexOf(nombre);
  if (idx < 0) return 0;

  const poolCvSinImp = ctx.poolCvTotal - ctx.poolImpTotal;
  const parteImp = ctx.repartoPoolImp[idx] ?? 0;
  const parteCvSinImp = (ctx.repartoPoolCv[idx] ?? 0) - parteImp;
  const parteCf = ctx.repartoPoolCf[idx] ?? 0;

  let direct = 0;
  let poolImpTipo = 0;
  let poolOtrosTipo = 0;
  for (const f of filas) {
    if (f.tipoGastoNombre !== tipoGastoNombre) continue;
    const m = montoTipo(f, tipoCosto);
    if (m <= 0) continue;
    if (f.sucursalGeneraBalance && f.sucursalNombre === nombre) {
      direct += m;
      continue;
    }
    if (!(f.sucursalCentroCosto && !f.sucursalGeneraBalance)) continue;
    if (tipoCosto === "variables" && esImpuestoIvaIibbBalance(f.gastoNombre)) {
      poolImpTipo += m;
    } else {
      poolOtrosTipo += m;
    }
  }

  const factorImp = ctx.poolImpTotal > 0 ? parteImp / ctx.poolImpTotal : 0;
  const poolOtrosTotal = tipoCosto === "variables" ? poolCvSinImp : ctx.poolCfTotal;
  const parteOtros = tipoCosto === "variables" ? parteCvSinImp : parteCf;
  const factorOtros = poolOtrosTotal > 0 ? parteOtros / poolOtrosTotal : 0;
  return direct + Math.round(poolImpTipo * factorImp + poolOtrosTipo * factorOtros);
}

export interface BalanceMensualGastoAgregado {
  gastoNombre: string;
  monto: number;
  /** Cantidad de imputaciones (líneas) agrupadas bajo este nombre de gasto. */
  cantidadLineas: number;
  /** Al menos una línea tiene gasto final vinculado (permite evolución / histórico). */
  tieneHistorialDisponible: boolean;
  /**
   * `gastoFinalId` representativo para evolución mensual (línea con mayor monto entre las del mismo nombre).
   * Vacío si no hay historial.
   */
  gastoFinalId: string;
}

/** Gastos agregados por nombre para un rubro (y tipo, salvo reparto CC). Orden: mayor monto primero. */
export function listarGastosAgregadosPorRubroTipo(
  filas: BalanceGastoMensualFila[],
  columna: BalanceMensualColumnaDetalle,
  tipoCosto: "variables" | "fijos",
  rubroClave: string,
  tipoGastoNombre: string | null,
): BalanceMensualGastoAgregado[] {
  const lineas = listarGastosDetalleRubro(filas, columna, tipoCosto, rubroClave, {
    tipoGastoNombre,
  });
  const mapa = new Map<
    string,
    {
      monto: number;
      cantidadLineas: number;
      tieneHistorialDisponible: boolean;
      gastoFinalId: string;
      maxMontoHistorial: number;
    }
  >();
  for (const L of lineas) {
    const cur = mapa.get(L.gastoNombre) ?? {
      monto: 0,
      cantidadLineas: 0,
      tieneHistorialDisponible: false,
      gastoFinalId: "",
      maxMontoHistorial: -1,
    };
    cur.monto += L.monto;
    cur.cantidadLineas += 1;
    const gid = L.gastoFinalId.trim();
    if (gid) {
      cur.tieneHistorialDisponible = true;
      if (L.monto > cur.maxMontoHistorial) {
        cur.maxMontoHistorial = L.monto;
        cur.gastoFinalId = L.gastoFinalId.trim();
      }
    }
    mapa.set(L.gastoNombre, cur);
  }
  const out: BalanceMensualGastoAgregado[] = [];
  for (const [gastoNombre, v] of mapa) {
    if (v.monto <= 0) continue;
    out.push({
      gastoNombre,
      monto: v.monto,
      cantidadLineas: v.cantidadLineas,
      tieneHistorialDisponible: v.tieneHistorialDisponible,
      gastoFinalId: v.tieneHistorialDisponible ? v.gastoFinalId : "",
    });
  }
  ordenarDetalleBalancePorMontoDesc(out, (a, b) =>
    a.gastoNombre.localeCompare(b.gastoNombre, "es"),
  );
  return out;
}

export type ListarGastosDetalleRubroFiltros = {
  tipoGastoNombre?: string | null;
  gastoNombre?: string | null;
};

/** Líneas de gasto para un rubro (o listado del pool CC para la clave sintética). */
export function listarGastosDetalleRubro(
  filas: BalanceGastoMensualFila[],
  columna: BalanceMensualColumnaDetalle,
  tipo: "variables" | "fijos",
  rubroClave: string,
  filtros?: ListarGastosDetalleRubroFiltros,
): BalanceMensualFilaDetalleGasto[] {
  const tipoGastoNombre = filtros?.tipoGastoNombre;
  const gastoNombre = filtros?.gastoNombre;

  const out: BalanceMensualFilaDetalleGasto[] = [];

  const pasaTipo = (f: BalanceGastoMensualFila) => {
    if (rubroClave === BALANCE_MENSUAL_RUBRO_REPARTO_CC) return true;
    if (tipoGastoNombre === undefined || tipoGastoNombre === null) return true;
    return f.tipoGastoNombre === tipoGastoNombre;
  };

  const pasaGasto = (f: BalanceGastoMensualFila) => {
    if (gastoNombre === undefined || gastoNombre === null) return true;
    return f.gastoNombre === gastoNombre;
  };

  if (rubroClave === BALANCE_MENSUAL_RUBRO_REPARTO_CC) {
    if (columna.ambito !== "sucursal") return [];
    for (const f of filas) {
      if (!(f.sucursalCentroCosto && !f.sucursalGeneraBalance)) continue;
      const m = montoTipo(f, tipo);
      if (m <= 0) continue;
      if (!pasaGasto(f)) continue;
      out.push({
        imputacionId: f.id,
        gastoFinalId: f.gastoFinalId,
        gastoNombre: f.gastoNombre,
        proveedorNombre: f.proveedorNombre,
        sucursalNombre: f.sucursalNombre,
        rubroNombre: f.rubroNombre,
        tipoGastoNombre: f.tipoGastoNombre,
        monto: m,
      });
    }
    ordenarDetalleBalancePorMontoDesc(out, (a, b) =>
      `${a.gastoNombre}|${a.sucursalNombre}`.localeCompare(
        `${b.gastoNombre}|${b.sucursalNombre}`,
        "es",
      ),
    );
    return out;
  }

  if (columna.ambito === "global") {
    for (const f of filas) {
      const r = f.rubroNombre.trim() || "Sin rubro";
      if (r !== rubroClave) continue;
      if (!pasaTipo(f)) continue;
      if (!pasaGasto(f)) continue;
      const m = montoTipo(f, tipo);
      if (m <= 0) continue;
      out.push({
        imputacionId: f.id,
        gastoFinalId: f.gastoFinalId,
        gastoNombre: f.gastoNombre,
        proveedorNombre: f.proveedorNombre,
        sucursalNombre: f.sucursalNombre,
        rubroNombre: f.rubroNombre,
        tipoGastoNombre: f.tipoGastoNombre,
        monto: m,
      });
    }
  } else {
    const nombre = columna.nombre;
    for (const f of filas) {
      if (!f.sucursalGeneraBalance || f.sucursalNombre !== nombre) continue;
      const r = f.rubroNombre.trim() || "Sin rubro";
      if (r !== rubroClave) continue;
      if (!pasaTipo(f)) continue;
      if (!pasaGasto(f)) continue;
      const m = montoTipo(f, tipo);
      if (m <= 0) continue;
      out.push({
        imputacionId: f.id,
        gastoFinalId: f.gastoFinalId,
        gastoNombre: f.gastoNombre,
        proveedorNombre: f.proveedorNombre,
        sucursalNombre: f.sucursalNombre,
        rubroNombre: f.rubroNombre,
        tipoGastoNombre: f.tipoGastoNombre,
        monto: m,
      });
    }
  }

  ordenarDetalleBalancePorMontoDesc(out, (a, b) =>
    `${a.gastoNombre}|${a.proveedorNombre}`.localeCompare(
      `${b.gastoNombre}|${b.proveedorNombre}`,
      "es",
    ),
  );
  return out;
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

/**
 * `gastoFinalId` de la línea con mayor monto (entre las que tienen id) dentro del rubro,
 * para abrir evolución mensual desde el modal por rubro.
 */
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

export function resolverGastoFinalIdHistorialRubro(
  filas: BalanceGastoMensualFila[],
  columna: BalanceMensualColumnaDetalle,
  tipoCosto: "variables" | "fijos",
  rubroClave: string,
): string | null {
  const lineas = listarGastosDetalleRubro(filas, columna, tipoCosto, rubroClave, {});
  let bestId: string | null = null;
  let bestMonto = -1;
  for (const L of lineas) {
    const id = L.gastoFinalId?.trim() ?? "";
    if (!id) continue;
    if (L.monto > bestMonto) {
      bestMonto = L.monto;
      bestId = id;
    }
  }
  return bestId;
}
