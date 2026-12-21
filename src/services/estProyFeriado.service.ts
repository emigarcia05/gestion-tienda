import type { AperturaFeriadoProyeccion as AperturaPrisma } from "@prisma/client";
import type {
  AperturaFeriadoProyeccion,
  FeriadoProyeccion,
} from "@/lib/estProyeccionCalendario";
import { isoYmdFromPrismaDateOnly, prismaDateOnlyFromIsoYmd } from "@/lib/fechaArgentina";
import { prisma } from "@/lib/prisma";
import type {
  CrearEstProyFeriadoInput,
  EditarEstProyFeriadoInput,
} from "@/lib/validations/estProyFeriado";
import type { ServiceResult } from "@/types/service.types";

function aperturaDesdePrisma(valor: AperturaPrisma): AperturaFeriadoProyeccion {
  return valor === "MEDIO_DIA" ? "medio_dia" : "cerrado";
}

function aperturaHaciaPrisma(valor: AperturaFeriadoProyeccion): AperturaPrisma {
  return valor === "medio_dia" ? "MEDIO_DIA" : "CERRADO";
}

function mapFila(row: {
  id: string;
  fecha: Date;
  nombre: string;
  apertura: AperturaPrisma;
}): FeriadoProyeccion {
  return {
    id: row.id,
    fechaIso: isoYmdFromPrismaDateOnly(row.fecha),
    nombre: row.nombre,
    apertura: aperturaDesdePrisma(row.apertura),
  };
}

function mapDbError(error: unknown, fallback: string): string {
  if (
    error &&
    typeof error === "object" &&
    "code" in error &&
    typeof (error as { code?: unknown }).code === "string"
  ) {
    const code = (error as { code: string }).code;
    if (code === "P2002") return "Ya hay un feriado en esa fecha.";
    if (code === "P2025") return "Feriado no encontrado.";
  }
  return fallback;
}

export async function listarEstProyFeriados(): Promise<FeriadoProyeccion[]> {
  try {
    const rows = await prisma.estProyFeriado.findMany({
      orderBy: [{ fecha: "asc" }, { nombre: "asc" }],
      select: { id: true, fecha: true, nombre: true, apertura: true },
    });
    return rows.map(mapFila);
  } catch (e: unknown) {
    console.error("[estProyFeriado.service] listarEstProyFeriados:", e);
    return [];
  }
}

export async function crearEstProyFeriado(
  input: CrearEstProyFeriadoInput
): Promise<ServiceResult<FeriadoProyeccion>> {
  const fecha = prismaDateOnlyFromIsoYmd(input.fechaIso);
  if (!fecha) return { success: false, error: "La fecha no es válida." };
  try {
    const created = await prisma.estProyFeriado.create({
      data: {
        fecha,
        nombre: input.nombre,
        apertura: aperturaHaciaPrisma(input.apertura),
      },
      select: { id: true, fecha: true, nombre: true, apertura: true },
    });
    return { success: true, data: mapFila(created) };
  } catch (e: unknown) {
    console.error("[estProyFeriado.service] crearEstProyFeriado:", e);
    return { success: false, error: mapDbError(e, "No se pudo crear el feriado.") };
  }
}

export async function editarEstProyFeriado(
  input: EditarEstProyFeriadoInput
): Promise<ServiceResult<FeriadoProyeccion>> {
  const fecha = prismaDateOnlyFromIsoYmd(input.fechaIso);
  if (!fecha) return { success: false, error: "La fecha no es válida." };
  try {
    const updated = await prisma.estProyFeriado.update({
      where: { id: input.id },
      data: {
        fecha,
        nombre: input.nombre,
        apertura: aperturaHaciaPrisma(input.apertura),
      },
      select: { id: true, fecha: true, nombre: true, apertura: true },
    });
    return { success: true, data: mapFila(updated) };
  } catch (e: unknown) {
    console.error("[estProyFeriado.service] editarEstProyFeriado:", e);
    return { success: false, error: mapDbError(e, "No se pudo guardar el feriado.") };
  }
}

export async function eliminarEstProyFeriado(
  id: string
): Promise<ServiceResult<{ id: string }>> {
  try {
    await prisma.estProyFeriado.delete({ where: { id } });
    return { success: true, data: { id } };
  } catch (e: unknown) {
    console.error("[estProyFeriado.service] eliminarEstProyFeriado:", e);
    return { success: false, error: mapDbError(e, "No se pudo borrar el feriado.") };
  }
}
