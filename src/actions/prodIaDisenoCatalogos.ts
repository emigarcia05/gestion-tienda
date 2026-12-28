"use server";

import type {
  ProdIaDisenoCatalogoKind,
  ProdIaDisenoCatalogoNombreItem,
} from "@/lib/prodIaDisenoCatalogos";
import { requireAsistenteIaLectura, requireEditorAsistenteIa } from "@/lib/actionGates";
import { firstZodFlattenErrorMessage } from "@/lib/actionResult";
import { revalidateAsistenteIa } from "@/lib/revalidateAsistenteIa";
import type { ActionResult } from "@/lib/types";
import {
  crearProdIaDisenoCatalogoNombreSchema,
  editarProdIaDisenoCatalogoNombreSchema,
  eliminarProdIaDisenoCatalogoNombreSchema,
} from "@/lib/validations/prodIaDisenoCatalogos";
import {
  crearProdIaDisenoCatalogoNombre,
  editarProdIaDisenoCatalogoNombre,
  eliminarProdIaDisenoCatalogoNombre,
  listarProdIaDisenoCatalogoNombre,
} from "@/services/prodIaDisenoCatalogos.service";

function isKind(v: unknown): v is ProdIaDisenoCatalogoKind {
  return (
    v === "modo_diseno" ||
    v === "sup_pintar" ||
    v === "estilos" ||
    v === "combinar" ||
    v === "objetivo" ||
    v === "luz_natural" ||
    v === "luz_artificial"
  );
}

export async function listarProdIaDisenoCatalogoNombreAction(
  kind: unknown
): Promise<ActionResult<ProdIaDisenoCatalogoNombreItem[]>> {
  const gate = await requireAsistenteIaLectura();
  if (gate) return gate;
  if (!isKind(kind)) {
    return { ok: false, error: "Catálogo inválido." };
  }
  try {
    return { ok: true, data: await listarProdIaDisenoCatalogoNombre(kind) };
  } catch (e) {
    return {
      ok: false,
      error: e instanceof Error ? e.message : "No se pudo listar el catálogo.",
    };
  }
}

export async function crearProdIaDisenoCatalogoNombreAction(
  kind: unknown,
  raw: unknown
): Promise<ActionResult<ProdIaDisenoCatalogoNombreItem>> {
  const gate = await requireEditorAsistenteIa();
  if (gate) return gate;
  if (!isKind(kind)) {
    return { ok: false, error: "Catálogo inválido." };
  }
  const parsed = crearProdIaDisenoCatalogoNombreSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: firstZodFlattenErrorMessage(parsed.error) };
  }
  const res = await crearProdIaDisenoCatalogoNombre(kind, parsed.data);
  if (!res.success) return { ok: false, error: res.error };
  revalidateAsistenteIa();
  return { ok: true, data: res.data };
}

export async function editarProdIaDisenoCatalogoNombreAction(
  kind: unknown,
  raw: unknown
): Promise<ActionResult<ProdIaDisenoCatalogoNombreItem>> {
  const gate = await requireEditorAsistenteIa();
  if (gate) return gate;
  if (!isKind(kind)) {
    return { ok: false, error: "Catálogo inválido." };
  }
  const parsed = editarProdIaDisenoCatalogoNombreSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: firstZodFlattenErrorMessage(parsed.error) };
  }
  const res = await editarProdIaDisenoCatalogoNombre(kind, parsed.data);
  if (!res.success) return { ok: false, error: res.error };
  revalidateAsistenteIa();
  return { ok: true, data: res.data };
}

export async function eliminarProdIaDisenoCatalogoNombreAction(
  kind: unknown,
  raw: unknown
): Promise<ActionResult<{ id: string }>> {
  const gate = await requireEditorAsistenteIa();
  if (gate) return gate;
  if (!isKind(kind)) {
    return { ok: false, error: "Catálogo inválido." };
  }
  const parsed = eliminarProdIaDisenoCatalogoNombreSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: firstZodFlattenErrorMessage(parsed.error) };
  }
  const res = await eliminarProdIaDisenoCatalogoNombre(kind, parsed.data.id);
  if (!res.success) return { ok: false, error: res.error };
  revalidateAsistenteIa();
  return { ok: true, data: res.data };
}
