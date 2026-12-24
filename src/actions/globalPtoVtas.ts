"use server";

import { revalidatePath } from "next/cache";
import { requireEditorFinanzas } from "@/lib/actionGates";
import { firstZodErrorMessage } from "@/lib/actionResult";
import type { GlobalPtoVtaItem } from "@/lib/globalPtoVtas";
import type { ActionResult } from "@/lib/types";
import {
  crearGlobalPtoVtaSchema,
  editarGlobalPtoVtaSchema,
  eliminarGlobalPtoVtaSchema,
} from "@/lib/validations/globalPtoVtas";
import { VTAS_COBROS_ROUTES } from "@/lib/vtasCobrosRoutes";
import {
  crearGlobalPtoVta,
  editarGlobalPtoVta,
  eliminarGlobalPtoVta,
} from "@/services/globalPtoVtas.service";

function revalidateFactCobros(): void {
  revalidatePath(VTAS_COBROS_ROUTES.ptosVenta);
}

export async function crearGlobalPtoVtaAction(
  raw: unknown
): Promise<ActionResult<GlobalPtoVtaItem>> {
  const gate = await requireEditorFinanzas();
  if (gate) return gate;
  const parsed = crearGlobalPtoVtaSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: firstZodErrorMessage(parsed.error) };
  }
  const res = await crearGlobalPtoVta(parsed.data);
  if (!res.success) return { ok: false, error: res.error };
  revalidateFactCobros();
  return { ok: true, data: res.data };
}

export async function editarGlobalPtoVtaAction(
  raw: unknown
): Promise<ActionResult<GlobalPtoVtaItem>> {
  const gate = await requireEditorFinanzas();
  if (gate) return gate;
  const parsed = editarGlobalPtoVtaSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: firstZodErrorMessage(parsed.error) };
  }
  const res = await editarGlobalPtoVta(parsed.data);
  if (!res.success) return { ok: false, error: res.error };
  revalidateFactCobros();
  return { ok: true, data: res.data };
}

export async function eliminarGlobalPtoVtaAction(
  raw: unknown
): Promise<ActionResult<{ id: string }>> {
  const gate = await requireEditorFinanzas();
  if (gate) return gate;
  const parsed = eliminarGlobalPtoVtaSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: firstZodErrorMessage(parsed.error) };
  }
  const res = await eliminarGlobalPtoVta(parsed.data.id);
  if (!res.success) return { ok: false, error: res.error };
  revalidateFactCobros();
  return { ok: true, data: res.data };
}
