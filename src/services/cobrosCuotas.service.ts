import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import type { CobrosCuotaItem } from "@/lib/cobrosCuotas";
import type {
  CrearCobrosCuotaInput,
  EditarCobrosCuotaInput,
} from "@/lib/validations/cobrosCuota";
import { sincronizarMatrizFinAnaCosFina } from "@/services/finAnaCosFinaMatriz.service";
import type { ServiceResult } from "@/types/service.types";

const CUOTA_SELECT = {
  id: true,
  cuotas: true,
  numero: true,
  habilitada: true,
  vinculos: {
    orderBy: [
      { pago: { nombre: "asc" as const } },
      { entidad: { nombre: "asc" as const } },
    ],
    select: {
      pagoId: true,
      entidadId: true,
      pago: { select: { nombre: true } },
      entidad: { select: { nombre: true } },
    },
  },
} satisfies Prisma.CobrosCuotaSelect;

type CuotaRow = {
  id: string;
  cuotas: string;
  numero: number | null;
  habilitada: boolean;
  vinculos: {
    pagoId: string;
    entidadId: string;
    pago: { nombre: string };
    entidad: { nombre: string };
  }[];
};

function mapCuota(row: CuotaRow): CobrosCuotaItem {
  return {
    id: row.id,
    cuotas: row.cuotas,
    numero: row.numero,
    habilitada: row.habilitada,
    vinculos: row.vinculos.map((vinculo) => ({
      pagoId: vinculo.pagoId,
      pagoNombre: vinculo.pago.nombre,
      entidadId: vinculo.entidadId,
      entidadNombre: vinculo.entidad.nombre,
    })),
  };
}

function compararCuotas(a: CobrosCuotaItem, b: CobrosCuotaItem): number {
  return a.cuotas.localeCompare(b.cuotas, "es");
}

function mapDbError(error: unknown, fallback: string): string {
  if (error && typeof error === "object" && "code" in error) {
    const code = (error as { code?: string }).code;
    if (code === "P2002") return "Ya existe una cuota con ese nombre.";
    if (code === "P2003") return "La forma de pago o la entidad no existen.";
    if (code === "P2025") return "Cuota no encontrada.";
  }
  return error instanceof Error ? error.message : fallback;
}

export async function listarCobrosCuotas(): Promise<CobrosCuotaItem[]> {
  const rows = await prisma.cobrosCuota.findMany({ select: CUOTA_SELECT });
  return rows.map(mapCuota).sort(compararCuotas);
}

export async function crearCobrosCuota(
  input: CrearCobrosCuotaInput
): Promise<ServiceResult<CobrosCuotaItem>> {
  try {
    const created = await prisma.$transaction(async (tx) => {
      const row = await tx.cobrosCuota.create({
        data: {
          cuotas: input.nombre,
          numero: input.cantCuotas,
          habilitada: true,
        },
        select: CUOTA_SELECT,
      });
      await sincronizarMatrizFinAnaCosFina(tx);
      return row;
    });
    return { success: true, data: mapCuota(created) };
  } catch (error: unknown) {
    return { success: false, error: mapDbError(error, "No se pudo crear la cuota.") };
  }
}

export async function editarCobrosCuota(
  input: EditarCobrosCuotaInput
): Promise<ServiceResult<CobrosCuotaItem>> {
  try {
    const updated = await prisma.$transaction(async (tx) => {
      const row = await tx.cobrosCuota.update({
        where: { id: input.id },
        data: {
          cuotas: input.nombre,
          numero: input.cantCuotas,
          habilitada: true,
        },
        select: CUOTA_SELECT,
      });
      await sincronizarMatrizFinAnaCosFina(tx);
      return row;
    });
    return { success: true, data: mapCuota(updated) };
  } catch (error: unknown) {
    return { success: false, error: mapDbError(error, "No se pudo editar la cuota.") };
  }
}

export async function eliminarCobrosCuota(id: string): Promise<ServiceResult<void>> {
  try {
    await prisma.$transaction(async (tx) => {
      await tx.cobrosCuota.delete({ where: { id } });
      await sincronizarMatrizFinAnaCosFina(tx);
    });
    return { success: true, data: undefined };
  } catch (error: unknown) {
    return { success: false, error: mapDbError(error, "No se pudo eliminar la cuota.") };
  }
}
