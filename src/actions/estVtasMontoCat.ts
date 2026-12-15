"use server";

import { revalidatePath } from "next/cache";
import { requireEditorEstadisticas, requireEstadisticasLectura } from "@/lib/actionGates";
import { firstZodErrorMessage, fromServiceResult } from "@/lib/actionResult";
import type { EstVtasMontoCatItem } from "@/lib/estVtasMontoCat";
import { ESTADISTICAS_PRODUCTOS_ROUTES } from "@/lib/estadisticasProductosRoutes";
import type { ActionResult } from "@/lib/types";
import {
  crearEstVtasMontoCatSchema,
  editarEstVtasMontoCatSchema,
  eliminarEstVtasMontoCatSchema,
  reemplazarEstVtasMontoCatSchema,
} from "@/lib/validations/estVtasMontoCat";
import {
  crearEstVtasMontoCat,
  editarEstVtasMontoCat,
  eliminarEstVtasMontoCat,
  listarEstVtasMontoCat,
  reemplazarEstVtasMontoCat,
} from "@/services/estVtasMontoCat.service";

function revalidateMontoCat(): void {
  revalidatePath(ESTADISTICAS_PRODUCTOS_ROUTES.vtasPtosCobros);
}

export async function listarEstVtasMontoCatAction(): Promise<ActionResult<EstVtasMontoCatItem[]>> {
  const gate = await requireEstadisticasLectura();
  if (gate) return gate;
  try {
    return { ok: true, data: await listarEstVtasMontoCat() };
  } catch (e) {
    console.error("[listarEstVtasMontoCatAction]", e);
    return { ok: false, error: "No se pudieron listar las categorías." };
  }
}

export async function crearEstVtasMontoCatAction(
  raw: unknown
): Promise<ActionResult<EstVtasMontoCatItem>> {
  const gate = await requireEditorEstadisticas();
  if (gate) return gate;
  const parsed = crearEstVtasMontoCatSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: firstZodErrorMessage(parsed.error) };
  }
  const out = fromServiceResult(await crearEstVtasMontoCat(parsed.data));
  if (!out.ok) return out;
  revalidateMontoCat();
  return out;
}

export async function editarEstVtasMontoCatAction(
  raw: unknown
): Promise<ActionResult<EstVtasMontoCatItem>> {
  const gate = await requireEditorEstadisticas();
  if (gate) return gate;
  const parsed = editarEstVtasMontoCatSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: firstZodErrorMessage(parsed.error) };
  }
  const out = fromServiceResult(await editarEstVtasMontoCat(parsed.data));
  if (!out.ok) return out;
  revalidateMontoCat();
  return out;
}

export async function reemplazarEstVtasMontoCatAction(
  raw: unknown
): Promise<ActionResult<EstVtasMontoCatItem[]>> {
  const gate = await requireEditorEstadisticas();
  if (gate) return gate;
  const parsed = reemplazarEstVtasMontoCatSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: firstZodErrorMessage(parsed.error) };
  }
  const out = fromServiceResult(await reemplazarEstVtasMontoCat(parsed.data));
  if (!out.ok) return out;
  revalidateMontoCat();
  return out;
}

export async function eliminarEstVtasMontoCatAction(
  raw: unknown
): Promise<ActionResult<{ id: string }>> {
  const gate = await requireEditorEstadisticas();
  if (gate) return gate;
  const parsed = eliminarEstVtasMontoCatSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: firstZodErrorMessage(parsed.error) };
  }
  const out = fromServiceResult(await eliminarEstVtasMontoCat(parsed.data.id));
  if (!out.ok) return out;
  revalidateMontoCat();
  return out;
}
