import { prisma } from "@/lib/prisma";
import { textoCombinacionAnalisisCat } from "@/lib/analisisCatCombinacion";
import { filtroTexto } from "@/lib/busqueda";
import { esTerminacionProdLista, type TerminacionProdListaValor } from "@/lib/prodListaTerminacion";
import { idReferenciaPxCompetencia } from "@/lib/pxCompetencia";
import {
  encontrarIdListaGeneralPxListas,
  resolverCategoriaMargenPxListas,
} from "@/lib/pxListasPreciosCategoria";
import { listarFinAnaMcCategorias } from "@/services/finAnaMcCategorias.service";
import { mapPxVentaDeLista } from "@/services/prodTiendaPrecios.service";

const FAMILIA_CON_LISTA = { prodTiendas: { some: { habilitado: true } } } as const;

export type RubroAnalisisCat = { id: string; nombre: string };
export type SubrubroAnalisisCat = { id: string; nombre: string };
export type CalidadAnalisisCat = { id: string; nombre: string; orden: number };
export type ColorAnalisisCat = { id: string; nombre: string };
export type FamiliaPrioridadAnalisisCat = {
  id: string;
  marcaNombre: string;
  familiaNombre: string;
  orden: number;
  /** Número fijado a mano. `null` = la posición sale de M.C. PONDERADO. */
  prioridadEstrategica: number | null;
  /** Promedio ponderado por litros (u otra unidad) de la lista 1 - GENERAL. `null` si no hay datos. */
  porcUtilidadPromedio: number | null;
  /** Nombre de `fin_ana_mc_cat` para ese promedio. Vacío si no cae en un rango. */
  categoriaMc: string;
  /**
   * Mismo peso por volumen que `porcUtilidadPromedio`, en pesos:
   * (PORC. UTILIDAD / 100) × PX publicado de **1 - GENERAL**. `null` si no hay datos.
   */
  mcPonderado: number | null;
  /** Presentaciones que entran en el promedio de utilidad. `null` si no hay datos. */
  detallePorc: DetallePorcAnalisisCat | null;
  /** Presentaciones que entran en el M.C. ponderado. `null` si no hay datos. */
  detalleMc: DetalleMcAnalisisCat | null;
};

export type MuestraPorcPresentacion = {
  unidadMedidaId: string;
  presentacionId: string;
  presentacionTexto: string;
  volumen: number;
  porcUtilidad: number;
};

export type TerminoPorcAnalisisCat = {
  presentacionTexto: string;
  volumen: number;
  porcUtilidad: number;
};

export type DetallePorcAnalisisCat = {
  volumenTotal: number;
  terminos: TerminoPorcAnalisisCat[];
};

export type TerminoMcAnalisisCat = TerminoPorcAnalisisCat & {
  pxLista: number;
};

export type DetalleMcAnalisisCat = {
  volumenTotal: number;
  terminos: TerminoMcAnalisisCat[];
};

function ordenarTerminos<T extends TerminoPorcAnalisisCat>(terminos: T[]): T[] {
  return [...terminos].sort(
    (a, b) => b.volumen - a.volumen || a.presentacionTexto.localeCompare(b.presentacionTexto, "es"),
  );
}

/**
 * PORC. UTILIDAD promedio de una familia.
 * Cada presentación aporta una sola vez: el promedio de sus ítems, pesado por `presentacion_numerica`.
 * Si hay más de una unidad, se usa la de mayor volumen total.
 */
export function detallePorcUtilidadPonderada(
  muestras: MuestraPorcPresentacion[],
): { valor: number; detalle: DetallePorcAnalisisCat } | null {
  const porUnidad = new Map<
    string,
    Map<string, { texto: string; volumen: number; porcs: number[] }>
  >();
  for (const muestra of muestras) {
    if (!(muestra.volumen > 0) || !Number.isFinite(muestra.porcUtilidad)) continue;
    let grupos = porUnidad.get(muestra.unidadMedidaId);
    if (!grupos) {
      grupos = new Map();
      porUnidad.set(muestra.unidadMedidaId, grupos);
    }
    const grupo = grupos.get(muestra.presentacionId) ?? {
      texto: muestra.presentacionTexto,
      volumen: muestra.volumen,
      porcs: [],
    };
    grupo.volumen = muestra.volumen;
    grupo.porcs.push(muestra.porcUtilidad);
    grupos.set(muestra.presentacionId, grupo);
  }

  let elegidos: Map<string, { texto: string; volumen: number; porcs: number[] }> | null = null;
  let mayorVolumen = 0;
  for (const grupos of porUnidad.values()) {
    let volumen = 0;
    for (const grupo of grupos.values()) volumen += grupo.volumen;
    if (volumen > mayorVolumen) {
      mayorVolumen = volumen;
      elegidos = grupos;
    }
  }
  if (!elegidos || mayorVolumen <= 0) return null;

  const terminos: TerminoPorcAnalisisCat[] = [];
  let numerador = 0;
  for (const grupo of elegidos.values()) {
    const promedio = grupo.porcs.reduce((suma, valor) => suma + valor, 0) / grupo.porcs.length;
    numerador += grupo.volumen * promedio;
    terminos.push({
      presentacionTexto: grupo.texto,
      volumen: grupo.volumen,
      porcUtilidad: promedio,
    });
  }
  return {
    valor: Math.round((numerador / mayorVolumen) * 100) / 100,
    detalle: { volumenTotal: mayorVolumen, terminos: ordenarTerminos(terminos) },
  };
}

export function porcUtilidadPonderadaPorPresentacion(
  muestras: MuestraPorcPresentacion[],
): number | null {
  return detallePorcUtilidadPonderada(muestras)?.valor ?? null;
}

export type MuestraMcPresentacion = MuestraPorcPresentacion & {
  pxLista: number;
};

/**
 * M.C. PONDERADO de una familia.
 * Misma presentación y el mismo peso por volumen que el PORC. UTILIDAD.
 * El valor de cada presentación es su PORC. UTILIDAD promedio × el PX promedio de **1 - GENERAL**.
 */
export function detalleMcPonderado(
  muestras: MuestraMcPresentacion[],
): { valor: number; detalle: DetalleMcAnalisisCat } | null {
  const porUnidad = new Map<
    string,
    Map<string, { texto: string; volumen: number; porcs: number[]; pxs: number[] }>
  >();
  for (const muestra of muestras) {
    if (!(muestra.volumen > 0) || !Number.isFinite(muestra.porcUtilidad)) continue;
    if (!(muestra.pxLista > 0) || !Number.isFinite(muestra.pxLista)) continue;
    let grupos = porUnidad.get(muestra.unidadMedidaId);
    if (!grupos) {
      grupos = new Map();
      porUnidad.set(muestra.unidadMedidaId, grupos);
    }
    const grupo = grupos.get(muestra.presentacionId) ?? {
      texto: muestra.presentacionTexto,
      volumen: muestra.volumen,
      porcs: [],
      pxs: [],
    };
    grupo.volumen = muestra.volumen;
    grupo.porcs.push(muestra.porcUtilidad);
    grupo.pxs.push(muestra.pxLista);
    grupos.set(muestra.presentacionId, grupo);
  }

  let elegidos: Map<
    string,
    { texto: string; volumen: number; porcs: number[]; pxs: number[] }
  > | null = null;
  let mayorVolumen = 0;
  for (const grupos of porUnidad.values()) {
    let volumen = 0;
    for (const grupo of grupos.values()) volumen += grupo.volumen;
    if (volumen > mayorVolumen) {
      mayorVolumen = volumen;
      elegidos = grupos;
    }
  }
  if (!elegidos || mayorVolumen <= 0) return null;

  const terminos: TerminoMcAnalisisCat[] = [];
  let numerador = 0;
  for (const grupo of elegidos.values()) {
    const porc = grupo.porcs.reduce((suma, valor) => suma + valor, 0) / grupo.porcs.length;
    const px = grupo.pxs.reduce((suma, valor) => suma + valor, 0) / grupo.pxs.length;
    numerador += grupo.volumen * (porc / 100) * px;
    terminos.push({
      presentacionTexto: grupo.texto,
      volumen: grupo.volumen,
      porcUtilidad: porc,
      pxLista: px,
    });
  }
  return {
    valor: Math.round((numerador / mayorVolumen) * 100) / 100,
    detalle: { volumenTotal: mayorVolumen, terminos: ordenarTerminos(terminos) },
  };
}

export function mcPonderadoPorPresentacion(muestras: MuestraMcPresentacion[]): number | null {
  return detalleMcPonderado(muestras)?.valor ?? null;
}
export type PresentacionFamiliaAnalisisCat = {
  id: string;
  texto: string;
};
export type ItemFamiliaPresentacion = {
  codTienda: string;
  descripcion: string;
};

type FamiliaOrdenable = {
  id: string;
  mcPonderado: number | null;
  prioridadEstrategica: number | null;
};

function compararPorMcPonderado(a: FamiliaOrdenable, b: FamiliaOrdenable): number {
  const ma = a.mcPonderado;
  const mb = b.mcPonderado;
  if (ma == null && mb == null) return a.id.localeCompare(b.id);
  if (ma == null) return 1;
  if (mb == null) return -1;
  if (mb !== ma) return mb - ma;
  return a.id.localeCompare(b.id);
}

/**
 * Posición de oferta: 1 = primera.
 * Quien tiene prioridad estratégica ocupa ese puesto. El resto llena los huecos
 * de mayor a menor M.C. PONDERADO.
 */
export function ordenarPorMcYPrioridadEstrategica<T extends FamiliaOrdenable>(
  filas: T[],
): (T & { orden: number })[] {
  const total = filas.length;
  if (total === 0) return [];
  const fijas = filas
    .filter((fila) => fila.prioridadEstrategica != null && fila.prioridadEstrategica >= 1)
    .sort(
      (a, b) =>
        (a.prioridadEstrategica ?? 0) - (b.prioridadEstrategica ?? 0) ||
        compararPorMcPonderado(a, b),
    );
  const libres = filas
    .filter((fila) => fila.prioridadEstrategica == null || fila.prioridadEstrategica < 1)
    .sort(compararPorMcPonderado);
  const puestos: (T | null)[] = Array.from({ length: total }, () => null);
  for (const fila of fijas) {
    let idx = Math.min(total, fila.prioridadEstrategica ?? 1) - 1;
    while (idx < total && puestos[idx] != null) idx += 1;
    if (idx >= total) idx = puestos.findIndex((puesto) => puesto == null);
    puestos[idx] = fila;
  }
  let cursor = 0;
  for (const fila of libres) {
    while (puestos[cursor] != null) cursor += 1;
    puestos[cursor] = fila;
  }
  return puestos
    .filter((fila): fila is T => fila != null)
    .map((fila, index) => ({ ...fila, orden: index + 1 }));
}

export type CombinacionAnalisisCat = {
  id: string;
  rubro: RubroAnalisisCat;
  subrubro: SubrubroAnalisisCat | null;
  color: ColorAnalisisCat | null;
  terminacion: TerminacionProdListaValor | null;
  calidad: CalidadAnalisisCat | null;
  /** Atributos elegidos, unidos por espacio. */
  texto: string;
  /** `codTienda:competenciaId` del ítem elegido. `null` si no hay uno marcado. */
  pxRefId: string | null;
  /** Ítems guardados como opción, en el orden en que se agregaron. */
  pxRefIds: string[];
};

export async function listarCombinacionesAnalisisCat(): Promise<CombinacionAnalisisCat[]> {
  const filas = await prisma.analisisCatCombinacion.findMany({
    orderBy: [{ rubro: { nombre: "asc" } }],
    select: {
      id: true,
      terminacion: true,
      codTiendaPxRef: true,
      competenciaIdPxRef: true,
      pxRefs: {
        orderBy: { createdAt: "asc" },
        select: { codTienda: true, competenciaId: true },
      },
      rubro: { select: { id: true, nombre: true } },
      subRubro: { select: { id: true, nombre: true } },
      color: { select: { id: true, nombre: true } },
      calidad: { select: { id: true, nombre: true, orden: true } },
    },
  });
  return filas
    .map((f) => {
      const pxRefId =
        f.codTiendaPxRef && f.competenciaIdPxRef
          ? idReferenciaPxCompetencia(f.codTiendaPxRef, f.competenciaIdPxRef)
          : null;
      const ids = f.pxRefs.map((ref) => idReferenciaPxCompetencia(ref.codTienda, ref.competenciaId));
      return {
        id: f.id,
        rubro: f.rubro,
        subrubro: f.subRubro,
        color: f.color,
        terminacion: f.terminacion,
        calidad: f.calidad,
        texto: textoCombinacionAnalisisCat({
          rubro: f.rubro.nombre,
          subrubro: f.subRubro?.nombre,
          color: f.color?.nombre,
          terminacion: f.terminacion,
          calidad: f.calidad?.nombre,
        }),
        pxRefId,
        pxRefIds: pxRefId && !ids.includes(pxRefId) ? [pxRefId, ...ids] : ids,
      };
    })
    .sort((a, b) => a.texto.localeCompare(b.texto, "es"));
}

export async function listarRubrosParaCombinacion(): Promise<RubroAnalisisCat[]> {
  return prisma.prodRubro.findMany({
    orderBy: { nombre: "asc" },
    select: { id: true, nombre: true },
  });
}

export async function listarSubrubrosParaCombinacion(
  rubroId: string,
): Promise<SubrubroAnalisisCat[]> {
  return prisma.prodSubRubro.findMany({
    where: { idRubro: rubroId },
    orderBy: { nombre: "asc" },
    select: { id: true, nombre: true },
  });
}

type AtributosCombinacion = {
  rubroId: string;
  subrubroId: string | null;
  colorId: string | null;
  terminacion: TerminacionProdListaValor | null;
  calidadId: string | null;
};

function textoVacio(valor: string | null | undefined): string | null {
  const texto = valor?.trim() ?? "";
  return texto.length > 0 ? texto : null;
}

function esIndiceDuplicado(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code: string }).code === "P2002"
  );
}

async function validarAtributosCombinacion(input: {
  rubroId: string;
  subrubroId?: string | null;
  colorId?: string | null;
  terminacion?: string | null;
  calidadId?: string | null;
}): Promise<{ ok: true; atributos: AtributosCombinacion } | { ok: false; error: string }> {
  const rubroId = input.rubroId.trim();
  const subrubroId = textoVacio(input.subrubroId);
  const colorId = textoVacio(input.colorId);
  const calidadId = textoVacio(input.calidadId);
  const terminacionTexto = textoVacio(input.terminacion);
  const rubro = await prisma.prodRubro.findUnique({
    where: { id: rubroId },
    select: { id: true },
  });
  if (!rubro) return { ok: false, error: "El rubro no existe." };
  if (subrubroId) {
    const subrubro = await prisma.prodSubRubro.findFirst({
      where: { id: subrubroId, idRubro: rubroId },
      select: { id: true },
    });
    if (!subrubro) return { ok: false, error: "Ese subrubro no pertenece al rubro." };
  }
  if (colorId) {
    const color = await prisma.prodColor.findUnique({
      where: { id: colorId },
      select: { id: true },
    });
    if (!color) return { ok: false, error: "El color no existe." };
  }
  if (calidadId) {
    const calidad = await prisma.prodCalidad.findUnique({
      where: { id: calidadId },
      select: { id: true },
    });
    if (!calidad) return { ok: false, error: "La calidad no existe." };
  }
  if (terminacionTexto && !esTerminacionProdLista(terminacionTexto)) {
    return { ok: false, error: "La terminación no existe." };
  }
  return {
    ok: true,
    atributos: {
      rubroId,
      subrubroId,
      colorId,
      terminacion: terminacionTexto && esTerminacionProdLista(terminacionTexto) ? terminacionTexto : null,
      calidadId,
    },
  };
}

async function combinacionDuplicada(
  atributos: AtributosCombinacion,
  exceptoId?: string,
): Promise<boolean> {
  const ya = await prisma.analisisCatCombinacion.findFirst({
    where: {
      ...(exceptoId ? { id: { not: exceptoId } } : {}),
      idRubro: atributos.rubroId,
      idSubRubro: atributos.subrubroId,
      idColor: atributos.colorId,
      terminacion: atributos.terminacion,
      idCalidad: atributos.calidadId,
    },
    select: { id: true },
  });
  return ya != null;
}

export async function crearCombinacionAnalisisCat(input: {
  rubroId: string;
  subrubroId?: string | null;
  colorId?: string | null;
  terminacion?: string | null;
  calidadId?: string | null;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const validos = await validarAtributosCombinacion(input);
  if (!validos.ok) return validos;
  if (await combinacionDuplicada(validos.atributos)) {
    return { ok: false, error: "Ya existe una comparación con esos atributos." };
  }
  const { rubroId, subrubroId, colorId, terminacion, calidadId } = validos.atributos;
  try {
    await prisma.analisisCatCombinacion.create({
      data: {
        idRubro: rubroId,
        idSubRubro: subrubroId,
        idColor: colorId,
        terminacion,
        idCalidad: calidadId,
      },
    });
  } catch (error) {
    if (esIndiceDuplicado(error)) {
      return { ok: false, error: "Ya existe una comparación con esos atributos." };
    }
    throw error;
  }
  return { ok: true };
}

async function presentacionesValidas(
  ids: readonly string[],
): Promise<{ ok: true; ids: string[] } | { ok: false; error: string }> {
  const unicos = [...new Set(ids)];
  if (unicos.length === 0) return { ok: true, ids: [] };
  const filas = await prisma.prodPresentacion.findMany({
    where: { id: { in: unicos } },
    select: { id: true },
  });
  if (filas.length !== unicos.length) return { ok: false, error: "La presentación no existe." };
  return { ok: true, ids: unicos };
}

async function reemplazarPresentacionesCombinacion(combinacionId: string, ids: readonly string[]) {
  if (ids.length === 0) {
    await prisma.analisisCatPresentacionCompra.deleteMany({ where: { combinacionId } });
    return;
  }
  await prisma.analisisCatPresentacionCompra.deleteMany({
    where: { combinacionId, presentacionId: { notIn: [...ids] } },
  });
  await prisma.analisisCatPresentacionCompra.createMany({
    data: ids.map((presentacionId) => ({ combinacionId, presentacionId })),
    skipDuplicates: true,
  });
}

export async function editarCombinacionAnalisisCat(input: {
  id: string;
  rubroId: string;
  subrubroId?: string | null;
  colorId?: string | null;
  terminacion?: string | null;
  calidadId?: string | null;
  presentacionIds?: string[];
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const actual = await prisma.analisisCatCombinacion.findUnique({
    where: { id: input.id },
    select: {
      id: true,
      idRubro: true,
      idSubRubro: true,
      idColor: true,
      terminacion: true,
      idCalidad: true,
    },
  });
  if (!actual) return { ok: false, error: "La combinación no existe." };

  const validos = await validarAtributosCombinacion({
    rubroId: input.rubroId,
    subrubroId: input.subrubroId === undefined ? actual.idSubRubro : input.subrubroId,
    colorId: input.colorId === undefined ? actual.idColor : input.colorId,
    terminacion: input.terminacion === undefined ? actual.terminacion : input.terminacion,
    calidadId: input.calidadId === undefined ? actual.idCalidad : input.calidadId,
  });
  if (!validos.ok) return validos;
  const presentaciones = input.presentacionIds === undefined
    ? null
    : await presentacionesValidas(input.presentacionIds);
  if (presentaciones && !presentaciones.ok) return presentaciones;

  const { rubroId, subrubroId, colorId, terminacion, calidadId } = validos.atributos;
  const misma =
    actual.idRubro === rubroId &&
    actual.idSubRubro === subrubroId &&
    actual.idColor === colorId &&
    actual.terminacion === terminacion &&
    actual.idCalidad === calidadId;
  if (misma) {
    if (presentaciones) await reemplazarPresentacionesCombinacion(actual.id, presentaciones.ids);
    return { ok: true };
  }
  if (await combinacionDuplicada(validos.atributos, actual.id)) {
    return { ok: false, error: "Ya existe una comparación con esos atributos." };
  }

  const mismaFamilia =
    actual.idRubro === rubroId &&
    actual.idSubRubro === subrubroId &&
    actual.idCalidad === calidadId;
  if (!mismaFamilia && actual.idSubRubro && actual.idCalidad && subrubroId && calidadId) {
    const dondeFamilias = {
      idRubro: actual.idRubro,
      idSubRubro: actual.idSubRubro,
      idCalidad: actual.idCalidad,
    };
    if (actual.idRubro === rubroId && actual.idSubRubro === subrubroId) {
      const ocupadas = await prisma.prodFamilia.count({
        where: { idRubro: rubroId, idSubRubro: subrubroId, idCalidad: calidadId },
      });
      if (ocupadas > 0) return { ok: false, error: "Ya hay familias en esa calidad." };
      await prisma.prodFamilia.updateMany({
        where: dondeFamilias,
        data: { idCalidad: calidadId },
      });
    } else {
      await prisma.prodFamilia.updateMany({
        where: dondeFamilias,
        data: { idCalidad: null, ordenPrioridad: null },
      });
    }
  } else if (!mismaFamilia && actual.idSubRubro && actual.idCalidad) {
    await prisma.prodFamilia.updateMany({
      where: {
        idRubro: actual.idRubro,
        idSubRubro: actual.idSubRubro,
        idCalidad: actual.idCalidad,
      },
      data: { idCalidad: null, ordenPrioridad: null },
    });
  }

  try {
    await prisma.analisisCatCombinacion.update({
      where: { id: actual.id },
      data: {
        idRubro: rubroId,
        idSubRubro: subrubroId,
        idColor: colorId,
        terminacion,
        idCalidad: calidadId,
      },
    });
  } catch (error) {
    if (esIndiceDuplicado(error)) {
      return { ok: false, error: "Ya existe una comparación con esos atributos." };
    }
    throw error;
  }
  if (presentaciones) await reemplazarPresentacionesCombinacion(actual.id, presentaciones.ids);
  return { ok: true };
}

export async function quitarCombinacionAnalisisCat(
  id: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const fila = await prisma.analisisCatCombinacion.findUnique({
    where: { id },
    select: { id: true },
  });
  if (!fila) return { ok: false, error: "La combinación no existe." };
  await prisma.analisisCatCombinacion.delete({ where: { id } });
  return { ok: true };
}

export async function listarSubrubrosAnalisisCat(rubroId: string): Promise<SubrubroAnalisisCat[]> {
  return prisma.prodSubRubro.findMany({
    where: { idRubro: rubroId, familias: { some: FAMILIA_CON_LISTA } },
    orderBy: { nombre: "asc" },
    select: { id: true, nombre: true },
  });
}

export async function listarCalidadesAnalisisCat(): Promise<CalidadAnalisisCat[]> {
  return prisma.prodCalidad.findMany({
    orderBy: { orden: "asc" },
    select: { id: true, nombre: true, orden: true },
  });
}

async function idListaGeneralAnalisisCat(): Promise<number | null> {
  const listas = await prisma.prodPropioListaPrecioNombre.findMany({
    select: { idLista: true, nombreLista: true },
  });
  return encontrarIdListaGeneralPxListas(listas);
}

export async function listarFamiliasPrioridadAnalisisCat(
  rubroId: string,
  subrubroId: string,
  calidadId: string,
): Promise<FamiliaPrioridadAnalisisCat[]> {
  const filas = await prisma.prodFamilia.findMany({
    where: {
      idRubro: rubroId,
      idSubRubro: subrubroId,
      idCalidad: calidadId,
      ...FAMILIA_CON_LISTA,
    },
    orderBy: [{ ordenPrioridad: "asc" }, { familiaNombre: "asc" }],
    select: {
      id: true,
      familiaNombre: true,
      ordenPrioridad: true,
      marca: { select: { nombre: true } },
    },
  });
  const [metricas, categoriasMc] = await Promise.all([
    metricasUtilidadPorFamilia(filas.map((fila) => fila.id)),
    listarFinAnaMcCategorias(),
  ]);
  const armadas = filas.map((fila) => {
    const metrica = metricas.get(fila.id);
    const porcUtilidadPromedio = metrica?.porcUtilidadPromedio ?? null;
    return {
      id: fila.id,
      marcaNombre: fila.marca.nombre,
      familiaNombre: fila.familiaNombre,
      prioridadEstrategica: fila.ordenPrioridad,
      porcUtilidadPromedio,
      categoriaMc: resolverCategoriaMargenPxListas(porcUtilidadPromedio, categoriasMc),
      mcPonderado: metrica?.mcPonderado ?? null,
      detallePorc: metrica?.detallePorc ?? null,
      detalleMc: metrica?.detalleMc ?? null,
    };
  });
  return ordenarPorMcYPrioridadEstrategica(armadas);
}

export type ItemProveedorDisponibleAnalisisCat = {
  /** `proveedores_prod_lista.cod_ext`. */
  id: string;
  /** Nombre completo. Lo usa el modal de alta. */
  proveedor: string;
  /** `proveedores.prefijo`. Vacío si no tiene. */
  proveedorPrefijo: string;
  marca: string;
  descripcion: string;
  /** `px_compra_final_sin_iva`. `null` si no hay costo. */
  costo: number | null;
};

/** Ítem ya asignado a la comparación. El precio se compara dentro de `presentacionId`. */
export type ItemCompraAnalisisCat = ItemProveedorDisponibleAnalisisCat & {
  /** `prod_presentaciones.id`. `null` = ítem anterior sin presentación. */
  presentacionId: string | null;
  presentacionTexto: string;
};

export type PresentacionAnalisisCat = { id: string; texto: string };

function costoListaProveedor(valor: unknown): number | null {
  if (valor == null) return null;
  const numero = Number(valor);
  if (!Number.isFinite(numero) || numero <= 0) return null;
  return numero;
}

function filaItemProveedor(item: {
  codExt: string;
  descripcionProveedor: string;
  marca: string | null;
  pxCompraFinalSinIva: unknown;
  proveedor: { nombre: string; prefijo: string | null };
}): ItemProveedorDisponibleAnalisisCat {
  return {
    id: item.codExt,
    proveedor: item.proveedor.nombre,
    proveedorPrefijo: item.proveedor.prefijo?.trim() ?? "",
    marca: item.marca?.trim() ?? "",
    descripcion: item.descripcionProveedor.trim(),
    costo: costoListaProveedor(item.pxCompraFinalSinIva),
  };
}

const SELECT_ITEM_PROVEEDOR = {
  codExt: true,
  descripcionProveedor: true,
  marca: true,
  pxCompraFinalSinIva: true,
  proveedor: { select: { nombre: true, prefijo: true } },
} as const;

/** Catálogo de `prod_presentaciones`, de menor volumen a mayor. Solo Comp. Para Compra. */
export async function listarPresentacionesAnalisisCatCompra(): Promise<PresentacionAnalisisCat[]> {
  const filas = await prisma.prodPresentacion.findMany({
    orderBy: [{ presentacionNumerica: "asc" }, { texto: "asc" }],
    select: { id: true, texto: true },
  });
  return filas.map((fila) => ({ id: fila.id, texto: fila.texto }));
}

export type PresentacionCompraDeCombinacion = PresentacionAnalisisCat & {
  combinacionId: string;
};

/** Presentaciones elegidas en EDITAR COMBINACIÓN, de menor volumen a mayor. */
export async function listarPresentacionesCompraPorCombinacion(): Promise<PresentacionCompraDeCombinacion[]> {
  const filas = await prisma.analisisCatPresentacionCompra.findMany({
    select: {
      combinacionId: true,
      presentacion: { select: { id: true, texto: true, presentacionNumerica: true } },
    },
  });
  const vistas = new Set<string>();
  const salida: (PresentacionCompraDeCombinacion & { numero: number })[] = [];
  for (const fila of filas) {
    if (!fila.presentacion) continue;
    const clave = `${fila.combinacionId}:${fila.presentacion.id}`;
    if (vistas.has(clave)) continue;
    vistas.add(clave);
    salida.push({
      combinacionId: fila.combinacionId,
      id: fila.presentacion.id,
      texto: fila.presentacion.texto,
      numero: Number(fila.presentacion.presentacionNumerica),
    });
  }
  salida.sort(
    (a, b) => a.numero - b.numero || a.texto.localeCompare(b.texto, "es"),
  );
  return salida.map((fila) => ({
    combinacionId: fila.combinacionId,
    id: fila.id,
    texto: fila.texto,
  }));
}

/** Ítems sueltos de `proveedores_prod_lista` asignados a la comparación, del costo más bajo al más alto. */
export async function listarColoresParaCombinacion(): Promise<ColorAnalisisCat[]> {
  return prisma.prodColor.findMany({
    orderBy: { nombre: "asc" },
    select: { id: true, nombre: true },
  });
}

export async function listarItemsCompraAnalisisCat(
  combinacionId: string,
): Promise<ItemCompraAnalisisCat[]> {
  const filas = await prisma.analisisCatItemCompra.findMany({
    where: { combinacionId },
    select: {
      presentacionId: true,
      presentacion: { select: { texto: true } },
      item: { select: SELECT_ITEM_PROVEEDOR },
    },
  });
  return filas
    .map((fila) => ({
      ...filaItemProveedor(fila.item),
      presentacionId: fila.presentacionId,
      presentacionTexto: fila.presentacion?.texto ?? "",
    }))
    .sort((a, b) => {
      if (a.costo == null && b.costo == null) return a.descripcion.localeCompare(b.descripcion, "es");
      if (a.costo == null) return 1;
      if (b.costo == null) return -1;
      return a.costo - b.costo || a.descripcion.localeCompare(b.descripcion, "es");
    });
}

export type FiltrosItemCompraAnalisisCat = {
  proveedores: { id: string; nombre: string }[];
  marcas: string[];
};

/** Proveedores con ítems habilitados y las marcas de texto de esa lista. */
export async function listarFiltrosItemCompraAnalisisCat(
  proveedorId?: string,
): Promise<FiltrosItemCompraAnalisisCat> {
  const [proveedores, marcasFilas] = await Promise.all([
    prisma.proveedor.findMany({
      where: { listaPrecios: { some: { habilitado: true } } },
      orderBy: { nombre: "asc" },
      select: { id: true, nombre: true },
    }),
    prisma.listaPrecioProveedor.findMany({
      where: {
        habilitado: true,
        marca: { not: null },
        ...(proveedorId ? { idProveedor: proveedorId } : {}),
      },
      distinct: ["marca"],
      orderBy: { marca: "asc" },
      select: { marca: true },
    }),
  ]);
  const marcas: string[] = [];
  const vistas = new Set<string>();
  for (const fila of marcasFilas) {
    const nombre = fila.marca?.trim() ?? "";
    const clave = nombre.toLocaleLowerCase("es");
    if (!nombre || vistas.has(clave)) continue;
    vistas.add(clave);
    marcas.push(nombre);
  }
  return { proveedores, marcas };
}
export async function buscarItemsProveedorAnalisisCat(
  combinacionId: string,
  q: string,
  proveedorId?: string,
  marca?: string,
): Promise<ItemProveedorDisponibleAnalisisCat[]> {
  const texto = q.trim();
  const marcaTexto = marca?.trim() ?? "";
  if (texto.length < 2 && !proveedorId && !marcaTexto) return [];
  const asignados = await prisma.analisisCatItemCompra.findMany({
    where: { combinacionId },
    select: { codExt: true },
  });
  const filas = await prisma.listaPrecioProveedor.findMany({
    where: {
      habilitado: true,
      codExt: { notIn: asignados.map((fila) => fila.codExt) },
      ...(proveedorId ? { idProveedor: proveedorId } : {}),
      ...(marcaTexto ? { marca: { equals: marcaTexto, mode: "insensitive" } } : {}),
      ...(texto.length >= 2
        ? filtroTexto(texto, ["descripcionProveedor", "marca", "codProdProveedor", "codExt"])
        : {}),
    },
    orderBy: { descripcionProveedor: "asc" },
    take: 40,
    select: SELECT_ITEM_PROVEEDOR,
  });
  return filas.map(filaItemProveedor);
}

export async function asignarItemCompraAnalisisCat(input: {
  combinacionId: string;
  codExt: string;
  presentacionId: string;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const combinacion = await prisma.analisisCatCombinacion.findUnique({
    where: { id: input.combinacionId },
    select: { id: true },
  });
  if (!combinacion) return { ok: false, error: "La comparación no existe." };
  const presentacion = await prisma.prodPresentacion.findUnique({
    where: { id: input.presentacionId },
    select: { id: true },
  });
  if (!presentacion) return { ok: false, error: "La presentación no existe." };
  const item = await prisma.listaPrecioProveedor.findFirst({
    where: { codExt: input.codExt, habilitado: true },
    select: { codExt: true },
  });
  if (!item) return { ok: false, error: "El ítem no está en la lista de proveedores." };
  const ya = await prisma.analisisCatItemCompra.findFirst({
    where: { combinacionId: combinacion.id, codExt: item.codExt },
    select: { id: true },
  });
  if (ya) return { ok: false, error: "Ese ítem ya está en la comparación." };
  await prisma.analisisCatItemCompra.create({
    data: {
      combinacionId: combinacion.id,
      codExt: item.codExt,
      presentacionId: presentacion.id,
    },
  });
  return { ok: true };
}

export async function quitarItemCompraAnalisisCat(input: {
  combinacionId: string;
  codExt: string;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const combinacion = await prisma.analisisCatCombinacion.findUnique({
    where: { id: input.combinacionId },
    select: { id: true },
  });
  if (!combinacion) return { ok: false, error: "La comparación no existe." };
  await prisma.analisisCatItemCompra.deleteMany({
    where: { combinacionId: combinacion.id, codExt: input.codExt },
  });
  return { ok: true };
}

async function validarPxRefCompra(input: {
  combinacionId: string;
  codTienda: string;
  competenciaId: string;
}): Promise<{ ok: true; combinacionId: string; codTienda: string; competenciaId: string } | { ok: false; error: string }> {
  const combinacion = await prisma.analisisCatCombinacion.findUnique({
    where: { id: input.combinacionId },
    select: { id: true },
  });
  if (!combinacion) return { ok: false, error: "La comparación no existe." };
  const producto = await prisma.prodPropio.findFirst({
    where: { codTienda: input.codTienda, compararCompetencia: true },
    select: { codTienda: true },
  });
  if (!producto) return { ok: false, error: "El producto no está en Px Competencia." };
  const competidor = await prisma.prodCompetencia.findUnique({
    where: { id: input.competenciaId },
    select: { id: true },
  });
  if (!competidor) return { ok: false, error: "El competidor no existe." };
  return {
    ok: true,
    combinacionId: combinacion.id,
    codTienda: producto.codTienda,
    competenciaId: competidor.id,
  };
}

async function marcarPxRefElegida(combinacionId: string, codTienda: string, competenciaId: string) {
  await prisma.analisisCatCombinacion.update({
    where: { id: combinacionId },
    data: { codTiendaPxRef: codTienda, competenciaIdPxRef: competenciaId },
  });
}

/** Suma el ítem a las referencias de la comparación y lo deja elegido. El precio se vuelve a leer. */
export async function guardarPxRefCompraAnalisisCat(input: {
  combinacionId: string;
  codTienda: string;
  competenciaId: string;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const valido = await validarPxRefCompra(input);
  if (!valido.ok) return valido;
  await prisma.analisisCatPxRef.upsert({
    where: {
      combinacionId_codTienda_competenciaId: {
        combinacionId: valido.combinacionId,
        codTienda: valido.codTienda,
        competenciaId: valido.competenciaId,
      },
    },
    create: {
      combinacionId: valido.combinacionId,
      codTienda: valido.codTienda,
      competenciaId: valido.competenciaId,
    },
    update: {},
  });
  await marcarPxRefElegida(valido.combinacionId, valido.codTienda, valido.competenciaId);
  return { ok: true };
}

/** Cambia cuál de las referencias guardadas fija el precio. No agrega ítems nuevos. */
export async function seleccionarPxRefCompraAnalisisCat(input: {
  combinacionId: string;
  codTienda: string;
  competenciaId: string;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const fila = await prisma.analisisCatPxRef.findUnique({
    where: {
      combinacionId_codTienda_competenciaId: {
        combinacionId: input.combinacionId,
        codTienda: input.codTienda,
        competenciaId: input.competenciaId,
      },
    },
    select: { id: true },
  });
  if (!fila) return { ok: false, error: "Ese ítem no está entre las referencias." };
  await marcarPxRefElegida(input.combinacionId, input.codTienda, input.competenciaId);
  return { ok: true };
}

/** Quita una referencia. Si era la elegida, pasa a la más antigua que quede. */
export async function quitarPxRefCompraAnalisisCat(input: {
  combinacionId: string;
  codTienda: string;
  competenciaId: string;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const fila = await prisma.analisisCatPxRef.findUnique({
    where: {
      combinacionId_codTienda_competenciaId: {
        combinacionId: input.combinacionId,
        codTienda: input.codTienda,
        competenciaId: input.competenciaId,
      },
    },
    select: { id: true },
  });
  if (!fila) return { ok: false, error: "Ese ítem no está entre las referencias." };
  const combinacion = await prisma.analisisCatCombinacion.findUnique({
    where: { id: input.combinacionId },
    select: { codTiendaPxRef: true, competenciaIdPxRef: true },
  });
  if (!combinacion) return { ok: false, error: "La comparación no existe." };
  await prisma.analisisCatPxRef.delete({ where: { id: fila.id } });
  const eraElegida =
    combinacion.codTiendaPxRef === input.codTienda &&
    combinacion.competenciaIdPxRef === input.competenciaId;
  if (!eraElegida) return { ok: true };
  const siguiente = await prisma.analisisCatPxRef.findFirst({
    where: { combinacionId: input.combinacionId },
    orderBy: { createdAt: "asc" },
    select: { codTienda: true, competenciaId: true },
  });
  await prisma.analisisCatCombinacion.update({
    where: { id: input.combinacionId },
    data: siguiente
      ? { codTiendaPxRef: siguiente.codTienda, competenciaIdPxRef: siguiente.competenciaId }
      : { codTiendaPxRef: null, competenciaIdPxRef: null },
  });
  return { ok: true };
}

/** Orden de oferta de cada familia, calculado por grupo (una comparación). */
export async function ordenEfectivoPorGrupo(
  grupos: readonly { id: string; prioridadEstrategica: number | null }[][],
): Promise<Map<string, number>> {
  const ids = grupos.flatMap((grupo) => grupo.map((fila) => fila.id));
  const metricas = await metricasUtilidadPorFamilia(ids);
  const mapa = new Map<string, number>();
  for (const grupo of grupos) {
    const ordenadas = ordenarPorMcYPrioridadEstrategica(
      grupo.map((fila) => ({
        id: fila.id,
        prioridadEstrategica: fila.prioridadEstrategica,
        mcPonderado: metricas.get(fila.id)?.mcPonderado ?? null,
      })),
    );
    for (const fila of ordenadas) mapa.set(fila.id, fila.orden);
  }
  return mapa;
}

async function metricasUtilidadPorFamilia(
  familiaIds: string[],
): Promise<
  Map<
    string,
    {
      porcUtilidadPromedio: number | null;
      mcPonderado: number | null;
      detallePorc: DetallePorcAnalisisCat | null;
      detalleMc: DetalleMcAnalisisCat | null;
    }
  >
> {
  const salida = new Map<
    string,
    {
      porcUtilidadPromedio: number | null;
      mcPonderado: number | null;
      detallePorc: DetallePorcAnalisisCat | null;
      detalleMc: DetalleMcAnalisisCat | null;
    }
  >();
  for (const id of familiaIds) {
    salida.set(id, {
      porcUtilidadPromedio: null,
      mcPonderado: null,
      detallePorc: null,
      detalleMc: null,
    });
  }
  if (familiaIds.length === 0) return salida;

  const idLista = await idListaGeneralAnalisisCat();
  if (idLista == null) return salida;

  const items = await prisma.prodPropio.findMany({
    where: {
      familiaId: { in: familiaIds },
      habilitado: true,
      idPresentacion: { not: null },
    },
    select: {
      familiaId: true,
      codTienda: true,
      presentacion: {
        select: { id: true, texto: true, unidadMedidaId: true, presentacionNumerica: true },
      },
    },
  });
  const codigos = items.map((item) => item.codTienda);
  const precios =
    codigos.length === 0
      ? []
      : await prisma.prodPropioListaPrecio.findMany({
          where: {
            idLista,
            codTienda: { in: codigos },
            porcUtilidad: { not: null },
          },
          select: { codTienda: true, porcUtilidad: true },
        });
  const porcPorCodigo = new Map<string, number>();
  for (const precio of precios) {
    if (precio.porcUtilidad == null) continue;
    porcPorCodigo.set(precio.codTienda, Number(precio.porcUtilidad));
  }
  const pxPorCodigo = await mapPxVentaDeLista(codigos, idLista);

  const muestrasPorcPorFamilia = new Map<string, MuestraPorcPresentacion[]>();
  const muestrasMcPorFamilia = new Map<string, MuestraMcPresentacion[]>();
  for (const item of items) {
    const presentacion = item.presentacion;
    const porc = porcPorCodigo.get(item.codTienda);
    if (!item.familiaId || !presentacion || porc == null) continue;
    const base: MuestraPorcPresentacion = {
      unidadMedidaId: presentacion.unidadMedidaId,
      presentacionId: presentacion.id,
      presentacionTexto: presentacion.texto,
      volumen: Number(presentacion.presentacionNumerica),
      porcUtilidad: porc,
    };
    const listaPorc = muestrasPorcPorFamilia.get(item.familiaId) ?? [];
    listaPorc.push(base);
    muestrasPorcPorFamilia.set(item.familiaId, listaPorc);
    const px = pxPorCodigo.get(item.codTienda);
    if (px == null) continue;
    const listaMc = muestrasMcPorFamilia.get(item.familiaId) ?? [];
    listaMc.push({ ...base, pxLista: px });
    muestrasMcPorFamilia.set(item.familiaId, listaMc);
  }

  for (const id of familiaIds) {
    const porc = detallePorcUtilidadPonderada(muestrasPorcPorFamilia.get(id) ?? []);
    const mc = detalleMcPonderado(muestrasMcPorFamilia.get(id) ?? []);
    salida.set(id, {
      porcUtilidadPromedio: porc?.valor ?? null,
      mcPonderado: mc?.valor ?? null,
      detallePorc: porc?.detalle ?? null,
      detalleMc: mc?.detalle ?? null,
    });
  }
  return salida;
}

export async function listarFamiliasDisponiblesAnalisisCat(
  rubroId: string,
  subrubroId: string,
): Promise<{ id: string; familiaNombre: string }[]> {
  const subrubro = await prisma.prodSubRubro.findFirst({
    where: { id: subrubroId, idRubro: rubroId },
    select: { id: true },
  });
  if (!subrubro) return [];
  return prisma.prodFamilia.findMany({
    where: {
      idRubro: rubroId,
      idSubRubro: subrubro.id,
      idCalidad: null,
      ...FAMILIA_CON_LISTA,
    },
    orderBy: { familiaNombre: "asc" },
    select: { id: true, familiaNombre: true },
  });
}

export async function asignarFamiliaCalidadAnalisisCat(input: {
  rubroId: string;
  subrubroId: string;
  calidadId: string;
  familiaId: string;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const subrubro = await prisma.prodSubRubro.findFirst({
    where: { id: input.subrubroId, idRubro: input.rubroId },
    select: { id: true },
  });
  if (!subrubro) {
    return { ok: false, error: "La familia no coincide con el rubro y el subrubro de la comparación." };
  }
  const familia = await prisma.prodFamilia.findFirst({
    where: {
      id: input.familiaId,
      idRubro: input.rubroId,
      idSubRubro: subrubro.id,
      ...FAMILIA_CON_LISTA,
    },
    select: { id: true, idCalidad: true },
  });
  if (!familia) {
    return { ok: false, error: "La familia no coincide con el rubro y el subrubro de la comparación." };
  }
  if (familia.idCalidad) return { ok: false, error: "La familia ya tiene una calidad." };

  const calidad = await prisma.prodCalidad.findUnique({
    where: { id: input.calidadId },
    select: { id: true },
  });
  if (!calidad) return { ok: false, error: "La calidad no existe." };

  await prisma.prodFamilia.update({
    where: { id: familia.id },
    data: {
      idCalidad: input.calidadId,
      ordenPrioridad: null,
    },
  });
  return { ok: true };
}

export async function quitarFamiliaCalidadAnalisisCat(
  familiaId: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const familia = await prisma.prodFamilia.findUnique({
    where: { id: familiaId },
    select: { id: true, idRubro: true, idSubRubro: true, idCalidad: true },
  });
  if (!familia?.idCalidad || !familia.idSubRubro) {
    return { ok: false, error: "La familia no está en una prioridad." };
  }
  await prisma.prodFamilia.update({
    where: { id: familia.id },
    data: { idCalidad: null, ordenPrioridad: null },
  });
  return { ok: true };
}

export async function fijarPrioridadEstrategicaAnalisisCat(input: {
  familiaId: string;
  prioridad: number | null;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const familia = await prisma.prodFamilia.findUnique({
    where: { id: input.familiaId },
    select: { id: true, idRubro: true, idSubRubro: true, idCalidad: true },
  });
  if (!familia?.idCalidad || !familia.idSubRubro) {
    return { ok: false, error: "La familia no está en una comparación." };
  }
  if (input.prioridad != null) {
    const hermanas = await prisma.prodFamilia.findMany({
      where: {
        idRubro: familia.idRubro,
        idSubRubro: familia.idSubRubro,
        idCalidad: familia.idCalidad,
      },
      select: { id: true, ordenPrioridad: true },
    });
    if (input.prioridad > hermanas.length) {
      return { ok: false, error: "La prioridad no puede superar la cantidad de familias." };
    }
    const ocupada = hermanas.some(
      (hermana) => hermana.id !== familia.id && hermana.ordenPrioridad === input.prioridad,
    );
    if (ocupada) return { ok: false, error: "Esa prioridad ya está fijada en otra familia." };
  }
  await prisma.prodFamilia.update({
    where: { id: familia.id },
    data: { ordenPrioridad: input.prioridad },
  });
  return { ok: true };
}

export async function listarPresentacionesFamiliaAnalisisCat(
  familiaId: string,
): Promise<PresentacionFamiliaAnalisisCat[]> {
  const items = await prisma.prodPropio.findMany({
    where: { familiaId, habilitado: true, idPresentacion: { not: null } },
    select: {
      presentacion: {
        select: { id: true, texto: true, presentacionNumerica: true },
      },
    },
  });
  const mapa = new Map<string, { id: string; texto: string; numero: number }>();
  for (const item of items) {
    const presentacion = item.presentacion;
    if (!presentacion) continue;
    mapa.set(presentacion.id, {
      id: presentacion.id,
      texto: presentacion.texto,
      numero: Number(presentacion.presentacionNumerica),
    });
  }
  return [...mapa.values()]
    .sort((a, b) => a.numero - b.numero || a.texto.localeCompare(b.texto, "es"))
    .map(({ id, texto }) => ({ id, texto }));
}

export async function listarItemsFamiliaPresentacion(
  familiaId: string,
  presentacionId: string,
): Promise<ItemFamiliaPresentacion[]> {
  const filas = await prisma.prodPropio.findMany({
    where: { familiaId, idPresentacion: presentacionId, habilitado: true },
    orderBy: { descripcionTienda: "asc" },
    select: { codTienda: true, descripcionTienda: true },
  });
  return filas.map((f) => ({
    codTienda: f.codTienda,
    descripcion: f.descripcionTienda?.trim() || f.codTienda,
  }));
}
