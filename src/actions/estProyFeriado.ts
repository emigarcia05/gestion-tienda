"use server";

import { revalidatePath } from "next/cache";
import { requireEditorEstadisticas, requireEstadisticasLectura } from "@/lib/actionGates";
import { firstZodErrorMessage, fromServiceResult } from "@/lib/actionResult";
import type { FeriadoProyeccion } from "@/lib/estProyeccionCalendario";
import { ESTADISTICAS_PRODUCTOS_ROUTES } from "@/lib/estadisticasProductosRoutes";
import type { ActionResult } from "@/lib/types";
import {
  crearEstProyFeriadoSchema,
  editarEstProyFeriadoSchema,
  eliminarEstProyFeriadoSchema,
} from "@/lib/validations/estProyFeriado";
import {
  crearEstProyFeriado,
  editarEstProyFeriado,
  eliminarEstProyFeriado,
  listarEstProyFeriados,
} from "@/services/estProyFeriado.service";

function revalidateProyecciones(): void {
  revalidatePath(ESTADISTICAS_PRODUCTOS_ROUTES.proyecciones);
}

export async function listarEstProyFeriadosAction(): Promise<ActionResult<FeriadoProyeccion[]>> {
  const gate = await requireEstadisticasLectura();
  if (gate) return gate;
  try {
    return { ok: true, data: await listarEstProyFeriados() };
  } catch (e) {
    console.error("[listarEstProyFeriadosAction]", e);
    return { ok: false, error: "No se pudieron listar los feriados." };
  }
}

export async function crearEstProyFeriadoAction(
  raw: unknown
): Promise<ActionResult<FeriadoProyeccion>> {
  const gate = await requireEditorEstadisticas();
  if (gate) return gate;
  const parsed = crearEstProyFeriadoSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: firstZodErrorMessage(parsed.error) };
  }
  try {
    const out = fromServiceResult(await crearEstProyFeriado(parsed.data));
    if (!out.ok) return out;
    revalidateProyecciones();
    return out;
  } catch (e) {
    console.error("[crearEstProyFeriadoAction]", e);
    return { ok: false, error: "No se pudo crear el feriado." };
  }
}

export async function editarEstProyFeriadoAction(
  raw: unknown
): Promise<ActionResult<FeriadoProyeccion>> {
  const gate = await requireEditorEstadisticas();
  if (gate) return gate;
  const parsed = editarEstProyFeriadoSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: firstZodErrorMessage(parsed.error) };
  }
  try {
    const out = fromServiceResult(await editarEstProyFeriado(parsed.data));
    if (!out.ok) return out;
    revalidateProyecciones();
    return out;
  } catch (e) {
    console.error("[editarEstProyFeriadoAction]", e);
    return { ok: false, error: "No se pudo guardar el feriado." };
  }
}

export async function eliminarEstProyFeriadoAction(
  raw: unknown
): Promise<ActionResult<{ id: string }>> {
  const gate = await requireEditorEstadisticas();
  if (gate) return gate;
  const parsed = eliminarEstProyFeriadoSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: firstZodErrorMessage(parsed.error) };
  }
  try {
    const out = fromServiceResult(await eliminarEstProyFeriado(parsed.data.id));
    if (!out.ok) return out;
    revalidateProyecciones();
    return out;
  } catch (e) {
    console.error("[eliminarEstProyFeriadoAction]", e);
    return { ok: false, error: "No se pudo borrar el feriado." };
  }
}
