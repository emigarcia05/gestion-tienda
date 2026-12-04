import type {
  AlcanceDescPromo,
  DescPromoCategoria,
  DescPromoCostoTipo,
  DescPromoTipo,
} from "@prisma/client";
import { APP_ROUTES } from "./appRoutes";
import { fmtCantidad } from "./cantidadUnDecimal";
import { formatIsoYmdDdMmYyArgentina } from "./fechaArgentina";
export const DESC_PROMOS_PATH = APP_ROUTES.administrador.cobrosDesc.descuentos;

export const CATEGORIAS_DESC_PROMO = ["BASE", "FECHA", "STOCK"] as const;

export type CategoriaDescPromoValor = (typeof CATEGORIAS_DESC_PROMO)[number];

export const ETIQUETA_CATEGORIA_DESC_PROMO: Record<CategoriaDescPromoValor, string> = {
  BASE: "PERMANENTE",
  FECHA: "POR FECHA",
  STOCK: "POR STOCK",
};

export const TIPOS_DESC_PROMO = ["DESCUENTO", "CUOTAS_SIN_INTERES", "DEVOLUCION"] as const;

export type TipoDescPromoValor = (typeof TIPOS_DESC_PROMO)[number];

export const ETIQUETA_TIPO_DESC_PROMO: Record<TipoDescPromoValor, string> = {
  DESCUENTO: "DESCUENTO",
  CUOTAS_SIN_INTERES: "CUOTAS SIN INTERÉS",
  DEVOLUCION: "DEVOLUCIÓN",
};

export const COSTO_TIPOS_DESC_PROMO = ["PORCENTAJE", "FIJO"] as const;

export type CostoTipoDescPromoValor = (typeof COSTO_TIPOS_DESC_PROMO)[number];

export const ETIQUETA_COSTO_TIPO_DESC_PROMO: Record<CostoTipoDescPromoValor, string> = {
  PORCENTAJE: "%",
  FIJO: "FIJO",
};

/** Lote de un ítem DESC. POR STOCK. Costos sin IVA. */
export type DescPromoLoteRef = {
  cantidad: number;
  consumida: number;
  saldo: number;
  costoTipo: DescPromoCostoTipo;
  /** % (0–100) o precio fijo según `costoTipo`. */
  costoValor: number;
  /** PORCENTAJE: costo vigente congelado al cargar el ítem. */
  costoBase: number | null;
  costoUnitario: number;
};

/** Costo nuevo sin IVA del lote (4 decimales). */
export function costoNuevoLoteDescPromo(
  costoTipo: CostoTipoDescPromoValor,
  costoValor: number,
  costoBase: number
): number {
  const bruto =
    costoTipo === "FIJO" ? costoValor : costoBase * (1 - costoValor / 100);
  return Math.round(Math.max(0, bruto) * 10_000) / 10_000;
}

export type EstadoDescPromo =
  | "VIGENTE"
  | "PROGRAMADO"
  | "VENCIDO"
  | "CON_SALDO"
  | "AGOTADO";

/** FECHA: vigente si `hoyIso` ∈ [desde, hasta] (inclusive). BASE siempre; STOCK por saldo. */
export function estadoDescPromo(
  fila: Pick<DescPromoFila, "duracion" | "fechaDesdeIso" | "fechaHastaIso" | "items">,
  hoyIso: string
): EstadoDescPromo {
  if (fila.duracion === "FECHA") {
    if (fila.fechaDesdeIso && hoyIso < fila.fechaDesdeIso) return "PROGRAMADO";
    if (fila.fechaHastaIso && hoyIso > fila.fechaHastaIso) return "VENCIDO";
    return "VIGENTE";
  }
  if (fila.duracion === "STOCK") {
    return fila.items.some((i) => (i.lote?.saldo ?? 0) > 0) ? "CON_SALDO" : "AGOTADO";
  }
  return "VIGENTE";
}

/** Texto de la columna ESTADO de la tabla Descuentos. */
export function textoEstadoDescPromo(
  fila: Pick<DescPromoFila, "duracion" | "fechaDesdeIso" | "fechaHastaIso" | "items">,
  hoyIso: string
): string {
  const estado = estadoDescPromo(fila, hoyIso);
  if (estado === "CON_SALDO") {
    const saldo = fila.items.reduce((s, i) => s + (i.lote?.saldo ?? 0), 0);
    const total = fila.items.reduce((s, i) => s + (i.lote?.cantidad ?? 0), 0);
    return `SALDO ${fmtCantidad(saldo)} / ${fmtCantidad(total)}`;
  }
  const rango = textoRangoFechasDescPromo(fila);
  return rango ? `${estado} · ${rango}` : estado;
}

/** `dd/mm/aa AL dd/mm/aa` (solo categoría FECHA). */
export function textoRangoFechasDescPromo(
  fila: Pick<DescPromoFila, "duracion" | "fechaDesdeIso" | "fechaHastaIso">
): string {
  if (fila.duracion !== "FECHA" || !fila.fechaDesdeIso || !fila.fechaHastaIso) {
    return "";
  }
  return `${formatIsoYmdDdMmYyArgentina(fila.fechaDesdeIso)} AL ${formatIsoYmdDdMmYyArgentina(fila.fechaHastaIso)}`;
}

/** Leyenda bajo el nombre en Factura · DESCUENTO; BASE no lleva. */
export function textoVencimientoDescPromo(
  fila: Pick<DescPromoFila, "duracion" | "fechaHastaIso">
): string {
  if (fila.duracion === "STOCK") return "HASTA AGOTAR STOCK";
  if (fila.duracion === "FECHA" && fila.fechaHastaIso) {
    return `HASTA ${formatIsoYmdDdMmYyArgentina(fila.fechaHastaIso)}`;
  }
  return "";
}

export function textoFechaFinDescPromo(
  fila: Pick<DescPromoFila, "duracion" | "fechaHastaIso">
): string {
  if (fila.duracion !== "FECHA" || !fila.fechaHastaIso) return "SIN FECHA ESTABLECIDA";
  return formatIsoYmdDdMmYyArgentina(fila.fechaHastaIso);
}

/** Criterio del alcance. `TODOS` no se ofrece: queda solo en filas viejas. */
export const ALCANCES_DESC_PROMO = ["MARCA", "RUBRO", "MARCA_RUBRO", "ITEMS"] as const;

export type AlcanceDescPromoValor = (typeof ALCANCES_DESC_PROMO)[number];

export const ETIQUETA_ALCANCE_DESC_PROMO: Record<AlcanceDescPromoValor, string> = {
  MARCA: "MARCA",
  RUBRO: "RUBRO",
  MARCA_RUBRO: "MARCA Y RUBRO",
  ITEMS: "ÍTEMS",
};

/** INCLUYE: el criterio entra. EXCLUYE: el criterio queda afuera. */
export const MODOS_ALCANCE_DESC_PROMO = ["INCLUYE", "EXCLUYE"] as const;

export type ModoAlcanceDescPromoValor = (typeof MODOS_ALCANCE_DESC_PROMO)[number];

export const ETIQUETA_MODO_ALCANCE_DESC_PROMO: Record<ModoAlcanceDescPromoValor, string> = {
  INCLUYE: "INCLUYE",
  EXCLUYE: "EXCLUYE",
};

export type DescPromoItemRef = {
  codTienda: string;
  descripcion: string;
  idMarca: string | null;
  marcaNombre: string | null;
  idRubro: string | null;
  rubroNombre: string | null;
  /** Solo categoría STOCK. */
  lote: DescPromoLoteRef | null;
};

export type DescPromoFormaPagoRef = {
  pagoId: string;
  nombre: string;
  cuotaId: string | null;
  cuotaEtiqueta: string | null;
};

/** Cuota habilitada de una forma de pago (`cobros_cuota_vinculos`). */
export type CuotaCatalogoDescPromo = {
  pagoId: string;
  cuotaId: string;
  cuotas: string;
  numero: number | null;
};

/** Una marca, un rubro o un par rubro · marca del mismo descuento. */
export type DescPromoConfigRef = {
  idMarca: string | null;
  marcaNombre: string | null;
  idRubro: string | null;
  rubroNombre: string | null;
};

export type DescPromoFila = {
  id: string;
  duracion: DescPromoCategoria;
  duracionEtiqueta: string;
  tipoDesc: DescPromoTipo;
  tipoDescEtiqueta: string;
  /** Pesos. Solo DEVOLUCIÓN. */
  montoMaximo: number | null;
  /** `YYYY-MM-DD`; solo categoría FECHA. */
  fechaDesdeIso: string | null;
  fechaHastaIso: string | null;
  /** INCLUYE toma el criterio; EXCLUYE lo deja afuera. */
  modoAlcance: ModoAlcanceDescPromoValor;
  alcance: AlcanceDescPromo;
  /** Modo y criterio, por ejemplo `EXCLUYE · MARCA`. */
  alcanceEtiqueta: string;
  nombre: string;
  descuento: number;
  /** Imprime el recuadro FORMAS DE PAGO y el cartel DESCUENTO VÁLIDO ABONANDO CON. */
  enPresupuesto: boolean;
  prioridad: number;
  /** Varias filas del mismo criterio. Vacío en ÍTEMS y en TODOS viejo. */
  configs: DescPromoConfigRef[];
  items: DescPromoItemRef[];
  formasPago: DescPromoFormaPagoRef[];
  /** Renglones de FORMA DE PAGO EN PRESUPUESTO, en el orden del recuadro. */
  lineasPdf: string[];
  /** Renglones de DESCUENTO VÁLIDO ABONANDO CON. */
  lineasValidaDesc: string[];
};

export type DescPromoItemMatch = {
  codTienda: string;
  idMarca: string | null;
  idRubro: string | null;
};

export type DescPromoCandidataFactura = {
  id: string;
  prioridad: number;
  modoAlcance: ModoAlcanceDescPromoValor;
  alcance: AlcanceDescPromo;
  configs: { idMarca: string | null; idRubro: string | null }[];
  codTiendas: string[];
  descuento: number;
};

/** Promo de alcance ITEMS adjunta al buscador de Factura · Crear (DESC. ESPECIAL). */
export type DescPromoEspecialFactura = {
  id: string;
  nombre: string;
  descuento: number;
  prioridad: number;
  formasPago: string;
};

export function itemTieneDescEspecial(item: {
  descEspeciales?: readonly DescPromoEspecialFactura[];
}): boolean {
  return (item.descEspeciales?.length ?? 0) > 0;
}

export function etiquetaAlcanceDescPromo(alcance: AlcanceDescPromo): string {
  if (alcance === "TODOS") return "TODOS LOS ÍTEMS";
  return ETIQUETA_ALCANCE_DESC_PROMO[alcance];
}

export function etiquetaModoAlcanceDescPromo(modo: ModoAlcanceDescPromoValor): string {
  return ETIQUETA_MODO_ALCANCE_DESC_PROMO[modo];
}

export function etiquetaAlcanceCompleta(
  modo: ModoAlcanceDescPromoValor,
  alcance: AlcanceDescPromo
): string {
  return `${etiquetaModoAlcanceDescPromo(modo)} · ${etiquetaAlcanceDescPromo(alcance)}`;
}

export function claveFormaPagoCuotaDescPromo(
  pagoId: string,
  cuotaId: string | null
): string {
  return `${pagoId}:${cuotaId ?? ""}`;
}

export function etiquetaFormaPagoCuotaDescPromo(fp: DescPromoFormaPagoRef): string {
  return fp.cuotaEtiqueta ? `${fp.nombre} · ${fp.cuotaEtiqueta}` : fp.nombre;
}

export function textoVinculosDescPromo(fila: DescPromoFila): string {
  const formas = fila.formasPago.map(etiquetaFormaPagoCuotaDescPromo).join(" · ");
  return [formas, etiquetaAlcanceCondicion(fila)].filter(Boolean).join(" · ");
}

export function textoDescuentosDescPromo(fila: DescPromoFila): string {
  return `${fila.descuento} %`;
}

function etiquetaUnaConfigDescPromo(cfg: DescPromoConfigRef): string {
  if (cfg.rubroNombre && cfg.marcaNombre) return `${cfg.rubroNombre} · ${cfg.marcaNombre}`;
  if (cfg.rubroNombre) return cfg.rubroNombre;
  return cfg.marcaNombre || "MARCA";
}

export function etiquetaAlcanceCondicion(fila: {
  modoAlcance?: ModoAlcanceDescPromoValor;
  alcance: AlcanceDescPromo;
  configs?: readonly DescPromoConfigRef[];
  items?: DescPromoItemRef[];
}): string {
  let base: string;
  const configs = fila.configs ?? [];
  const nItems = fila.items?.length ?? 0;
  const textoItems = nItems === 0 ? "" : nItems === 1 ? "1 ÍTEM" : `${nItems} ÍTEMS`;
  const textoConfigs =
    configs.length === 0 ? "" : configs.map((cfg) => etiquetaUnaConfigDescPromo(cfg)).join(" / ");
  if (fila.alcance === "TODOS" && !textoConfigs && !textoItems) base = "TODOS LOS ÍTEMS";
  else if (textoConfigs || textoItems) {
    base = [textoConfigs, textoItems].filter(Boolean).join(" · ");
  } else {
    base = etiquetaAlcanceDescPromo(fila.alcance);
  }
  if (!fila.modoAlcance) return base;
  return `${etiquetaModoAlcanceDescPromo(fila.modoAlcance)} · ${base}`;
}

export function etiquetaReglaDescPromoFactura(fila: DescPromoFila): string {
  return `DESC. ${fila.descuento}% - ${etiquetaAlcanceCondicion(fila)}`;
}

export function tituloPctDescPromoFactura(fila: DescPromoFila): string {
  return `DESC. ${fila.descuento}%`;
}

function criterioDescPromoContieneItem(
  promo: Pick<DescPromoCandidataFactura, "alcance" | "configs" | "codTiendas">,
  item: DescPromoItemMatch
): boolean {
  if (promo.alcance === "TODOS") return true;
  if (promo.codTiendas.includes(item.codTienda)) return true;
  return promo.configs.some((cfg) => {
    if (cfg.idMarca == null && cfg.idRubro == null) return false;
    if (cfg.idMarca != null && cfg.idMarca !== item.idMarca) return false;
    if (cfg.idRubro != null && cfg.idRubro !== item.idRubro) return false;
    return true;
  });
}

/**
 * INCLUYE: el ítem entra si cumple el criterio.
 * EXCLUYE: el ítem entra si no cumple el criterio.
 * `TODOS` (filas viejas) entra a todos cuando el modo es INCLUYE.
 */
export function alcanceDescPromoMatcheaItem(
  promo: Pick<
    DescPromoCandidataFactura,
    "modoAlcance" | "alcance" | "configs" | "codTiendas"
  >,
  item: DescPromoItemMatch
): boolean {
  const adentro = criterioDescPromoContieneItem(promo, item);
  return promo.modoAlcance === "EXCLUYE" ? !adentro : adentro;
}

/** Entre las reglas que matchean el ítem, gana la de menor `prioridad` (1 = máxima). Sin match = 0 %. */
export function descuentoPctPorPrioridad(
  promos: readonly DescPromoCandidataFactura[],
  item: DescPromoItemMatch
): number {
  let mejor: DescPromoCandidataFactura | null = null;
  for (const promo of promos) {
    if (!alcanceDescPromoMatcheaItem(promo, item)) continue;
    if (mejor == null || promo.prioridad < mejor.prioridad) {
      mejor = promo;
    }
  }
  return mejor?.descuento ?? 0;
}

/** DESC. POR STOCK: el ítem agotado se sigue mostrando pero ya no aplica. */
export function itemDescPromoAplica(
  fila: Pick<DescPromoFila, "duracion">,
  item: DescPromoItemRef
): boolean {
  return fila.duracion !== "STOCK" || (item.lote?.saldo ?? 0) > 0;
}

export function aCandidataFactura(fila: DescPromoFila): DescPromoCandidataFactura {
  return {
    id: fila.id,
    prioridad: fila.prioridad,
    modoAlcance: fila.modoAlcance,
    alcance: fila.alcance,
    configs: fila.configs.map((cfg) => ({
      idMarca: cfg.idMarca,
      idRubro: cfg.idRubro,
    })),
    codTiendas: fila.items
      .filter((i) => itemDescPromoAplica(fila, i))
      .map((i) => i.codTienda),
    descuento: fila.descuento,
  };
}

export function promosParaFormaPago(
  filas: readonly DescPromoFila[],
  pagoId: string,
  cuotaId?: string | null
): DescPromoFila[] {
  return filas
    .filter((fila) =>
      fila.formasPago.some((fp) => {
        if (fp.pagoId !== pagoId) return false;
        if (cuotaId === undefined) return true;
        return (fp.cuotaId ?? null) === (cuotaId ?? null);
      })
    )
    .slice()
    .sort((a, b) => a.prioridad - b.prioridad);
}

export type DescPromoFormaPagoColumna = {
  pagoId: string;
  cuotaId: string | null;
  nombre: string;
  etiqueta: string;
  promos: DescPromoFila[];
};

export function snapshotCobroDescPromo(formas: readonly DescPromoFormaPagoRef[]): {
  promoVinculos: DescPromoFormaPagoRef[];
  promoPagoIds: string[];
  promoPagoNombres: string[];
} {
  const unicas = [...formas];
  const pagoIds: string[] = [];
  const nombres: string[] = [];
  for (const fp of unicas) {
    if (!pagoIds.includes(fp.pagoId)) pagoIds.push(fp.pagoId);
    const nom = fp.nombre.trim().toLocaleUpperCase("es-AR");
    if (nom && !nombres.includes(nom)) nombres.push(nom);
  }
  return {
    promoVinculos: [...unicas],
    promoPagoIds: pagoIds,
    promoPagoNombres: nombres,
  };
}

/** Pares forma × cuota únicos de un conjunto de reglas (para el cobro). */
export function formasPagoUnicasDescPromo(
  filas: readonly DescPromoFila[]
): DescPromoFormaPagoRef[] {
  const vistos = new Map<string, DescPromoFormaPagoRef>();
  for (const fila of filas) {
    for (const fp of fila.formasPago) {
      const clave = claveFormaPagoCuotaDescPromo(fp.pagoId, fp.cuotaId);
      if (!vistos.has(clave)) vistos.set(clave, fp);
    }
  }
  return [...vistos.values()].sort((a, b) =>
    etiquetaFormaPagoCuotaDescPromo(a).localeCompare(
      etiquetaFormaPagoCuotaDescPromo(b),
      "es"
    )
  );
}

/** Medios de pago únicos (sin cuota) para el filtro de Factura · DESCUENTOS. */
export function mediosPagoUnicosDescPromo(
  filas: readonly DescPromoFila[]
): { pagoId: string; nombre: string }[] {
  const vistos = new Map<string, string>();
  for (const fila of filas) {
    for (const fp of fila.formasPago) {
      if (!vistos.has(fp.pagoId)) vistos.set(fp.pagoId, fp.nombre);
    }
  }
  return [...vistos.entries()]
    .map(([pagoId, nombre]) => ({ pagoId, nombre }))
    .sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
}

/** Primera palabra (00) y resto (DEBITO / CREDITO) de `cobros_cuotas.cuotas`. */
export function lineasEtiquetaCuotaDescPromo(cuotaEtiqueta: string | null): {
  linea1: string;
  linea2: string;
} {
  const t = (cuotaEtiqueta ?? "").trim().toLocaleUpperCase("es-AR");
  if (!t) return { linea1: "", linea2: "" };
  const sep = t.search(/\s+/);
  if (sep < 0) return { linea1: t, linea2: "" };
  return { linea1: t.slice(0, sep), linea2: t.slice(sep).trim() };
}

/** Cuotas distintas de un medio, según las promos que lo usan. */
export function cuotasDeMedioPagoDescPromo(
  filas: readonly DescPromoFila[],
  pagoId: string
): DescPromoFormaPagoRef[] {
  if (!pagoId) return [];
  const vistos = new Map<string, DescPromoFormaPagoRef>();
  for (const fila of filas) {
    for (const fp of fila.formasPago) {
      if (fp.pagoId !== pagoId || !fp.cuotaId) continue;
      if (!vistos.has(fp.cuotaId)) vistos.set(fp.cuotaId, fp);
    }
  }
  return [...vistos.values()].sort((a, b) => {
    const la = lineasEtiquetaCuotaDescPromo(a.cuotaEtiqueta);
    const lb = lineasEtiquetaCuotaDescPromo(b.cuotaEtiqueta);
    const na = Number.parseInt(la.linea1, 10);
    const nb = Number.parseInt(lb.linea1, 10);
    const aNum = Number.isFinite(na);
    const bNum = Number.isFinite(nb);
    if (aNum && bNum && na !== nb) return na - nb;
    if (aNum !== bNum) return aNum ? -1 : 1;
    return (a.cuotaEtiqueta ?? "").localeCompare(b.cuotaEtiqueta ?? "", "es");
  });
}

/** Cuotas del catálogo de la forma, más las que solo aparecen en una promo. */
export function cuotasParaElegirDescPromo(
  filas: readonly DescPromoFila[],
  catalogo: readonly CuotaCatalogoDescPromo[],
  pagoId: string
): { cuotaId: string; cuotas: string }[] {
  if (!pagoId) return [];
  const mapa = new Map<string, { cuotaId: string; cuotas: string; numero: number }>();
  for (const cuota of catalogo) {
    if (cuota.pagoId !== pagoId) continue;
    mapa.set(cuota.cuotaId, {
      cuotaId: cuota.cuotaId,
      cuotas: cuota.cuotas,
      numero: cuota.numero ?? 0,
    });
  }
  for (const cuota of cuotasDeMedioPagoDescPromo(filas, pagoId)) {
    if (!cuota.cuotaId || mapa.has(cuota.cuotaId)) continue;
    mapa.set(cuota.cuotaId, {
      cuotaId: cuota.cuotaId,
      cuotas: cuota.cuotaEtiqueta ?? "",
      numero: 1000,
    });
  }
  return [...mapa.values()]
    .sort((a, b) => a.numero - b.numero || a.cuotas.localeCompare(b.cuotas, "es"))
    .map(({ cuotaId, cuotas }) => ({ cuotaId, cuotas }));
}

/** Promos que aplican a esa forma y cuota. Vacío si la cuota no tiene descuento. */
export function firmaDescCuota(
  filas: readonly DescPromoFila[],
  pagoId: string,
  cuotaId: string
): string {
  return filtrarPromosDescPromoFactura(filas, pagoId, cuotaId)
    .map((fila) => fila.id)
    .sort()
    .join("|");
}

export function columnasFormaPagoDescPromo(
  filas: readonly DescPromoFila[]
): DescPromoFormaPagoColumna[] {
  const porPar = new Map<string, DescPromoFormaPagoColumna>();
  for (const fila of filas) {
    for (const fp of fila.formasPago) {
      const clave = claveFormaPagoCuotaDescPromo(fp.pagoId, fp.cuotaId);
      const actual = porPar.get(clave);
      if (actual) {
        if (!actual.promos.some((p) => p.id === fila.id)) {
          actual.promos.push(fila);
        }
      } else {
        porPar.set(clave, {
          pagoId: fp.pagoId,
          cuotaId: fp.cuotaId,
          nombre: fp.nombre,
          etiqueta: etiquetaFormaPagoCuotaDescPromo(fp),
          promos: [fila],
        });
      }
    }
  }
  return [...porPar.values()]
    .map((col) => ({
      ...col,
      promos: col.promos.slice().sort((a, b) => a.prioridad - b.prioridad),
    }))
    .sort((a, b) => a.etiqueta.localeCompare(b.etiqueta, "es"));
}

export type GrupoDescPromoPorPct = {
  descuento: number;
  promos: DescPromoFila[];
};

/** Agrupa reglas por % (mayor primero; dentro, mayor prioridad = número menor). */
export function gruposPorPctDescPromo(
  filas: readonly DescPromoFila[]
): GrupoDescPromoPorPct[] {
  const ordenadas = filas
    .slice()
    .sort(
      (a, b) =>
        b.descuento - a.descuento ||
        a.prioridad - b.prioridad ||
        a.nombre.localeCompare(b.nombre, "es")
    );
  const porPct = new Map<number, DescPromoFila[]>();
  for (const fila of ordenadas) {
    const actual = porPct.get(fila.descuento);
    if (actual) actual.push(fila);
    else porPct.set(fila.descuento, [fila]);
  }
  return [...porPct.entries()].map(([descuento, promos]) => ({
    descuento,
    promos,
  }));
}

export function claveAlcanceGrupoDescPromo(fila: DescPromoFila): string {
  const modo = fila.modoAlcance;
  const ejes = fila.configs
    .map((cfg) => `${cfg.idMarca ?? ""}:${cfg.idRubro ?? ""}`)
    .sort()
    .join(",");
  const items = fila.items
    .map((item) => item.codTienda)
    .slice()
    .sort()
    .join(",");
  return `${modo}:${ejes}|${items}`;
}

export type GrupoDescPromoPorAlcance = {
  clave: string;
  etiqueta: string;
  promos: DescPromoFila[];
};

/** Agrupa reglas por rubro / ítems (etiqueta de alcance). */
export function gruposPorAlcanceDescPromo(
  filas: readonly DescPromoFila[]
): GrupoDescPromoPorAlcance[] {
  const porClave = new Map<string, GrupoDescPromoPorAlcance>();
  const ordenadas = filas
    .slice()
    .sort(
      (a, b) =>
        etiquetaAlcanceCondicion(a).localeCompare(etiquetaAlcanceCondicion(b), "es") ||
        a.prioridad - b.prioridad
    );
  for (const fila of ordenadas) {
    const clave = claveAlcanceGrupoDescPromo(fila);
    const actual = porClave.get(clave);
    if (actual) {
      actual.promos.push(fila);
    } else {
      porClave.set(clave, {
        clave,
        etiqueta: etiquetaAlcanceCondicion(fila),
        promos: [fila],
      });
    }
  }
  return [...porClave.values()];
}

/** Mayor % primero; empate: mayor prioridad (número menor), luego nombre. */
export function ordenarPromosPorDescFactura(
  filas: readonly DescPromoFila[]
): DescPromoFila[] {
  return filas.slice().sort(
    (a, b) =>
      b.descuento - a.descuento ||
      a.prioridad - b.prioridad ||
      a.nombre.localeCompare(b.nombre, "es")
  );
}

/** Ítems que entran por lista. EXCLUYE deja esos códigos afuera, así que no es un desc. especial del ítem. */
export function esDescPromoEspecial(
  promo: Pick<DescPromoFila, "modoAlcance" | "configs" | "items">
): boolean {
  return promo.modoAlcance === "INCLUYE" && promo.configs.length === 0 && promo.items.length > 0;
}

export type ItemDescPromoEspecialFactura = {
  item: DescPromoItemRef;
  promos: DescPromoFila[];
};

/** Ítems únicos de promos alcance ITEMS (DESC. ESPECIAL), con sus promos. */
export function agruparItemsDescPromoEspeciales(
  filas: readonly DescPromoFila[]
): ItemDescPromoEspecialFactura[] {
  const porCodigo = new Map<string, ItemDescPromoEspecialFactura>();
  for (const fila of filas) {
    if (!esDescPromoEspecial(fila)) continue;
    for (const item of fila.items) {
      if (!itemDescPromoAplica(fila, item)) continue;
      const actual = porCodigo.get(item.codTienda);
      if (actual) {
        if (!actual.promos.some((promo) => promo.id === fila.id)) {
          actual.promos.push(fila);
        }
      } else {
        porCodigo.set(item.codTienda, { item, promos: [fila] });
      }
    }
  }
  for (const grupo of porCodigo.values()) {
    grupo.promos = ordenarPromosPorDescFactura(grupo.promos);
  }
  return [...porCodigo.values()].sort((a, b) =>
    (a.item.descripcion || a.item.codTienda).localeCompare(
      b.item.descripcion || b.item.codTienda,
      "es"
    )
  );
}

export function filtrarItemsDescPromoEspeciales(
  items: readonly ItemDescPromoEspecialFactura[],
  filtros: { idMarca: string; idRubro: string; codTienda: string }
): ItemDescPromoEspecialFactura[] {
  return items.filter((fila) => {
    if (filtros.idMarca && fila.item.idMarca !== filtros.idMarca) return false;
    if (filtros.idRubro && fila.item.idRubro !== filtros.idRubro) return false;
    if (filtros.codTienda && fila.item.codTienda !== filtros.codTienda) {
      return false;
    }
    return true;
  });
}

export function filtrarPromosDescPromoFactura(
  filas: readonly DescPromoFila[],
  pagoId: string,
  cuotaId?: string
): DescPromoFila[] {
  if (!pagoId) return [];
  return filas.filter((fila) =>
    fila.formasPago.some((fp) => {
      if (fp.pagoId !== pagoId) return false;
      if (!cuotaId) return true;
      return fp.cuotaId === cuotaId || fp.cuotaId == null;
    })
  );
}
