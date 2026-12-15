import type { EstVtasMontoCatItem } from "@/lib/estVtasMontoCat";
import { rangosMontoSeSolapan } from "@/lib/estVtasMontoCat";
import { prisma } from "@/lib/prisma";
import type {
  CrearEstVtasMontoCatInput,
  EditarEstVtasMontoCatInput,
} from "@/lib/validations/estVtasMontoCat";
import type { ServiceResult } from "@/types";

function normalizarNombre(nombre: string): string {
  return nombre.trim().replace(/\s+/g, " ").toLocaleUpperCase("es-AR");
}

function mapFila(row: { id: string; nombre: string; desde: number; hasta: number }): EstVtasMontoCatItem {
  return {
    id: row.id,
    nombre: row.nombre.toLocaleUpperCase("es-AR"),
    desde: row.desde,
    hasta: row.hasta,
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
    if (code === "P2002") return "Ya existe una categoría con ese nombre.";
    if (code === "P2025") return "Categoría no encontrada.";
  }
  return error instanceof Error ? error.message : fallback;
}

async function solapeConOtra(
  rango: { desde: number; hasta: number },
  exceptoId?: string
): Promise<EstVtasMontoCatItem | null> {
  const filas = await prisma.estVtasMontoCat.findMany({
    select: { id: true, nombre: true, desde: true, hasta: true },
  });
  for (const fila of filas) {
    if (exceptoId != null && fila.id === exceptoId) continue;
    if (rangosMontoSeSolapan(rango, fila)) return mapFila(fila);
  }
  return null;
}

export async function listarEstVtasMontoCat(): Promise<EstVtasMontoCatItem[]> {
  try {
    const rows = await prisma.estVtasMontoCat.findMany({
      orderBy: [{ desde: "asc" }, { nombre: "asc" }],
      select: { id: true, nombre: true, desde: true, hasta: true },
    });
    return rows.map(mapFila);
  } catch (e: unknown) {
    console.error("[estVtasMontoCat.service] listarEstVtasMontoCat:", e);
    return [];
  }
}

export async function crearEstVtasMontoCat(
  input: CrearEstVtasMontoCatInput
): Promise<ServiceResult<EstVtasMontoCatItem>> {
  const nombre = normalizarNombre(input.nombre);
  if (!nombre) return { success: false, error: "El nombre no puede quedar vacío." };
  const solapa = await solapeConOtra(input);
  if (solapa) {
    return {
      success: false,
      error: `Ese rango se superpone con ${solapa.nombre}.`,
    };
  }
  try {
    const created = await prisma.estVtasMontoCat.create({
      data: { nombre, desde: input.desde, hasta: input.hasta },
      select: { id: true, nombre: true, desde: true, hasta: true },
    });
    return { success: true, data: mapFila(created) };
  } catch (error) {
    return { success: false, error: mapDbError(error, "No se pudo crear la categoría.") };
  }
}

export async function editarEstVtasMontoCat(
  input: EditarEstVtasMontoCatInput
): Promise<ServiceResult<EstVtasMontoCatItem>> {
  const nombre = normalizarNombre(input.nombre);
  if (!nombre) return { success: false, error: "El nombre no puede quedar vacío." };
  const solapa = await solapeConOtra(input, input.id);
  if (solapa) {
    return {
      success: false,
      error: `Ese rango se superpone con ${solapa.nombre}.`,
    };
  }
  try {
    const updated = await prisma.estVtasMontoCat.update({
      where: { id: input.id },
      data: { nombre, desde: input.desde, hasta: input.hasta },
      select: { id: true, nombre: true, desde: true, hasta: true },
    });
    return { success: true, data: mapFila(updated) };
  } catch (error) {
    return { success: false, error: mapDbError(error, "No se pudo actualizar la categoría.") };
  }
}

export async function eliminarEstVtasMontoCat(
  id: string
): Promise<ServiceResult<{ id: string }>> {
  try {
    await prisma.estVtasMontoCat.delete({ where: { id } });
    return { success: true, data: { id } };
  } catch (error) {
    return { success: false, error: mapDbError(error, "No se pudo eliminar la categoría.") };
  }
}
