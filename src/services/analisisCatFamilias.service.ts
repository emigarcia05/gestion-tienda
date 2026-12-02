import { prisma } from "@/lib/prisma";
import {
  encontrarIdListaGeneralPxListas,
  resolverCategoriaMargenPxListas,
} from "@/lib/pxListasPreciosCategoria";
import { listarFinAnaMcCategorias } from "@/services/finAnaMcCategorias.service";

const FAMILIA_CON_LISTA = { prodTiendas: { some: { habilitado: true } } } as const;

export type RubroAnalisisCat = { id: string; nombre: string };
export type SubrubroAnalisisCat = { id: string; nombre: string };
export type CalidadAnalisisCat = { id: string; nombre: string; orden: number };
export type FamiliaPrioridadAnalisisCat = {
  id: string;
  marcaNombre: string;
  familiaNombre: string;
  orden: number;
  /** Promedio ponderado por litros (u otra unidad) de la lista 1 - GENERAL. `null` si no hay datos. */
  porcUtilidadPromedio: number | null;
  /** Nombre de `fin_ana_mc_cat` para ese promedio. Vacío si no cae en un rango. */
  categoriaMc: string;
};

export type MuestraPorcPresentacion = {
  unidadMedidaId: string;
  presentacionId: string;
  volumen: number;
  porcUtilidad: number;
};

/**
 * PORC. UTILIDAD promedio de una familia.
 * Cada presentación aporta una sola vez: el promedio de sus ítems, pesado por `presentacion_numerica`.
 * Si hay más de una unidad, se usa la de mayor volumen total.
 */
export function porcUtilidadPonderadaPorPresentacion(
  muestras: MuestraPorcPresentacion[],
): number | null {
  const porUnidad = new Map<string, Map<string, { volumen: number; porcs: number[] }>>();
  for (const muestra of muestras) {
    if (!(muestra.volumen > 0) || !Number.isFinite(muestra.porcUtilidad)) continue;
    let grupos = porUnidad.get(muestra.unidadMedidaId);
    if (!grupos) {
      grupos = new Map();
      porUnidad.set(muestra.unidadMedidaId, grupos);
    }
    const grupo = grupos.get(muestra.presentacionId) ?? {
      volumen: muestra.volumen,
      porcs: [],
    };
    grupo.volumen = muestra.volumen;
    grupo.porcs.push(muestra.porcUtilidad);
    grupos.set(muestra.presentacionId, grupo);
  }

  let elegidos: Map<string, { volumen: number; porcs: number[] }> | null = null;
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

  let numerador = 0;
  for (const grupo of elegidos.values()) {
    const promedio = grupo.porcs.reduce((suma, valor) => suma + valor, 0) / grupo.porcs.length;
    numerador += grupo.volumen * promedio;
  }
  return Math.round((numerador / mayorVolumen) * 100) / 100;
}
export type PresentacionFamiliaAnalisisCat = {
  id: string;
  texto: string;
};
export type ItemFamiliaPresentacion = {
  codTienda: string;
  descripcion: string;
};

export type DireccionPrioridadFamiliaAnalisis = "subir" | "bajar";

export type CombinacionAnalisisCat = {
  id: string;
  rubro: RubroAnalisisCat;
  subrubro: SubrubroAnalisisCat;
  calidad: CalidadAnalisisCat;
};

export async function listarCombinacionesAnalisisCat(): Promise<CombinacionAnalisisCat[]> {
  const filas = await prisma.analisisCatCombinacion.findMany({
    orderBy: [
      { rubro: { nombre: "asc" } },
      { subRubro: { nombre: "asc" } },
      { calidad: { orden: "asc" } },
    ],
    select: {
      id: true,
      rubro: { select: { id: true, nombre: true } },
      subRubro: { select: { id: true, nombre: true } },
      calidad: { select: { id: true, nombre: true, orden: true } },
    },
  });
  return filas.map((f) => ({
    id: f.id,
    rubro: f.rubro,
    subrubro: f.subRubro,
    calidad: f.calidad,
  }));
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

export async function crearCombinacionAnalisisCat(input: {
  rubroId: string;
  subrubroId: string;
  calidadId: string;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const subrubro = await prisma.prodSubRubro.findFirst({
    where: { id: input.subrubroId, idRubro: input.rubroId },
    select: { id: true },
  });
  if (!subrubro) return { ok: false, error: "Ese subrubro no pertenece al rubro." };
  const calidad = await prisma.prodCalidad.findUnique({
    where: { id: input.calidadId },
    select: { id: true },
  });
  if (!calidad) return { ok: false, error: "La calidad no existe." };
  const ya = await prisma.analisisCatCombinacion.findFirst({
    where: {
      idRubro: input.rubroId,
      idSubRubro: input.subrubroId,
      idCalidad: input.calidadId,
    },
    select: { id: true },
  });
  if (ya) return { ok: false, error: "Esa combinación ya existe." };
  await prisma.analisisCatCombinacion.create({
    data: {
      idRubro: input.rubroId,
      idSubRubro: input.subrubroId,
      idCalidad: input.calidadId,
    },
  });
  return { ok: true };
}

export async function editarCombinacionAnalisisCat(input: {
  id: string;
  rubroId: string;
  subrubroId: string;
  calidadId: string;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const actual = await prisma.analisisCatCombinacion.findUnique({
    where: { id: input.id },
    select: { id: true, idRubro: true, idSubRubro: true, idCalidad: true },
  });
  if (!actual) return { ok: false, error: "La combinación no existe." };

  const subrubro = await prisma.prodSubRubro.findFirst({
    where: { id: input.subrubroId, idRubro: input.rubroId },
    select: { id: true },
  });
  if (!subrubro) return { ok: false, error: "Ese subrubro no pertenece al rubro." };
  const calidad = await prisma.prodCalidad.findUnique({
    where: { id: input.calidadId },
    select: { id: true },
  });
  if (!calidad) return { ok: false, error: "La calidad no existe." };

  const misma =
    actual.idRubro === input.rubroId &&
    actual.idSubRubro === input.subrubroId &&
    actual.idCalidad === input.calidadId;
  if (misma) return { ok: true };

  const ya = await prisma.analisisCatCombinacion.findFirst({
    where: {
      id: { not: actual.id },
      idRubro: input.rubroId,
      idSubRubro: input.subrubroId,
      idCalidad: input.calidadId,
    },
    select: { id: true },
  });
  if (ya) return { ok: false, error: "Esa combinación ya existe." };

  const dondeFamilias = {
    idRubro: actual.idRubro,
    idSubRubro: actual.idSubRubro,
    idCalidad: actual.idCalidad,
  };
  if (actual.idRubro === input.rubroId && actual.idSubRubro === input.subrubroId) {
    const ocupadas = await prisma.prodFamilia.count({
      where: {
        idRubro: input.rubroId,
        idSubRubro: input.subrubroId,
        idCalidad: input.calidadId,
      },
    });
    if (ocupadas > 0) return { ok: false, error: "Ya hay familias en esa calidad." };
    await prisma.prodFamilia.updateMany({
      where: dondeFamilias,
      data: { idCalidad: input.calidadId },
    });
  } else {
    await prisma.prodFamilia.updateMany({
      where: dondeFamilias,
      data: { idCalidad: null, ordenPrioridad: null },
    });
  }

  await prisma.analisisCatCombinacion.update({
    where: { id: actual.id },
    data: {
      idRubro: input.rubroId,
      idSubRubro: input.subrubroId,
      idCalidad: input.calidadId,
    },
  });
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
  const [porcs, categoriasMc] = await Promise.all([
    porcUtilidadPromedioPorFamilia(filas.map((fila) => fila.id)),
    listarFinAnaMcCategorias(),
  ]);
  return filas.map((fila, index) => {
    const porcUtilidadPromedio = porcs.get(fila.id) ?? null;
    return {
      id: fila.id,
      marcaNombre: fila.marca.nombre,
      familiaNombre: fila.familiaNombre,
      orden: fila.ordenPrioridad ?? index + 1,
      porcUtilidadPromedio,
      categoriaMc: resolverCategoriaMargenPxListas(porcUtilidadPromedio, categoriasMc),
    };
  });
}

async function porcUtilidadPromedioPorFamilia(
  familiaIds: string[],
): Promise<Map<string, number | null>> {
  const salida = new Map<string, number | null>();
  for (const id of familiaIds) salida.set(id, null);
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
        select: { id: true, unidadMedidaId: true, presentacionNumerica: true },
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

  const muestrasPorFamilia = new Map<string, MuestraPorcPresentacion[]>();
  for (const item of items) {
    const presentacion = item.presentacion;
    const porc = porcPorCodigo.get(item.codTienda);
    if (!item.familiaId || !presentacion || porc == null) continue;
    const lista = muestrasPorFamilia.get(item.familiaId) ?? [];
    lista.push({
      unidadMedidaId: presentacion.unidadMedidaId,
      presentacionId: presentacion.id,
      volumen: Number(presentacion.presentacionNumerica),
      porcUtilidad: porc,
    });
    muestrasPorFamilia.set(item.familiaId, lista);
  }

  for (const id of familiaIds) {
    salida.set(id, porcUtilidadPonderadaPorPresentacion(muestrasPorFamilia.get(id) ?? []));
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

  const max = await prisma.prodFamilia.aggregate({
    where: {
      idRubro: input.rubroId,
      idSubRubro: input.subrubroId,
      idCalidad: input.calidadId,
    },
    _max: { ordenPrioridad: true },
  });
  await prisma.prodFamilia.update({
    where: { id: familia.id },
    data: {
      idCalidad: input.calidadId,
      ordenPrioridad: (max._max.ordenPrioridad ?? 0) + 1,
    },
  });
  return { ok: true };
}

async function recompactarOrden(rubroId: string, subrubroId: string, calidadId: string) {
  const filas = await prisma.prodFamilia.findMany({
    where: { idRubro: rubroId, idSubRubro: subrubroId, idCalidad: calidadId },
    orderBy: [{ ordenPrioridad: "asc" }, { familiaNombre: "asc" }],
    select: { id: true },
  });
  for (let i = 0; i < filas.length; i++) {
    await prisma.prodFamilia.update({
      where: { id: filas[i].id },
      data: { ordenPrioridad: i + 1 },
    });
  }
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
  const { idRubro, idSubRubro, idCalidad } = familia;
  await prisma.prodFamilia.update({
    where: { id: familia.id },
    data: { idCalidad: null, ordenPrioridad: null },
  });
  await recompactarOrden(idRubro, idSubRubro, idCalidad);
  return { ok: true };
}

export async function moverFamiliaCalidadAnalisisCat(
  familiaId: string,
  direccion: DireccionPrioridadFamiliaAnalisis,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const familia = await prisma.prodFamilia.findUnique({
    where: { id: familiaId },
    select: { id: true, idRubro: true, idSubRubro: true, idCalidad: true },
  });
  if (!familia?.idCalidad || !familia.idSubRubro) {
    return { ok: false, error: "La familia no está en una prioridad." };
  }
  const lista = await prisma.prodFamilia.findMany({
    where: {
      idRubro: familia.idRubro,
      idSubRubro: familia.idSubRubro,
      idCalidad: familia.idCalidad,
    },
    orderBy: [{ ordenPrioridad: "asc" }, { familiaNombre: "asc" }],
    select: { id: true, ordenPrioridad: true },
  });
  const idx = lista.findIndex((f) => f.id === familia.id);
  const destino = direccion === "subir" ? idx - 1 : idx + 1;
  if (idx < 0 || destino < 0 || destino >= lista.length) return { ok: true };
  const actual = lista[idx];
  const vecina = lista[destino];
  await prisma.prodFamilia.update({
    where: { id: actual.id },
    data: { ordenPrioridad: vecina.ordenPrioridad },
  });
  await prisma.prodFamilia.update({
    where: { id: vecina.id },
    data: { ordenPrioridad: actual.ordenPrioridad },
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
