import {
  aplicarFiltrosDimension,
  cantidadPeriodosFiltro,
  cumpleFiltroPeriodo,
  etiquetaEjeYProducto,
  type BarraUnidadesTiempo,
  type EjeTiempoUnidades,
  type EstVtasFiltroPeriodo,
} from "@/lib/estVtasAgregar";
import type {
  EstVtasBarraDimension,
  EstVtasBarraProducto,
  EstVtasDimensionGrafico,
  EstVtasFiltroDimension,
  EstVtasGrupoDimension,
  EstVtasProductoItem,
  EstVtasVentaItem,
} from "@/lib/estVtasTypes";
import { parseClavePeriodoEstPorProd } from "@/lib/estPorProdPeriodo";

const FILTRO_TODOS = "none";

type AcumMc = { ingresos: number; mc: number };

const ETIQUETAS_DIA_SEM = ["LUN", "MAR", "MIE", "JUE", "VIE", "SAB", "DOM"] as const;
const ETIQUETAS_MES = [
  "",
  "ENE",
  "FEB",
  "MAR",
  "ABR",
  "MAY",
  "JUN",
  "JUL",
  "AGO",
  "SEP",
  "OCT",
  "NOV",
  "DIC",
] as const;

/**
 * M.C. en porcentaje: suma del M.C. / suma de INGRESOS × 100.
 * El denominador son los ingresos con IVA. Ingresos 0 → no hay porcentaje.
 */
export function pctMcSobreIngresos(mc: number, ingresos: number): number | null {
  if (!Number.isFinite(mc) || !Number.isFinite(ingresos) || ingresos === 0) {
    return null;
  }
  return (mc / ingresos) * 100;
}

function aporteIngresos(venta: EstVtasVentaItem, prod: EstVtasProductoItem): number {
  if (venta.vtasEnPesos != null) return venta.vtasEnPesos;
  return venta.vtasEnUn * (prod.factorIngresos ?? 0);
}

function aporteMc(venta: EstVtasVentaItem, prod: EstVtasProductoItem): number {
  if (venta.vtasEnMc != null) return venta.vtasEnMc;
  return venta.vtasEnUn * (prod.factorMc ?? 0);
}

function sumar(actual: AcumMc | undefined, ingresos: number, mc: number): AcumMc {
  return {
    ingresos: (actual?.ingresos ?? 0) + ingresos,
    mc: (actual?.mc ?? 0) + mc,
  };
}

function periodoDe(params: {
  anios?: readonly number[];
  meses?: readonly number[];
  fechaClave?: string;
}): EstVtasFiltroPeriodo | null {
  if (params.anios != null || params.meses != null) {
    return { anios: params.anios ?? [], meses: params.meses ?? [] };
  }
  if (params.fechaClave) {
    const p = parseClavePeriodoEstPorProd(params.fechaClave);
    if (!p) return null;
    return { anios: [p.anio], meses: [p.mes] };
  }
  return null;
}

function nombreSucursal(
  sucursalId: string,
  nombrePorId: Map<string, string>
): string {
  return nombrePorId.get(sucursalId) ?? sucursalId;
}

function mapaNombreSucursal(
  sucursales: readonly { id: string; nombre: string }[] | undefined
): Map<string, string> {
  return new Map(
    (sucursales ?? []).map((s) => [s.id, s.nombre.trim() || s.id] as const)
  );
}

function claveDimension(
  dimension: EstVtasDimensionGrafico,
  prod: EstVtasProductoItem,
  sucursalId: string,
  nombrePorId: Map<string, string>
): { id: string; etiqueta: string } {
  if (dimension === "sucursal") {
    return { id: sucursalId, etiqueta: nombreSucursal(sucursalId, nombrePorId) };
  }
  const etiqueta = etiquetaEjeYProducto(prod, dimension);
  return { id: etiqueta, etiqueta };
}

function barraDesdeAcum(
  id: string | undefined,
  etiqueta: string,
  acum: AcumMc
): EstVtasBarraDimension | null {
  const pct = pctMcSobreIngresos(acum.mc, acum.ingresos);
  if (pct == null) return null;
  return id != null ? { id, etiqueta, unidades: pct } : { etiqueta, unidades: pct };
}

/** Barras de M.C. % por dimensión. El % del grupo usa las sumas del grupo. */
export function agregarMcPctPorEjeY(params: {
  productosFiltrados: EstVtasProductoItem[];
  ventas: EstVtasVentaItem[];
  sucursalId: string;
  ejeY: EstVtasDimensionGrafico;
  anios?: readonly number[];
  meses?: readonly number[];
  filtros?: readonly EstVtasFiltroDimension[] | null;
  sucursales?: readonly { id: string; nombre: string }[];
}): EstVtasBarraDimension[] {
  const periodo = periodoDe(params);
  if (!periodo) return [];
  const productos = aplicarFiltrosDimension(params.productosFiltrados, params.filtros);
  const porCod = new Map(productos.map((p) => [p.codTienda, p] as const));
  if (porCod.size === 0) return [];
  const nombrePorId = mapaNombreSucursal(params.sucursales);
  const totales = new Map<string, { etiqueta: string; acum: AcumMc }>();

  for (const venta of params.ventas) {
    if (!cumpleFiltroPeriodo(venta, periodo)) continue;
    if (params.sucursalId !== FILTRO_TODOS && venta.sucursalId !== params.sucursalId) {
      continue;
    }
    const prod = porCod.get(venta.codTienda);
    if (!prod) continue;
    const ingresos = aporteIngresos(venta, prod);
    const mc = aporteMc(venta, prod);
    if (ingresos === 0 && mc === 0) continue;
    const parte = claveDimension(params.ejeY, prod, venta.sucursalId, nombrePorId);
    const prev = totales.get(parte.id);
    totales.set(parte.id, {
      etiqueta: parte.etiqueta,
      acum: sumar(prev?.acum, ingresos, mc),
    });
  }

  return [...totales.entries()]
    .map(([id, fila]) =>
      barraDesdeAcum(params.ejeY === "sucursal" ? id : undefined, fila.etiqueta, fila.acum)
    )
    .filter((barra): barra is EstVtasBarraDimension => barra != null)
    .sort(
      (a, b) =>
        b.unidades - a.unidades || a.etiqueta.localeCompare(b.etiqueta, "es")
    );
}

/** Desglose de M.C. %: el padre y cada hijo tienen su propio porcentaje. */
export function agregarMcPctPorDobleDimension(params: {
  productosFiltrados: EstVtasProductoItem[];
  ventas: EstVtasVentaItem[];
  dimension: EstVtasDimensionGrafico;
  desglose: EstVtasDimensionGrafico;
  sucursales: readonly { id: string; nombre: string }[];
  anios?: readonly number[];
  meses?: readonly number[];
  filtros?: readonly EstVtasFiltroDimension[] | null;
  sucursalId?: string;
}): EstVtasGrupoDimension[] {
  const periodo = periodoDe(params);
  if (!periodo) return [];
  if (params.dimension === params.desglose) return [];
  const productos = aplicarFiltrosDimension(params.productosFiltrados, params.filtros);
  const porCod = new Map(productos.map((p) => [p.codTienda, p] as const));
  if (porCod.size === 0) return [];
  const nombrePorId = mapaNombreSucursal(params.sucursales);
  const sucursalAcotada = params.sucursalId ?? FILTRO_TODOS;
  const porCategoria = new Map<
    string,
    {
      etiqueta: string;
      acum: AcumMc;
      hijos: Map<string, { etiqueta: string; acum: AcumMc }>;
    }
  >();

  for (const venta of params.ventas) {
    if (!cumpleFiltroPeriodo(venta, periodo)) continue;
    if (sucursalAcotada !== FILTRO_TODOS && venta.sucursalId !== sucursalAcotada) {
      continue;
    }
    const prod = porCod.get(venta.codTienda);
    if (!prod) continue;
    const ingresos = aporteIngresos(venta, prod);
    const mc = aporteMc(venta, prod);
    if (ingresos === 0 && mc === 0) continue;
    const cat = claveDimension(params.dimension, prod, venta.sucursalId, nombrePorId);
    const hijo = claveDimension(params.desglose, prod, venta.sucursalId, nombrePorId);
    let entry = porCategoria.get(cat.id);
    if (!entry) {
      entry = { etiqueta: cat.etiqueta, acum: { ingresos: 0, mc: 0 }, hijos: new Map() };
      porCategoria.set(cat.id, entry);
    }
    entry.acum = sumar(entry.acum, ingresos, mc);
    const prev = entry.hijos.get(hijo.id);
    entry.hijos.set(hijo.id, {
      etiqueta: hijo.etiqueta,
      acum: sumar(prev?.acum, ingresos, mc),
    });
  }

  const grupos: EstVtasGrupoDimension[] = [];
  for (const [id, entry] of porCategoria) {
    const pctPadre = pctMcSobreIngresos(entry.acum.mc, entry.acum.ingresos);
    if (pctPadre == null) continue;
    const hijos = [...entry.hijos.entries()]
      .map(([hijoId, hijo]) => {
        const pct = pctMcSobreIngresos(hijo.acum.mc, hijo.acum.ingresos);
        if (pct == null) return null;
        return { id: hijoId, etiqueta: hijo.etiqueta, unidades: pct };
      })
      .filter((hijo): hijo is { id: string; etiqueta: string; unidades: number } => hijo != null)
      .sort(
        (a, b) =>
          b.unidades - a.unidades || a.etiqueta.localeCompare(b.etiqueta, "es")
      );
    if (hijos.length === 0) continue;
    grupos.push({ id, etiqueta: entry.etiqueta, unidades: pctPadre, hijos });
  }

  return grupos.sort(
    (a, b) =>
      b.unidades - a.unidades || a.etiqueta.localeCompare(b.etiqueta, "es")
  );
}

/**
 * Top 10 por M.C. en pesos. TO. muestra el % de ese producto.
 * El orden sigue el M.C. en pesos, para no subir un ítem chico de margen alto.
 */
export function agregarTopProductosMcPct(params: {
  productosFiltrados: EstVtasProductoItem[];
  ventas: EstVtasVentaItem[];
  sucursalId: string;
  anios?: readonly number[];
  meses?: readonly number[];
  filtros?: EstVtasFiltroDimension[] | null;
  topN?: number;
}): { filas: EstVtasBarraProducto[]; totalUnidades: number } {
  const periodo = periodoDe(params);
  if (!periodo) return { filas: [], totalUnidades: 0 };
  const nPeriodos = cantidadPeriodosFiltro(periodo);
  const productos = aplicarFiltrosDimension(params.productosFiltrados, params.filtros);
  const porCod = new Map(productos.map((p) => [p.codTienda, p] as const));
  if (porCod.size === 0) return { filas: [], totalUnidades: 0 };

  const totales = new Map<string, AcumMc>();
  for (const venta of params.ventas) {
    if (params.sucursalId !== FILTRO_TODOS && venta.sucursalId !== params.sucursalId) {
      continue;
    }
    if (!cumpleFiltroPeriodo(venta, periodo)) continue;
    const prod = porCod.get(venta.codTienda);
    if (!prod) continue;
    const ingresos = aporteIngresos(venta, prod);
    const mc = aporteMc(venta, prod);
    if (ingresos === 0 && mc === 0) continue;
    totales.set(venta.codTienda, sumar(totales.get(venta.codTienda), ingresos, mc));
  }

  const topN = params.topN ?? 10;
  const filas = [...totales.entries()]
    .map(([codTienda, acum]) => {
      const pct = pctMcSobreIngresos(acum.mc, acum.ingresos);
      if (pct == null || acum.mc <= 0) return null;
      const prod = porCod.get(codTienda);
      const desc = prod?.descripcionTienda.trim() ?? "";
      return {
        codTienda,
        etiqueta: desc !== "" ? desc : codTienda,
        totalPeriodo: pct,
        promedioMensual: nPeriodos > 0 ? pct : 0,
        mcPesos: acum.mc,
      };
    })
    .filter((fila): fila is NonNullable<typeof fila> => fila != null)
    .sort(
      (a, b) =>
        b.mcPesos - a.mcPesos ||
        a.etiqueta.localeCompare(b.etiqueta, "es") ||
        a.codTienda.localeCompare(b.codTienda, "es")
    )
    .slice(0, topN)
    .map(({ mcPesos: _mcPesos, ...fila }) => fila);

  return { filas, totalUnidades: 0 };
}

type BarraMcPesos = {
  clave: number;
  etiqueta: string;
  marcado: boolean;
  acum: AcumMc;
  hijos?: { id: string; etiqueta: string; acum: AcumMc }[];
};

function parteDesglose(
  desglose: EstVtasDimensionGrafico,
  prod: EstVtasProductoItem,
  sucursalId: string,
  nombrePorId: Map<string, string>
): { id: string; etiqueta: string } {
  return claveDimension(desglose, prod, sucursalId, nombrePorId);
}

function acumularTiempo(
  mapa: Map<number, BarraMcPesos>,
  clave: number,
  ingresos: number,
  mc: number,
  desglose: EstVtasDimensionGrafico | null | undefined,
  prod: EstVtasProductoItem,
  sucursalId: string,
  nombrePorId: Map<string, string>
) {
  const barra = mapa.get(clave);
  if (!barra) return;
  barra.acum = sumar(barra.acum, ingresos, mc);
  if (!desglose) return;
  const parte = parteDesglose(desglose, prod, sucursalId, nombrePorId);
  const hijos = barra.hijos ?? [];
  const prev = hijos.find((hijo) => hijo.id === parte.id);
  if (prev) {
    prev.acum = sumar(prev.acum, ingresos, mc);
  } else {
    hijos.push({ id: parte.id, etiqueta: parte.etiqueta, acum: { ingresos, mc } });
  }
  barra.hijos = hijos;
}

function barraTiempoVacia(
  clave: number,
  etiqueta: string,
  marcado: boolean,
  conDesglose: boolean
): BarraMcPesos {
  return {
    clave,
    etiqueta,
    marcado,
    acum: { ingresos: 0, mc: 0 },
    hijos: conDesglose ? [] : undefined,
  };
}

/** Serie de tiempo en pesos de ingresos y M.C., todavía sin pasar a %. */
export function agregarMcPesosPorEjeTiempo(params: {
  productosFiltrados: EstVtasProductoItem[];
  ventas: EstVtasVentaItem[];
  sucursalId: string;
  anios?: readonly number[] | null;
  meses?: readonly number[] | null;
  filtros?: EstVtasFiltroDimension[] | null;
  codTienda?: string | null;
  eje: EjeTiempoUnidades;
  mesMarca: number | null;
  desglose?: EstVtasDimensionGrafico | null;
  sucursales?: readonly { id: string; nombre: string }[];
}): BarraMcPesos[] {
  const aniosFiltro =
    params.anios != null && params.anios.length > 0 ? params.anios : null;
  const mesesFiltro = [
    ...new Set((params.meses ?? []).filter((mes) => mes >= 1 && mes <= 12)),
  ].sort((a, b) => a - b);
  let productos = aplicarFiltrosDimension(params.productosFiltrados, params.filtros);
  if (params.codTienda) {
    productos = productos.filter((p) => p.codTienda === params.codTienda);
  }
  const porCod = new Map(productos.map((p) => [p.codTienda, p] as const));
  const nombrePorId = mapaNombreSucursal(params.sucursales);
  const claves =
    params.eje === "diaSem"
      ? [1, 2, 3, 4, 5, 6, 7]
      : params.eje === "diaMes"
        ? Array.from({ length: 31 }, (_, i) => i + 1)
        : mesesFiltro.length > 0
          ? mesesFiltro
          : Array.from({ length: 12 }, (_, i) => i + 1);
  const mapa = new Map<number, BarraMcPesos>();
  const conDesglose = params.desglose != null;
  if (params.eje === "diaSem") {
    ETIQUETAS_DIA_SEM.forEach((etiqueta, i) => {
      mapa.set(i + 1, barraTiempoVacia(i + 1, etiqueta, false, conDesglose));
    });
  } else if (params.eje === "diaMes") {
    for (const dia of claves) {
      mapa.set(dia, barraTiempoVacia(dia, String(dia), false, conDesglose));
    }
  } else {
    for (const mes of claves) {
      mapa.set(
        mes,
        barraTiempoVacia(mes, ETIQUETAS_MES[mes] ?? String(mes), params.mesMarca === mes, conDesglose)
      );
    }
  }

  if (porCod.size > 0) {
    for (const venta of params.ventas) {
      if (aniosFiltro != null && !aniosFiltro.includes(venta.anio)) continue;
      if (mesesFiltro.length > 0 && !mesesFiltro.includes(venta.mes)) continue;
      if (params.sucursalId !== FILTRO_TODOS && venta.sucursalId !== params.sucursalId) {
        continue;
      }
      const prod = porCod.get(venta.codTienda);
      if (!prod) continue;
      const clave =
        params.eje === "diaSem"
          ? venta.diaSemana
          : params.eje === "diaMes"
            ? venta.dia
            : venta.mes;
      acumularTiempo(
        mapa,
        clave,
        aporteIngresos(venta, prod),
        aporteMc(venta, prod),
        params.desglose,
        prod,
        venta.sucursalId,
        nombrePorId
      );
    }
  }

  return claves.map((clave) => mapa.get(clave)!);
}

export function agregarMcPesosPorMesAnio(params: {
  productosFiltrados: EstVtasProductoItem[];
  ventas: EstVtasVentaItem[];
  sucursalId: string;
  periodos: readonly { mes: number; anio: number }[];
  filtros?: EstVtasFiltroDimension[] | null;
  codTienda?: string | null;
  desglose?: EstVtasDimensionGrafico | null;
  sucursales?: readonly { id: string; nombre: string }[];
  conAnioEnEtiqueta: boolean;
}): BarraMcPesos[] {
  let productos = aplicarFiltrosDimension(params.productosFiltrados, params.filtros);
  if (params.codTienda) {
    productos = productos.filter((p) => p.codTienda === params.codTienda);
  }
  const porCod = new Map(productos.map((p) => [p.codTienda, p] as const));
  const nombrePorId = mapaNombreSucursal(params.sucursales);
  const conDesglose = params.desglose != null;
  const mapa = new Map<number, BarraMcPesos>();
  for (const periodo of params.periodos) {
    const clave = periodo.anio * 12 + periodo.mes;
    const mes = ETIQUETAS_MES[periodo.mes] ?? String(periodo.mes);
    mapa.set(
      clave,
      barraTiempoVacia(
        clave,
        params.conAnioEnEtiqueta ? `${mes} ${String(periodo.anio).slice(-2)}` : mes,
        false,
        conDesglose
      )
    );
  }

  if (porCod.size > 0) {
    for (const venta of params.ventas) {
      if (params.sucursalId !== FILTRO_TODOS && venta.sucursalId !== params.sucursalId) {
        continue;
      }
      const clave = venta.anio * 12 + venta.mes;
      const prod = porCod.get(venta.codTienda);
      if (!prod) continue;
      acumularTiempo(
        mapa,
        clave,
        aporteIngresos(venta, prod),
        aporteMc(venta, prod),
        params.desglose,
        prod,
        venta.sucursalId,
        nombrePorId
      );
    }
  }

  return params.periodos.map((periodo) => mapa.get(periodo.anio * 12 + periodo.mes)!);
}

function tieneMovimiento(acum: AcumMc): boolean {
  return acum.ingresos !== 0 || acum.mc !== 0;
}

function pctOCero(acum: AcumMc): number {
  return pctMcSobreIngresos(acum.mc, acum.ingresos) ?? 0;
}

function hijosCombinados(
  hist: BarraMcPesos | undefined,
  proy: BarraMcPesos | undefined
): BarraUnidadesTiempo["hijos"] {
  const ids = new Set<string>();
  for (const hijo of hist?.hijos ?? []) ids.add(hijo.id);
  for (const hijo of proy?.hijos ?? []) ids.add(hijo.id);
  if (ids.size === 0) return undefined;
  return [...ids]
    .map((id) => {
      const h = hist?.hijos?.find((hijo) => hijo.id === id);
      const p = proy?.hijos?.find((hijo) => hijo.id === id);
      const acum = sumar(h?.acum, p?.acum.ingresos ?? 0, p?.acum.mc ?? 0);
      const pct = pctOCero(acum);
      const soloProyectado =
        !tieneMovimiento(h?.acum ?? { ingresos: 0, mc: 0 }) &&
        tieneMovimiento(p?.acum ?? { ingresos: 0, mc: 0 });
      return {
        id,
        etiqueta: h?.etiqueta ?? p?.etiqueta ?? id,
        valor: pct,
        historico: soloProyectado ? 0 : pct,
        proyectado: soloProyectado ? pct : 0,
      };
    })
    .filter((hijo) => hijo.valor !== 0)
    .sort(
      (a, b) =>
        b.valor - a.valor ||
        a.etiqueta.localeCompare(b.etiqueta, "es", { sensitivity: "base" })
    );
}

/**
 * Junta histórico y proyección en pesos y recién ahí pasa a %.
 * Los porcentajes no se suman. El mes en curso queda en un solo porcentaje.
 * Un tramo solo proyectado conserva el contorno punteado.
 */
export function combinarMcPctHistoricoProyectado(
  historico: readonly BarraMcPesos[],
  proyectado: readonly BarraMcPesos[]
): BarraUnidadesTiempo[] {
  const proyectadoPorClave = new Map(proyectado.map((barra) => [barra.clave, barra]));
  const claves = new Set<number>();
  const orden: BarraMcPesos[] = [];
  for (const barra of historico) {
    claves.add(barra.clave);
    orden.push(barra);
  }
  for (const barra of proyectado) {
    if (claves.has(barra.clave)) continue;
    orden.push(barra);
  }

  return orden.map((base) => {
    const hist = historico.find((barra) => barra.clave === base.clave);
    const proy = proyectadoPorClave.get(base.clave);
    const acumHist = hist?.acum ?? { ingresos: 0, mc: 0 };
    const acumProy = proy?.acum ?? { ingresos: 0, mc: 0 };
    const acum = sumar(acumHist, acumProy.ingresos, acumProy.mc);
    const pct = pctOCero(acum);
    const soloProyectado = !tieneMovimiento(acumHist) && tieneMovimiento(acumProy);
    return {
      clave: base.clave,
      etiqueta: hist?.etiqueta ?? proy?.etiqueta ?? base.etiqueta,
      marcado: Boolean(hist?.marcado || proy?.marcado),
      valor: pct,
      historico: soloProyectado ? 0 : pct,
      proyectado: soloProyectado ? pct : 0,
      hijos: hijosCombinados(hist, proy),
    };
  });
}

export type { BarraMcPesos };
