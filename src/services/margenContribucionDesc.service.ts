import { prisma } from "@/lib/prisma";
import type { GuardarDescuentoMargenContribucionInput, GuardarParticipacionMargenContribucionInput } from "@/lib/validations/margenContribucionDesc";
import type { ServiceResult } from "@/types";

/** `cobros_cx_fin.id` → DESC. % guardado; sin clave = 0. */
export type DescuentosMargenContribucionMap = Record<string, number>;

/** `cobros_cx_fin.id` → participación % del PROM. de M.C. POND.; sin clave = 0. */
export type ParticipacionMargenContribucionMap = Record<string, number>;

export async function listarAjustesMargenContribucion(): Promise<{
  descuentos: DescuentosMargenContribucionMap;
  participaciones: ParticipacionMargenContribucionMap;
}> {
  const rows = await prisma.margenContribucionDesc.findMany({
    select: { cxFinId: true, descuentoPct: true, participacionPct: true },
  });
  const descuentos: DescuentosMargenContribucionMap = {};
  const participaciones: ParticipacionMargenContribucionMap = {};
  for (const row of rows) {
    descuentos[row.cxFinId] = row.descuentoPct;
    participaciones[row.cxFinId] = row.participacionPct;
  }
  return { descuentos, participaciones };
}

export async function listarDescuentosMargenContribucion(): Promise<DescuentosMargenContribucionMap> {
  const { descuentos } = await listarAjustesMargenContribucion();
  return descuentos;
}

export async function listarParticipacionesMargenContribucion(): Promise<ParticipacionMargenContribucionMap> {
  const { participaciones } = await listarAjustesMargenContribucion();
  return participaciones;
}

export async function guardarDescuentoMargenContribucion(
  input: GuardarDescuentoMargenContribucionInput
): Promise<ServiceResult<GuardarDescuentoMargenContribucionInput>> {
  try {
    const existeCombinacion = await prisma.finAnaCosFina.findUnique({
      where: { id: input.cxFinId },
      select: { id: true },
    });
    if (!existeCombinacion) {
      return { success: false, error: "La combinación de cobro ya no existe." };
    }

    const row = await prisma.margenContribucionDesc.upsert({
      where: { cxFinId: input.cxFinId },
      create: { cxFinId: input.cxFinId, descuentoPct: input.descuentoPct },
      update: { descuentoPct: input.descuentoPct },
      select: { cxFinId: true, descuentoPct: true },
    });
    return { success: true, data: row };
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Error al guardar el descuento.";
    return { success: false, error: msg };
  }
}

export async function guardarParticipacionMargenContribucion(
  input: GuardarParticipacionMargenContribucionInput
): Promise<ServiceResult<GuardarParticipacionMargenContribucionInput>> {
  try {
    const existeCombinacion = await prisma.finAnaCosFina.findUnique({
      where: { id: input.cxFinId },
      select: { id: true },
    });
    if (!existeCombinacion) {
      return { success: false, error: "La combinación de cobro ya no existe." };
    }

    const row = await prisma.margenContribucionDesc.upsert({
      where: { cxFinId: input.cxFinId },
      create: { cxFinId: input.cxFinId, participacionPct: input.participacionPct },
      update: { participacionPct: input.participacionPct },
      select: { cxFinId: true, participacionPct: true },
    });
    return { success: true, data: row };
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Error al guardar la participación.";
    return { success: false, error: msg };
  }
}
