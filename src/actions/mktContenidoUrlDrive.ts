"use server";

import type { MktContenidoUrlDriveItem } from "@/lib/mktContenidoUrlDrive";
import { requireEditorMarketing } from "@/lib/actionGates";
import { firstZodFlattenErrorMessage } from "@/lib/actionResult";
import { revalidateBaseMultimedia } from "@/lib/revalidateMarketing";
import type { ActionResult } from "@/lib/types";
import {
  crearMktContenidoUrlDriveSchema,
  editarMktContenidoUrlDriveSchema,
  eliminarMktContenidoUrlDriveSchema,
} from "@/lib/validations/mktContenidoUrlDrive";
import {
  crearMktContenidoUrlDrive,
  editarMktContenidoUrlDrive,
  eliminarMktContenidoUrlDrive,
} from "@/services/mktContenidoUrlDrive.service";

export async function crearMktContenidoUrlDriveAction(
  raw: unknown
): Promise<ActionResult<MktContenidoUrlDriveItem>> {
  const gate = await requireEditorMarketing();
  if (gate) return gate;
  const parsed = crearMktContenidoUrlDriveSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: firstZodFlattenErrorMessage(parsed.error) };
  }
  const res = await crearMktContenidoUrlDrive(parsed.data);
  if (!res.success) return { ok: false, error: res.error };
  revalidateBaseMultimedia();
  return { ok: true, data: res.data };
}

export async function editarMktContenidoUrlDriveAction(
  raw: unknown
): Promise<ActionResult<MktContenidoUrlDriveItem>> {
  const gate = await requireEditorMarketing();
  if (gate) return gate;
  const parsed = editarMktContenidoUrlDriveSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: firstZodFlattenErrorMessage(parsed.error) };
  }
  const res = await editarMktContenidoUrlDrive(parsed.data);
  if (!res.success) return { ok: false, error: res.error };
  revalidateBaseMultimedia();
  return { ok: true, data: res.data };
}

export async function eliminarMktContenidoUrlDriveAction(
  raw: unknown
): Promise<ActionResult<{ id: string }>> {
  const gate = await requireEditorMarketing();
  if (gate) return gate;
  const parsed = eliminarMktContenidoUrlDriveSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: firstZodFlattenErrorMessage(parsed.error) };
  }
  const res = await eliminarMktContenidoUrlDrive(parsed.data.id);
  if (!res.success) return { ok: false, error: res.error };
  revalidateBaseMultimedia();
  return { ok: true, data: res.data };
}
