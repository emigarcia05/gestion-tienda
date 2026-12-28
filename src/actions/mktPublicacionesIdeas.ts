"use server";

import type { MktIdeaDetalleItem, MktIdeaSeccionItem } from "@/lib/mktPublicacionesIdeas";
import { requireEditorMarketing } from "@/lib/actionGates";
import { firstZodFlattenErrorMessage } from "@/lib/actionResult";
import { revalidatePublicacionesMarketing } from "@/lib/revalidateMarketing";
import type { ActionResult } from "@/lib/types";
import {
  crearMktIdeaDetalleSchema,
  crearMktIdeaSeccionSchema,
  editarMktIdeaDetalleSchema,
  editarMktIdeaSeccionSchema,
  eliminarMktIdeaDetalleSchema,
  eliminarMktIdeaSeccionSchema,
} from "@/lib/validations/mktPublicacionesIdeas";
import {
  crearMktIdeaDetalle,
  crearMktIdeaSeccion,
  editarMktIdeaDetalle,
  editarMktIdeaSeccion,
  eliminarMktIdeaDetalle,
  eliminarMktIdeaSeccion,
} from "@/services/mktPublicacionesIdeas.service";

export async function crearMktIdeaSeccionAction(
  raw: unknown
): Promise<ActionResult<MktIdeaSeccionItem>> {
  const gate = await requireEditorMarketing();
  if (gate) return gate;
  const parsed = crearMktIdeaSeccionSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: firstZodFlattenErrorMessage(parsed.error) };
  }
  const res = await crearMktIdeaSeccion(parsed.data);
  if (!res.success) return { ok: false, error: res.error };
  revalidatePublicacionesMarketing();
  return { ok: true, data: res.data };
}

export async function editarMktIdeaSeccionAction(
  raw: unknown
): Promise<ActionResult<MktIdeaSeccionItem>> {
  const gate = await requireEditorMarketing();
  if (gate) return gate;
  const parsed = editarMktIdeaSeccionSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: firstZodFlattenErrorMessage(parsed.error) };
  }
  const res = await editarMktIdeaSeccion(parsed.data);
  if (!res.success) return { ok: false, error: res.error };
  revalidatePublicacionesMarketing();
  return { ok: true, data: res.data };
}

export async function eliminarMktIdeaSeccionAction(
  raw: unknown
): Promise<ActionResult<{ id: string }>> {
  const gate = await requireEditorMarketing();
  if (gate) return gate;
  const parsed = eliminarMktIdeaSeccionSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: firstZodFlattenErrorMessage(parsed.error) };
  }
  const res = await eliminarMktIdeaSeccion(parsed.data.id);
  if (!res.success) return { ok: false, error: res.error };
  revalidatePublicacionesMarketing();
  return { ok: true, data: res.data };
}

export async function crearMktIdeaDetalleAction(
  raw: unknown
): Promise<ActionResult<MktIdeaDetalleItem>> {
  const gate = await requireEditorMarketing();
  if (gate) return gate;
  const parsed = crearMktIdeaDetalleSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: firstZodFlattenErrorMessage(parsed.error) };
  }
  const res = await crearMktIdeaDetalle(parsed.data);
  if (!res.success) return { ok: false, error: res.error };
  revalidatePublicacionesMarketing();
  return { ok: true, data: res.data };
}

export async function editarMktIdeaDetalleAction(
  raw: unknown
): Promise<ActionResult<MktIdeaDetalleItem>> {
  const gate = await requireEditorMarketing();
  if (gate) return gate;
  const parsed = editarMktIdeaDetalleSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: firstZodFlattenErrorMessage(parsed.error) };
  }
  const res = await editarMktIdeaDetalle(parsed.data);
  if (!res.success) return { ok: false, error: res.error };
  revalidatePublicacionesMarketing();
  return { ok: true, data: res.data };
}

export async function eliminarMktIdeaDetalleAction(
  raw: unknown
): Promise<ActionResult<{ id: string }>> {
  const gate = await requireEditorMarketing();
  if (gate) return gate;
  const parsed = eliminarMktIdeaDetalleSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: firstZodFlattenErrorMessage(parsed.error) };
  }
  const res = await eliminarMktIdeaDetalle(parsed.data.id);
  if (!res.success) return { ok: false, error: res.error };
  revalidatePublicacionesMarketing();
  return { ok: true, data: res.data };
}
