"use server";

import { requireGestionReglasDescuentos } from "@/lib/actionGates";
import { firstZodFlattenErrorMessage } from "@/lib/actionResult";
import { revalidateListaPrecios } from "@/lib/revalidateListaPrecios";
import type { ActionResult } from "@/lib/types";
import {
  actualizarReglaDescuentoListaPrecioSchema,
  crearReglaDescuentoListaPrecioSchema,
  eliminarReglaDescuentoListaPrecioSchema,
} from "@/lib/validations/descuentosListaPrecioReglas";
import {
  actualizarReglaDescuentosListaPrecio,
  crearReglaDescuentosListaPrecio,
  eliminarReglaDescuentosListaPrecio,
  listarCatalogosReglasDescuentos,
  listarReglasDescuentosListaPrecio,
  type CatalogosReglasDescuentosListaPrecio,
  type ReglaDescuentoListaPrecio,
} from "@/services/descuentosListaPrecioReglas.service";

export type {
  ReglaDescuentoListaPrecio,
  CatalogosReglasDescuentosListaPrecio,
} from "@/services/descuentosListaPrecioReglas.service";

export async function listarReglasDescuentosListaPrecioAction(): Promise<
  ActionResult<ReglaDescuentoListaPrecio[]>
> {
  const gate = await requireGestionReglasDescuentos();
  if (gate) return gate;

  try {
    const reglas = await listarReglasDescuentosListaPrecio();
    return { ok: true, data: reglas };
  } catch (e) {
    const message = e instanceof Error ? e.message : "Error al listar reglas de descuentos.";
    return { ok: false, error: message };
  }
}

export async function crearReglaDescuentosListaPrecioAction(
  raw: unknown
): Promise<ActionResult<ReglaDescuentoListaPrecio>> {
  const gate = await requireGestionReglasDescuentos();
  if (gate) return gate;

  const parsed = crearReglaDescuentoListaPrecioSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      error: firstZodFlattenErrorMessage(
        parsed.error,
        "Datos inválidos para crear la regla."
      ),
    };
  }

  try {
    const result = await crearReglaDescuentosListaPrecio(parsed.data);
    if (!result.success) {
      return { ok: false, error: result.error };
    }
    revalidateListaPrecios();
    return { ok: true, data: result.data };
  } catch (e) {
    const message = e instanceof Error ? e.message : "Error al crear la regla.";
    return { ok: false, error: message };
  }
}

export async function actualizarReglaDescuentosListaPrecioAction(
  raw: unknown
): Promise<ActionResult<ReglaDescuentoListaPrecio>> {
  const gate = await requireGestionReglasDescuentos();
  if (gate) return gate;

  const parsed = actualizarReglaDescuentoListaPrecioSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      error: firstZodFlattenErrorMessage(
        parsed.error,
        "Datos inválidos para actualizar la regla."
      ),
    };
  }

  try {
    const result = await actualizarReglaDescuentosListaPrecio(parsed.data);
    if (!result.success) {
      return { ok: false, error: result.error };
    }
    revalidateListaPrecios();
    return { ok: true, data: result.data };
  } catch (e) {
    const message = e instanceof Error ? e.message : "Error al actualizar la regla.";
    return { ok: false, error: message };
  }
}

export async function eliminarReglaDescuentosListaPrecioAction(
  raw: unknown
): Promise<ActionResult<{ actualizados: number }>> {
  const gate = await requireGestionReglasDescuentos();
  if (gate) return gate;

  const parsed = eliminarReglaDescuentoListaPrecioSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: "ID de regla inválido." };
  }

  try {
    const result = await eliminarReglaDescuentosListaPrecio(parsed.data.id);
    if (!result.success) {
      return { ok: false, error: result.error };
    }
    revalidateListaPrecios();
    return { ok: true, data: result.data };
  } catch (e) {
    const message = e instanceof Error ? e.message : "Error al eliminar la regla.";
    return { ok: false, error: message };
  }
}

export async function listarCatalogosReglasDescuentosAction(): Promise<
  ActionResult<CatalogosReglasDescuentosListaPrecio>
> {
  const gate = await requireGestionReglasDescuentos();
  if (gate) return gate;

  try {
    const catalogos = await listarCatalogosReglasDescuentos();
    return { ok: true, data: catalogos };
  } catch (e) {
    const message = e instanceof Error ? e.message : "Error al cargar catálogos de reglas.";
    return { ok: false, error: message };
  }
}
