"use server";

import { revalidatePath } from "next/cache";
import { requireEditorFinanzas, requireFinanzasLectura } from "@/lib/actionGates";
import { firstZodFlattenErrorMessage } from "@/lib/actionResult";
import type { ActionResult } from "@/lib/types";
import {
  crearCajaTesoreriaSchema,
  editarCajaTesoreriaSchema,
  eliminarCajaTesoreriaSchema,
} from "@/lib/validations/cajasTesoreria";
import {
  crearCajaTesoreria,
  editarCajaTesoreria,
  eliminarCajaTesoreria,
  listarEntidadesFinTesoreria,
  listarSucursalesTesoreria,
  type CajaTesoreriaItem,
  type SucursalTesoreriaOption,
} from "@/services/cajasTesoreria.service";
import type { FinTesoreriaEntidadItem } from "@/lib/cajasTesoreriaEntidades";

function revalidateCajasTesoreriaPaths(): void {
  revalidatePath("/finanzas");
  revalidatePath("/finanzas/tesoreria/cajas");
}

/** Catálogo `cobros_entidades` para alta/edición de cajas. */
export async function listarEntidadesFinTesoreriaAction(): Promise<ActionResult<FinTesoreriaEntidadItem[]>> {
  const gate = await requireFinanzasLectura();
  if (gate) return gate;

  try {
    const items = await listarEntidadesFinTesoreria();
    return { ok: true, data: items };
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "No se pudo listar las entidades.";
    return { ok: false, error: message };
  }
}

/** Catálogo `sucursales` para alta/edición de cajas. */
export async function listarSucursalesTesoreriaAction(): Promise<
  ActionResult<SucursalTesoreriaOption[]>
> {
  const gate = await requireFinanzasLectura();
  if (gate) return gate;

  try {
    const items = await listarSucursalesTesoreria();
    return { ok: true, data: items };
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "No se pudo listar las sucursales.";
    return { ok: false, error: message };
  }
}

export async function crearCajaTesoreriaAction(raw: unknown): Promise<ActionResult<CajaTesoreriaItem>> {
  const gate = await requireEditorFinanzas();
  if (gate) return gate;

  const parsed = crearCajaTesoreriaSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: firstZodFlattenErrorMessage(parsed.error) };
  }

  const res = await crearCajaTesoreria(parsed.data);
  if (!res.success) return { ok: false, error: res.error };

  revalidateCajasTesoreriaPaths();
  return { ok: true, data: res.data };
}

export async function editarCajaTesoreriaAction(raw: unknown): Promise<ActionResult<CajaTesoreriaItem>> {
  const gate = await requireEditorFinanzas();
  if (gate) return gate;

  const parsed = editarCajaTesoreriaSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: firstZodFlattenErrorMessage(parsed.error) };
  }

  const res = await editarCajaTesoreria(parsed.data);
  if (!res.success) return { ok: false, error: res.error };

  revalidateCajasTesoreriaPaths();
  return { ok: true, data: res.data };
}

export async function eliminarCajaTesoreriaAction(raw: unknown): Promise<ActionResult<void>> {
  const gate = await requireEditorFinanzas();
  if (gate) return gate;

  const parsed = eliminarCajaTesoreriaSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: firstZodFlattenErrorMessage(parsed.error) };
  }

  const res = await eliminarCajaTesoreria(parsed.data.id);
  if (!res.success) return { ok: false, error: res.error };

  revalidateCajasTesoreriaPaths();
  return { ok: true, data: undefined };
}
