import { prisma } from "@/lib/prisma";

const FAMILIA_CON_LISTA = { prodTiendas: { some: { habilitado: true } } } as const;

export type RubroAnalisisCat = { id: string; nombre: string };
export type SubrubroAnalisisCat = { id: string; nombre: string };
export type CalidadAnalisisCat = { id: string; nombre: string; orden: number };
export type FamiliaPrioridadAnalisisCat = {
  id: string;
  familiaNombre: string;
  orden: number;
};
export type PresentacionFamiliaAnalisisCat = {
  id: string;
  texto: string;
};
export type ItemFamiliaPresentacion = {
  codTienda: string;
  descripcion: string;
};

export type DireccionPrioridadFamiliaAnalisis = "subir" | "bajar";

export async function listarRubrosAnalisisCat(): Promise<RubroAnalisisCat[]> {
  return prisma.prodRubro.findMany({
    where: { familias: { some: FAMILIA_CON_LISTA } },
    orderBy: { nombre: "asc" },
    select: { id: true, nombre: true },
  });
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
    select: { id: true, familiaNombre: true, ordenPrioridad: true },
  });
  return filas.map((f, index) => ({
    id: f.id,
    familiaNombre: f.familiaNombre,
    orden: f.ordenPrioridad ?? index + 1,
  }));
}

export async function listarFamiliasDisponiblesAnalisisCat(
  rubroId: string,
  subrubroId: string,
): Promise<{ id: string; familiaNombre: string }[]> {
  return prisma.prodFamilia.findMany({
    where: {
      idRubro: rubroId,
      idSubRubro: subrubroId,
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
  const familia = await prisma.prodFamilia.findFirst({
    where: {
      id: input.familiaId,
      idRubro: input.rubroId,
      idSubRubro: input.subrubroId,
      ...FAMILIA_CON_LISTA,
    },
    select: { id: true, idCalidad: true },
  });
  if (!familia) return { ok: false, error: "La familia no está en ese rubro y subrubro." };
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
