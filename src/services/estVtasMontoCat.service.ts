import type { EstVtasMontoCatItem } from "@/lib/estVtasMontoCat";
import {
  normalizarNombreCatMontoVta,
  rangosMontoSeSolapan,
  validarContinuidadCatMonto,
} from "@/lib/estVtasMontoCat";
import { prisma } from "@/lib/prisma";
import type {
  CrearEstVtasMontoCatInput,
  EditarEstVtasMontoCatInput,
  ReemplazarEstVtasMontoCatInput,
} from "@/lib/validations/estVtasMontoCat";
import type { ServiceResult } from "@/types";

function normalizarNombre(nombre: string): string {
  return normalizarNombreCatMontoVta(nombre);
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

/** Reemplaza el catálogo completo. Rangos continuos: el DESDE de una fila es el HASTA de la anterior. */
export async function reemplazarEstVtasMontoCat(
  input: ReemplazarEstVtasMontoCatInput
): Promise<ServiceResult<EstVtasMontoCatItem[]>> {
  const filas = input.categorias.map((fila) => ({
    id: fila.id,
    nombre: normalizarNombre(fila.nombre),
    desde: fila.desde,
    hasta: fila.hasta,
  }));
  if (filas.some((fila) => !fila.nombre)) {
    return { success: false, error: "El nombre no puede quedar vacío." };
  }
  const nombres = filas.map((fila) => fila.nombre);
  if (new Set(nombres).size !== nombres.length) {
    return { success: false, error: "Hay nombres de categoría duplicados." };
  }
  const errorContinuidad = validarContinuidadCatMonto(filas);
  if (errorContinuidad) return { success: false, error: errorContinuidad };

  try {
    await prisma.$transaction(async (tx) => {
      await tx.estVtasMontoCat.deleteMany({});
      await tx.estVtasMontoCat.createMany({
        data: filas.map((fila) => ({
          ...(fila.id ? { id: fila.id } : {}),
          nombre: fila.nombre,
          desde: fila.desde,
          hasta: fila.hasta,
        })),
      });
    });
    return { success: true, data: await listarEstVtasMontoCat() };
  } catch (error) {
    return { success: false, error: mapDbError(error, "No se pudieron guardar las categorías.") };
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
