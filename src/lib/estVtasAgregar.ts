import type {
  EstVtasBarraDimension,
  EstVtasBarraProducto,
  EstVtasDimensionGrafico,
  EstVtasEjeY,
  EstVtasFiltroDimension,
  EstVtasGrupoDimension,
  EstVtasModoMedida,
  EstVtasProductoItem,
  EstVtasPuntoMensual,
  EstVtasVentaItem,
} from "@/lib/estVtasTypes";
import { esEstVtasEjeY, esEstVtasModoPesos } from "@/lib/estVtasTypes";
import { parseClavePeriodoEstPorProd } from "@/lib/estPorProdPeriodo";

function factorMedida(prod: EstVtasProductoItem, modo: EstVtasModoMedida): number {
  if (modo === "suma") return prod.factorLitros ?? 0;
  if (modo === "ingresos") return prod.factorIngresos ?? 0;
  if (modo === "mc") return prod.factorMc ?? 0;
  return 1;
}

/**
 * Aporte de una venta.
 * El histórico de INGRESOS y M.C. usa los pesos registrados.
 * La proyección no trae esos pesos: multiplica la cantidad estimada por el factor.
 */
function aporteVenta(
  venta: EstVtasVentaItem,
  prod: EstVtasProductoItem,
  modo: EstVtasModoMedida
): number {
  if (modo === "ingresos" && venta.vtasEnPesos != null) return venta.vtasEnPesos;
  if (modo === "mc" && venta.vtasEnMc != null) return venta.vtasEnMc;
  return venta.vtasEnUn * factorMedida(prod, modo);
}

function aporteDescartable(aporte: number, modo: EstVtasModoMedida): boolean {
  if (esEstVtasModoPesos(modo)) return aporte === 0;
  return aporte <= 0;
}

const FILTRO_TODOS = "none";
const SIN_PRESENTACION = "SIN PRESENTACION";
const SIN_COLOR = "SIN COLOR";
const SIN_TERMINACION = "SIN TERMINACION";
const SIN_MARCA = "SIN MARCA";
const SIN_RUBRO = "SIN RUBRO";
const SIN_SUB_RUBRO = "SIN SUB RUBRO";

/** Filtro de periodo: años y meses (multi). Array vacío = sin acotar esa dimensión. */
export type EstVtasFiltroPeriodo = {
  anios: readonly number[];
  meses: readonly number[];
};

export function cumpleFiltroPeriodo(
  v: { mes: number; anio: number },
  periodo: EstVtasFiltroPeriodo
): boolean {
  if (periodo.anios.length > 0 && !periodo.anios.includes(v.anio)) return false;
  if (periodo.meses.length > 0 && !periodo.meses.includes(v.mes)) return false;
  return true;
}

function periodoDesdeFechaClave(fechaClave: string): EstVtasFiltroPeriodo | null {
  const p = parseClavePeriodoEstPorProd(fechaClave);
  if (!p) return null;
  return { anios: [p.anio], meses: [p.mes] };
}

/** Etiqueta de producto para una dimensión del eje Y (incluye placeholders SIN …). */
export function etiquetaEjeYProducto(
  prod: EstVtasProductoItem,
  ejeY: EstVtasEjeY
): string {
  switch (ejeY) {
    case "marca": {
      const t = prod.marca.trim();
      return t !== "" ? t : SIN_MARCA;
    }
    case "rubro": {
      const t = prod.rubro.trim();
      return t !== "" ? t : SIN_RUBRO;
    }
    case "subRubro": {
      const t = prod.subRubro.trim();
      return t !== "" ? t : SIN_SUB_RUBRO;
    }
    case "color": {
      const t = prod.colorEtiqueta.trim();
      return t !== "" ? t : SIN_COLOR;
    }
    case "terminacion": {
      const t = prod.terminacionEtiqueta.trim();
      return t !== "" ? t : SIN_TERMINACION;
    }
    case "variante":
    default: {
      const t = prod.presentacionEtiqueta.trim();
      return t !== "" ? t : SIN_PRESENTACION;
    }
  }
}

export function aplicarFiltrosDimension(
  productos: EstVtasProductoItem[],
  filtros: readonly EstVtasFiltroDimension[] | null | undefined
): EstVtasProductoItem[] {
  if (!filtros || filtros.length === 0) return productos;
  return productos.filter((p) =>
    filtros.every((f) => etiquetaEjeYProducto(p, f.ejeY) === f.etiqueta)
  );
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
  return new Map((sucursales ?? []).map((s) => [s.id, s.nombre.trim() || s.id] as const));
}

/** Parte de un desglose de tiempo: sucursal o dimensión de producto. */
function parteDesgloseTiempo(
  desglose: EstVtasDimensionGrafico,
  prod: EstVtasProductoItem,
  sucursalId: string,
  nombrePorId: Map<string, string>
): { id: string; etiqueta: string } {
  if (desglose === "sucursal") {
    return { id: sucursalId, etiqueta: nombreSucursal(sucursalId, nombrePorId) };
  }
  const etiqueta = etiquetaEjeYProducto(prod, desglose);
  return { id: etiqueta, etiqueta };
}

function hijosDesgloseTiempo(
  mapa: Map<string, { etiqueta: string; valor: number }> | undefined
): { id: string; etiqueta: string; valor: number }[] {
  return [...(mapa?.entries() ?? [])]
    .map(([id, parte]) => ({ id, etiqueta: parte.etiqueta, valor: parte.valor }))
    .filter((hijo) => hijo.valor !== 0)
    .sort(
      (a, b) => b.valor - a.valor || a.etiqueta.localeCompare(b.etiqueta, "es", { sensitivity: "base" })
    );
}

function resolverPeriodo(params: {
  anios?: readonly number[];
  meses?: readonly number[];
  fechaClave?: string;
}): EstVtasFiltroPeriodo | null {
  if (params.anios != null || params.meses != null) {
    return {
      anios: params.anios ?? [],
      meses: params.meses ?? [],
    };
  }
  if (params.fechaClave) return periodoDesdeFechaClave(params.fechaClave);
  return null;
}

/**
 * Agrega Un. vendidas por la dimensión elegida (producto o sucursal).
 * Respeta filtros de producto, sucursal, periodo (años/meses) y modo unidad/suma.
 */
export function agregarUnidadesPorEjeY(params: {
  productosFiltrados: EstVtasProductoItem[];
  ventas: EstVtasVentaItem[];
  sucursalId: string;
  modoUnidad: EstVtasModoMedida;
  ejeY: EstVtasDimensionGrafico;
  /** Años seleccionados (multi). Preferir sobre `fechaClave`. */
  anios?: readonly number[];
  /** Meses 1–12 seleccionados (multi). Preferir sobre `fechaClave`. */
  meses?: readonly number[];
  /** @deprecated Usar `anios` + `meses`. */
  fechaClave?: string;
  /** Recorte del gráfico padre (varias dimensiones a la vez). */
  filtros?: readonly EstVtasFiltroDimension[] | null;
  filtroPadre?: EstVtasFiltroDimension | null;
  sucursales?: readonly { id: string; nombre: string }[];
}): EstVtasBarraDimension[] {
  const periodo = resolverPeriodo(params);
  if (!periodo) return [];

  const filtros =
    params.filtros && params.filtros.length > 0
      ? params.filtros
      : params.filtroPadre
        ? [params.filtroPadre]
        : null;
  const productos = aplicarFiltrosDimension(params.productosFiltrados, filtros);

  const porCod = new Map(productos.map((p) => [p.codTienda, p] as const));
  if (porCod.size === 0) return [];

  const nombrePorId = new Map(
    (params.sucursales ?? []).map(
      (s) => [s.id, s.nombre.trim() || s.id] as const
    )
  );
  const totales = new Map<string, { etiqueta: string; unidades: number }>();

  for (const v of params.ventas) {
    if (!cumpleFiltroPeriodo(v, periodo)) continue;
    if (params.sucursalId !== FILTRO_TODOS && v.sucursalId !== params.sucursalId) {
      continue;
    }
    const prod = porCod.get(v.codTienda);
    if (!prod) continue;

    const aporte = aporteVenta(v, prod, params.modoUnidad);
    if (aporteDescartable(aporte, params.modoUnidad)) continue;

    if (params.ejeY === "sucursal") {
      const id = v.sucursalId;
      const etiqueta = nombreSucursal(id, nombrePorId);
      const prev = totales.get(id);
      totales.set(id, {
        etiqueta,
        unidades: (prev?.unidades ?? 0) + aporte,
      });
    } else {
      const etiqueta = etiquetaEjeYProducto(prod, params.ejeY);
      const prev = totales.get(etiqueta);
      totales.set(etiqueta, {
        etiqueta,
        unidades: (prev?.unidades ?? 0) + aporte,
      });
    }
  }

  return [...totales.entries()]
    .map(([id, { etiqueta, unidades }]) =>
      params.ejeY === "sucursal"
        ? { id, etiqueta, unidades }
        : { etiqueta, unidades }
    )
    .filter((r) => r.unidades > 0)
    .sort(
      (a, b) =>
        b.unidades - a.unidades || a.etiqueta.localeCompare(b.etiqueta, "es")
    );
}

/**
 * @deprecated Preferir `agregarUnidadesPorDobleDimension`.
 */
export function agregarUnidadesPorSucursal(params: {
  productosFiltrados: EstVtasProductoItem[];
  ventas: EstVtasVentaItem[];
  modoUnidad: EstVtasModoMedida;
  filtroPadre: EstVtasFiltroDimension;
  sucursales: readonly { id: string; nombre: string }[];
  anios?: readonly number[];
  meses?: readonly number[];
  fechaClave?: string;
}): EstVtasBarraDimension[] {
  const periodo = resolverPeriodo(params);
  if (!periodo) return [];

  const productos = aplicarFiltrosDimension(params.productosFiltrados, [
    params.filtroPadre,
  ]);
  const porCod = new Map(productos.map((p) => [p.codTienda, p] as const));
  if (porCod.size === 0) return [];

  const nombrePorId = new Map(
    params.sucursales.map((s) => [s.id, s.nombre.trim() || s.id] as const)
  );
  const totales = new Map<string, number>();

  for (const v of params.ventas) {
    if (!cumpleFiltroPeriodo(v, periodo)) continue;
    const prod = porCod.get(v.codTienda);
    if (!prod) continue;

    const etiqueta = nombreSucursal(v.sucursalId, nombrePorId);
    const aporte = aporteVenta(v, prod, params.modoUnidad);
    totales.set(etiqueta, (totales.get(etiqueta) ?? 0) + aporte);
  }

  return [...totales.entries()]
    .map(([etiqueta, unidades]) => ({ etiqueta, unidades }))
    .filter((r) => r.unidades > 0)
    .sort(
      (a, b) =>
        b.unidades - a.unidades || a.etiqueta.localeCompare(b.etiqueta, "es")
    );
}

/**
 * Desglose genérico del gráfico 1: agrupa por `dimension` y, dentro de cada
 * grupo, barras hijas por `desglose`. No aplica el filtro global de sucursal.
 */
export function agregarUnidadesPorDobleDimension(params: {
  productosFiltrados: EstVtasProductoItem[];
  ventas: EstVtasVentaItem[];
  modoUnidad: EstVtasModoMedida;
  dimension: EstVtasDimensionGrafico;
  desglose: EstVtasDimensionGrafico;
  sucursales: readonly { id: string; nombre: string }[];
  anios?: readonly number[];
  meses?: readonly number[];
  /** @deprecated Usar `anios` + `meses`. */
  fechaClave?: string;
  /** Recorte del gráfico padre. El gráfico 1 no lo usa. */
  filtros?: readonly EstVtasFiltroDimension[] | null;
  /** Si viene, acota las ventas a esa sucursal. Vacío = todas. */
  sucursalId?: string;
}): EstVtasGrupoDimension[] {
  const periodo = resolverPeriodo(params);
  if (!periodo) return [];
  if (params.dimension === params.desglose) return [];

  const productos = aplicarFiltrosDimension(
    params.productosFiltrados,
    params.filtros
  );
  const porCod = new Map(productos.map((p) => [p.codTienda, p] as const));
  if (porCod.size === 0) return [];

  const nombrePorId = new Map(
    params.sucursales.map((s) => [s.id, s.nombre.trim() || s.id] as const)
  );

  function claveYEtiqueta(
    dim: EstVtasDimensionGrafico,
    prod: EstVtasProductoItem,
    sucursalId: string
  ): { id: string; etiqueta: string } {
    if (dim === "sucursal") {
      return {
        id: sucursalId,
        etiqueta: nombreSucursal(sucursalId, nombrePorId),
      };
    }
    const etiqueta = etiquetaEjeYProducto(prod, dim);
    return { id: etiqueta, etiqueta };
  }

  const porCategoria = new Map<
    string,
    { etiqueta: string; hijos: Map<string, { etiqueta: string; unidades: number }> }
  >();

  const sucursalAcotada = params.sucursalId ?? FILTRO_TODOS;

  for (const v of params.ventas) {
    if (!cumpleFiltroPeriodo(v, periodo)) continue;
    if (sucursalAcotada !== FILTRO_TODOS && v.sucursalId !== sucursalAcotada) {
      continue;
    }
    const prod = porCod.get(v.codTienda);
    if (!prod) continue;

    const aporte = aporteVenta(v, prod, params.modoUnidad);
    if (aporteDescartable(aporte, params.modoUnidad)) continue;

    const cat = claveYEtiqueta(params.dimension, prod, v.sucursalId);
    const hijo = claveYEtiqueta(params.desglose, prod, v.sucursalId);

    let entry = porCategoria.get(cat.id);
    if (!entry) {
      entry = { etiqueta: cat.etiqueta, hijos: new Map() };
      porCategoria.set(cat.id, entry);
    }
    const prev = entry.hijos.get(hijo.id);
    entry.hijos.set(hijo.id, {
      etiqueta: hijo.etiqueta,
      unidades: (prev?.unidades ?? 0) + aporte,
    });
  }

  const grupos: EstVtasGrupoDimension[] = [];

  for (const [id, { etiqueta, hijos: hijosMap }] of porCategoria) {
    const hijos = [...hijosMap.entries()]
      .map(([hijoId, h]) => ({
        id: hijoId,
        etiqueta: h.etiqueta,
        unidades: h.unidades,
      }))
      .filter((h) => h.unidades > 0)
      .sort(
        (a, b) =>
          b.unidades - a.unidades ||
          a.etiqueta.localeCompare(b.etiqueta, "es")
      );

    if (hijos.length === 0) continue;

    const unidades = hijos.reduce((acc, h) => acc + h.unidades, 0);
    grupos.push({ id, etiqueta, unidades, hijos });
  }

  return grupos.sort(
    (a, b) =>
      b.unidades - a.unidades || a.etiqueta.localeCompare(b.etiqueta, "es")
  );
}

/**
 * @deprecated Preferir `agregarUnidadesPorDobleDimension`.
 */
export function agregarUnidadesPorEjeYDesgloseSucursal(params: {
  productosFiltrados: EstVtasProductoItem[];
  ventas: EstVtasVentaItem[];
  modoUnidad: EstVtasModoMedida;
  ejeY: EstVtasEjeY;
  sucursales: readonly { id: string; nombre: string }[];
  anios?: readonly number[];
  meses?: readonly number[];
  fechaClave?: string;
}): EstVtasGrupoDimension[] {
  return agregarUnidadesPorDobleDimension({
    productosFiltrados: params.productosFiltrados,
    ventas: params.ventas,
    modoUnidad: params.modoUnidad,
    dimension: params.ejeY,
    desglose: "sucursal",
    sucursales: params.sucursales,
    anios: params.anios,
    meses: params.meses,
    fechaClave: params.fechaClave,
  });
}

/**
 * Serie temporal mensual: siempre 12 puntos (ENE…DIC).
 * `anios`: si hay valores, acota a esos años; vacío/`null` = todos los años.
 * El filtro de **meses** de página no afecta el eje X (siempre ENE…DIC).
 */
export function agregarUnidadesMensualesAnio(params: {
  productosFiltrados: EstVtasProductoItem[];
  ventas: EstVtasVentaItem[];
  sucursalId: string;
  modoUnidad: EstVtasModoMedida;
  /** @deprecated Preferir `anios`. Un solo año; `null` = todos. */
  anio?: number | null;
  /** Años a incluir (multi). Tiene prioridad sobre `anio` / `fechaClave`. */
  anios?: readonly number[] | null;
  /** @deprecated Solo si no hay `anio`/`anios`. */
  fechaClave?: string;
  filtros?: EstVtasFiltroDimension[] | null;
  codTienda?: string | null;
}): EstVtasPuntoMensual[] {
  let aniosFiltro: readonly number[] | null = null;
  if (params.anios != null) {
    aniosFiltro = params.anios.length > 0 ? params.anios : null;
  } else if (params.anio !== undefined) {
    aniosFiltro = params.anio == null ? null : [params.anio];
  } else if (params.fechaClave) {
    const a = parseClavePeriodoEstPorProd(params.fechaClave)?.anio;
    aniosFiltro = a != null ? [a] : null;
  }

  let productos = aplicarFiltrosDimension(
    params.productosFiltrados,
    params.filtros
  );
  if (params.codTienda) {
    productos = productos.filter((p) => p.codTienda === params.codTienda);
  }
  const porCod = new Map(productos.map((p) => [p.codTienda, p] as const));
  const totales = new Map<number, number>();
  for (let m = 1; m <= 12; m++) totales.set(m, 0);

  if (porCod.size > 0) {
    for (const v of params.ventas) {
      if (aniosFiltro != null && !aniosFiltro.includes(v.anio)) continue;
      if (params.sucursalId !== FILTRO_TODOS && v.sucursalId !== params.sucursalId) {
        continue;
      }
      const prod = porCod.get(v.codTienda);
      if (!prod) continue;
      if (v.mes < 1 || v.mes > 12) continue;

      const aporte = aporteVenta(v, prod, params.modoUnidad);
      totales.set(v.mes, (totales.get(v.mes) ?? 0) + aporte);
    }
  }

  return Array.from({ length: 12 }, (_, i) => {
    const mes = i + 1;
    return { mes, unidades: totales.get(mes) ?? 0 };
  });
}

const ETIQUETAS_DIA_SEM_UN = ["LUN", "MAR", "MIE", "JUE", "VIE", "SAB", "DOM"] as const;
const ETIQUETAS_MES_UN = [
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

export type EjeTiempoUnidades = "diaSem" | "diaMes" | "meses";

export type BarraUnidadesTiempo = {
  clave: number;
  etiqueta: string;
  valor: number;
  marcado: boolean;
  /** Parte histórica de la barra. En Proyecciones, el resto es `proyectado`. */
  historico?: number;
  proyectado?: number;
  hijos?: {
    id: string;
    etiqueta: string;
    valor: number;
    historico?: number;
    proyectado?: number;
  }[];
};

/**
 * Junta la serie histórica con la proyectada.
 * El valor de la barra es la suma de las dos partes.
 */
export function combinarBarrasHistoricoProyectado(
  historico: readonly BarraUnidadesTiempo[],
  proyectado: readonly BarraUnidadesTiempo[]
): BarraUnidadesTiempo[] {
  const proyectadoPorClave = new Map(proyectado.map((barra) => [barra.clave, barra]));
  const claves = new Set<number>();
  const orden: BarraUnidadesTiempo[] = [];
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
    const historicoValor = hist?.valor ?? 0;
    const proyectadoValor = proy?.valor ?? 0;
    const ids = new Set<string>();
    const hijosHist = hist?.hijos ?? [];
    const hijosProy = proy?.hijos ?? [];
    for (const hijo of hijosHist) ids.add(hijo.id);
    for (const hijo of hijosProy) ids.add(hijo.id);
    const hijos =
      hijosHist.length > 0 || hijosProy.length > 0
        ? [...ids].map((id) => {
            const h = hijosHist.find((hijo) => hijo.id === id);
            const p = hijosProy.find((hijo) => hijo.id === id);
            const historicoHijo = h?.valor ?? 0;
            const proyectadoHijo = p?.valor ?? 0;
            return {
              id,
              etiqueta: h?.etiqueta ?? p?.etiqueta ?? id,
              valor: historicoHijo + proyectadoHijo,
              historico: historicoHijo,
              proyectado: proyectadoHijo,
            };
          })
        : undefined;
    return {
      clave: base.clave,
      etiqueta: hist?.etiqueta ?? proy?.etiqueta ?? base.etiqueta,
      marcado: Boolean(hist?.marcado || proy?.marcado),
      valor: historicoValor + proyectadoValor,
      historico: historicoValor,
      proyectado: proyectadoValor,
      hijos,
    };
  });
}


/**
 * Barras de Proyecciones por año y mes.
 * La clave es año × 12 + mes, para que diciembre 2026 y diciembre 2027 no se mezclen.
 */
export function agregarUnidadesPorMesAnio(params: {
  productosFiltrados: EstVtasProductoItem[];
  ventas: EstVtasVentaItem[];
  sucursalId: string;
  modoUnidad: EstVtasModoMedida;
  periodos: readonly { mes: number; anio: number }[];
  filtros?: EstVtasFiltroDimension[] | null;
  codTienda?: string | null;
  desglose?: EstVtasDimensionGrafico | null;
  sucursales?: readonly { id: string; nombre: string }[];
  conAnioEnEtiqueta: boolean;
}): BarraUnidadesTiempo[] {
  let productos = aplicarFiltrosDimension(params.productosFiltrados, params.filtros);
  if (params.codTienda) {
    productos = productos.filter((p) => p.codTienda === params.codTienda);
  }
  const porCod = new Map(productos.map((p) => [p.codTienda, p] as const));
  const nombrePorId = mapaNombreSucursal(params.sucursales);
  const totales = new Map<number, number>();
  const hijos = new Map<number, Map<string, { etiqueta: string; valor: number }>>();
  for (const periodo of params.periodos) {
    const clave = periodo.anio * 12 + periodo.mes;
    totales.set(clave, 0);
    hijos.set(clave, new Map());
  }

  if (porCod.size > 0) {
    for (const v of params.ventas) {
      if (params.sucursalId !== FILTRO_TODOS && v.sucursalId !== params.sucursalId) continue;
      const clave = v.anio * 12 + v.mes;
      if (!totales.has(clave)) continue;
      const prod = porCod.get(v.codTienda);
      if (!prod) continue;
      const aporte = aporteVenta(v, prod, params.modoUnidad);
      totales.set(clave, (totales.get(clave) ?? 0) + aporte);
      if (!params.desglose) continue;
      const parte = parteDesgloseTiempo(params.desglose, prod, v.sucursalId, nombrePorId);
      const mapa = hijos.get(clave);
      if (!mapa) continue;
      const prev = mapa.get(parte.id);
      mapa.set(parte.id, {
        etiqueta: parte.etiqueta,
        valor: (prev?.valor ?? 0) + aporte,
      });
    }
  }

  return params.periodos.map((periodo) => {
    const clave = periodo.anio * 12 + periodo.mes;
    const mes = ETIQUETAS_MES_UN[periodo.mes] ?? String(periodo.mes);
    const partes = params.desglose ? hijosDesgloseTiempo(hijos.get(clave)) : undefined;
    return {
      clave,
      etiqueta: params.conAnioEnEtiqueta ? `${mes} ${String(periodo.anio).slice(-2)}` : mes,
      valor: totales.get(clave) ?? 0,
      marcado: false,
      hijos: partes,
    };
  });
}

/**
 * Eje X del gráfico de tiempo de Vtas por Prod.
 * `meses` vacío ignora el mes: en MESES se dibujan los 12 y `mesMarca` resalta uno.
 * Con meses, la serie se recorta; en MESES solo quedan esos meses.
 */
export function agregarUnidadesPorEjeTiempo(
  params: {
    productosFiltrados: EstVtasProductoItem[];
    ventas: EstVtasVentaItem[];
    sucursalId: string;
    modoUnidad: EstVtasModoMedida;
    anios?: readonly number[] | null;
    /** Vacío = todos los meses. */
    meses?: readonly number[] | null;
    filtros?: EstVtasFiltroDimension[] | null;
    codTienda?: string | null;
    eje: EjeTiempoUnidades;
    mesMarca: number | null;
    /** Dimensión que parte cada barra, incluida sucursal. `null` = sin desglose. */
    desglose?: EstVtasDimensionGrafico | null;
    sucursales?: readonly { id: string; nombre: string }[];
  }
): BarraUnidadesTiempo[] {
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
  const totales = new Map<number, number>();
  const hijos = new Map<number, Map<string, { etiqueta: string; valor: number }>>();
  for (const clave of claves) {
    totales.set(clave, 0);
    hijos.set(clave, new Map());
  }

  if (porCod.size > 0) {
    for (const v of params.ventas) {
      if (aniosFiltro != null && !aniosFiltro.includes(v.anio)) continue;
      if (mesesFiltro.length > 0 && !mesesFiltro.includes(v.mes)) continue;
      if (params.sucursalId !== FILTRO_TODOS && v.sucursalId !== params.sucursalId) continue;
      const prod = porCod.get(v.codTienda);
      if (!prod) continue;
      const clave =
        params.eje === "diaSem" ? v.diaSemana : params.eje === "diaMes" ? v.dia : v.mes;
      if (!totales.has(clave)) continue;
      const aporte = aporteVenta(v, prod, params.modoUnidad);
      totales.set(clave, (totales.get(clave) ?? 0) + aporte);
      if (!params.desglose) continue;
      const parte = parteDesgloseTiempo(params.desglose, prod, v.sucursalId, nombrePorId);
      const mapa = hijos.get(clave);
      if (!mapa) continue;
      const prev = mapa.get(parte.id);
      mapa.set(parte.id, {
        etiqueta: parte.etiqueta,
        valor: (prev?.valor ?? 0) + aporte,
      });
    }
  }

  function barra(clave: number, etiqueta: string, marcado: boolean): BarraUnidadesTiempo {
    const partes = params.desglose ? hijosDesgloseTiempo(hijos.get(clave)) : undefined;
    return { clave, etiqueta, valor: totales.get(clave) ?? 0, marcado, hijos: partes };
  }

  if (params.eje === "diaSem") {
    return ETIQUETAS_DIA_SEM_UN.map((etiqueta, i) => barra(i + 1, etiqueta, false));
  }
  if (params.eje === "diaMes") {
    return claves.map((dia) => barra(dia, String(dia), false));
  }
  return claves.map((mes) => barra(mes, ETIQUETAS_MES_UN[mes] ?? String(mes), params.mesMarca === mes));
}

/**
 * Cantidad de periodos del filtro: años × meses.
 * Sin años → 1; sin meses → 12 (año completo).
 * Ej.: JUN+JUL = 2; 2025+2026 con 12 meses = 24.
 */
export function cantidadPeriodosFiltro(periodo: EstVtasFiltroPeriodo): number {
  const nAnios = periodo.anios.length > 0 ? periodo.anios.length : 1;
  const nMeses = periodo.meses.length > 0 ? periodo.meses.length : 12;
  return nAnios * nMeses;
}

export type EstVtasTopProductosAgregado = {
  filas: EstVtasBarraProducto[];
  /** Suma de Un. de todos los productos del recorte (no solo el top N). */
  totalUnidades: number;
};

/**
 * Top N productos (gráfico 2 · tabla):
 * - TO. = suma de unidades (o suma) con filtros activos
 * - PM. = TO. / (años seleccionados × meses seleccionados)
 * - % = TO. / `totalUnidades` (mismo recorte; incluye productos fuera del top N)
 */
export function agregarTopProductos(params: {
  productosFiltrados: EstVtasProductoItem[];
  ventas: EstVtasVentaItem[];
  sucursalId: string;
  modoUnidad: EstVtasModoMedida;
  anios?: readonly number[];
  meses?: readonly number[];
  /** @deprecated Usar `anios` + `meses`. */
  fechaClave?: string;
  filtros?: EstVtasFiltroDimension[] | null;
  topN?: number;
}): EstVtasTopProductosAgregado {
  const periodo = resolverPeriodo(params);
  if (!periodo) return { filas: [], totalUnidades: 0 };

  const topN = params.topN ?? 10;
  const nPeriodos = cantidadPeriodosFiltro(periodo);
  const productos = aplicarFiltrosDimension(
    params.productosFiltrados,
    params.filtros
  );
  const porCod = new Map(productos.map((p) => [p.codTienda, p] as const));
  if (porCod.size === 0) return { filas: [], totalUnidades: 0 };

  const totalPeriodo = new Map<string, number>();

  for (const v of params.ventas) {
    if (params.sucursalId !== FILTRO_TODOS && v.sucursalId !== params.sucursalId) {
      continue;
    }
    if (!cumpleFiltroPeriodo(v, periodo)) continue;
    const prod = porCod.get(v.codTienda);
    if (!prod) continue;

    const aporte = aporteVenta(v, prod, params.modoUnidad);
    if (aporteDescartable(aporte, params.modoUnidad)) continue;

    totalPeriodo.set(
      v.codTienda,
      (totalPeriodo.get(v.codTienda) ?? 0) + aporte
    );
  }

  const todas = [...totalPeriodo.entries()]
    .map(([codTienda, total]) => {
      const prod = porCod.get(codTienda);
      const desc = prod?.descripcionTienda.trim() ?? "";
      const promedioMensual = nPeriodos > 0 ? total / nPeriodos : 0;
      return {
        codTienda,
        etiqueta: desc !== "" ? desc : codTienda,
        totalPeriodo: total,
        promedioMensual,
      };
    })
    .filter((r) => r.totalPeriodo > 0)
    .sort(
      (a, b) =>
        b.totalPeriodo - a.totalPeriodo ||
        a.etiqueta.localeCompare(b.etiqueta, "es") ||
        a.codTienda.localeCompare(b.codTienda, "es")
    );

  const totalUnidades = todas.reduce((acc, r) => acc + r.totalPeriodo, 0);
  return { filas: todas.slice(0, topN), totalUnidades };
}

/** @deprecated Usar `agregarUnidadesPorEjeY`. */
export function agregarUnidadesPorVariante(params: {
  productosFiltrados: EstVtasProductoItem[];
  ventas: EstVtasVentaItem[];
  sucursalId: string;
  modoUnidad: EstVtasModoMedida;
  anios?: readonly number[];
  meses?: readonly number[];
  fechaClave?: string;
}): EstVtasBarraDimension[] {
  return agregarUnidadesPorEjeY({ ...params, ejeY: "variante" });
}

/**
 * Total de Un. del gráfico 1 (mismo recorte que las barras visibles).
 * Plano: suma de `barras`. Desglose: suma de todos los hijos (no el máximo de una barra).
 */
export function totalUnidadesGraficoEstVtas(params: {
  barras: readonly EstVtasBarraDimension[];
  grupos?: readonly EstVtasGrupoDimension[] | null;
}): number {
  const grupos = params.grupos;
  if (grupos && grupos.length > 0) {
    return grupos.reduce((acc, g) => acc + g.unidades, 0);
  }
  return params.barras.reduce((acc, b) => acc + b.unidades, 0);
}

/** Helper: arma filtros de producto desde una dimensión de gráfico (ignora sucursal). */
export function filtroProductoDesdeDimension(
  dimension: EstVtasDimensionGrafico,
  etiqueta: string
): EstVtasFiltroDimension | null {
  if (!esEstVtasEjeY(dimension)) return null;
  return { ejeY: dimension, etiqueta };
}
