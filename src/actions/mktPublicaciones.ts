"use server";

import type { MktPublicacionCalendarioItem } from "@/lib/mktPublicaciones";
import { requireEditorMarketing } from "@/lib/actionGates";
import { firstZodFlattenErrorMessage } from "@/lib/actionResult";
import { revalidatePublicacionesMarketing } from "@/lib/revalidateMarketing";
import type { ActionResult } from "@/lib/types";
import {
  crearMktPublicacionSchema,
  editarMktPublicacionSchema,
  eliminarMktPublicacionSchema,
} from "@/lib/validations/mktPublicaciones";
import {
  crearMktPublicacion,
  editarMktPublicacion,
  eliminarMktPublicacion,
} from "@/services/mktPublicaciones.service";

export async function crearMktPublicacionAction(
  raw: unknown
): Promise<ActionResult<MktPublicacionCalendarioItem>> {
  const gate = await requireEditorMarketing();
  if (gate) return gate;
  const parsed = crearMktPublicacionSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: firstZodFlattenErrorMessage(parsed.error) };
  }
  const res = await crearMktPublicacion(parsed.data);
  if (!res.success) return { ok: false, error: res.error };
  revalidatePublicacionesMarketing();
  return { ok: true, data: res.data };
}

export async function editarMktPublicacionAction(
  raw: unknown
): Promise<ActionResult<MktPublicacionCalendarioItem>> {
  const gate = await requireEditorMarketing();
  if (gate) return gate;
  const parsed = editarMktPublicacionSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: firstZodFlattenErrorMessage(parsed.error) };
  }
  const res = await editarMktPublicacion(parsed.data);
  if (!res.success) return { ok: false, error: res.error };
  revalidatePublicacionesMarketing();
  return { ok: true, data: res.data };
}

export async function eliminarMktPublicacionAction(
  raw: unknown
): Promise<ActionResult<{ id: string }>> {
  const gate = await requireEditorMarketing();
  if (gate) return gate;
  const parsed = eliminarMktPublicacionSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: firstZodFlattenErrorMessage(parsed.error) };
  }
  const res = await eliminarMktPublicacion(parsed.data.id);
  if (!res.success) return { ok: false, error: res.error };
  revalidatePublicacionesMarketing();
  return { ok: true, data: res.data };
}
