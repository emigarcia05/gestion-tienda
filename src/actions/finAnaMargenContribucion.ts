"use server";

import { revalidatePath } from "next/cache";
import { requireEditorFinanzas, requireFinanzasLectura } from "@/lib/actionGates";
import type { ActionResult } from "@/lib/types";
import { guardarDescuentoMargenContribucion, guardarParticipacionMargenContribucion } from "@/services/margenContribucionDesc.service";
import {
  guardarDescuentoMargenContribucionSchema,
  guardarParticipacionConIvaSchema,
  guardarParticipacionMargenContribucionSchema,
  simularMcPondPromedioSchema,
  type GuardarDescuentoMargenContribucionInput,
  type GuardarParticipacionConIvaInput,
  type GuardarParticipacionMargenContribucionInput,
} from "@/lib/validations/margenContribucionDesc";
import {
  guardarParticipacionConIvaPct,
  simularMcPondPromedio,
  type ResultadoSimulacionMcPondProm,
} from "@/services/mcPondPromedio.service";
import {
  listarFinAnaMcCategorias,
  reemplazarFinAnaMcCategorias,
} from "@/services/finAnaMcCategorias.service";
import { reemplazarFinAnaMcCategoriasSchema } from "@/lib/validations/finAnaMcCategorias";
import type { FinAnaMcCategoriaItem } from "@/lib/finAnaMcCategorias";
import { APP_ROUTES } from "@/lib/appRoutes";
import { invalidarMetaEstaticoPxListas } from "@/services/pxListasPreciosPage.service";

const RUTA_MARGEN_CONTRIBUCION = APP_ROUTES.administrador.cobrosDesc.margenContribucion;

function revalidarLectoresCategoriasMc(): void {
  revalidatePath(RUTA_MARGEN_CONTRIBUCION);
  revalidatePath(APP_ROUTES.administrador.productos.pxListas);
  revalidatePath(APP_ROUTES.administrador.productos.listaProductos);
  revalidatePath(APP_ROUTES.administrador.productos.analisisCat);
  revalidatePath(APP_ROUTES.administrador.proveedores.analisisCatCompra);
  invalidarMetaEstaticoPxListas();
}

/** Cualquier usuario con acceso a la pantalla puede guardar el DESC. de una columna. */
export async function guardarDescuentoMargenContribucionAction(
  params: unknown
): Promise<ActionResult<GuardarDescuentoMargenContribucionInput>> {
  const gate = await requireFinanzasLectura();
  if (gate) return gate;

  const parsed = guardarDescuentoMargenContribucionSchema.safeParse(params);
  if (!parsed.success) return { ok: false, error: "Datos inválidos." };

  const res = await guardarDescuentoMargenContribucion(parsed.data);
  if (!res.success) return { ok: false, error: res.error };

  return { ok: true, data: res.data };
}

/** Cualquier usuario con acceso a la pantalla puede guardar el % de ventas con IVA. */
export async function guardarParticipacionConIvaAction(
  params: unknown
): Promise<ActionResult<GuardarParticipacionConIvaInput>> {
  const gate = await requireFinanzasLectura();
  if (gate) return gate;

  const parsed = guardarParticipacionConIvaSchema.safeParse(params);
  if (!parsed.success) return { ok: false, error: "Datos inválidos." };

  const res = await guardarParticipacionConIvaPct(parsed.data.participacionConIvaPct);
  if (!res.success) return { ok: false, error: res.error };

  return { ok: true, data: parsed.data };
}

/** Cualquier usuario con acceso a la pantalla puede guardar el % de una columna. */
export async function guardarParticipacionMargenContribucionAction(
  params: unknown
): Promise<ActionResult<GuardarParticipacionMargenContribucionInput>> {
  const gate = await requireFinanzasLectura();
  if (gate) return gate;

  const parsed = guardarParticipacionMargenContribucionSchema.safeParse(params);
  if (!parsed.success) return { ok: false, error: "Datos inválidos." };

  const res = await guardarParticipacionMargenContribucion(parsed.data);
  if (!res.success) return { ok: false, error: res.error };

  return { ok: true, data: res.data };
}

export async function listarFinAnaMcCategoriasAction(): Promise<
  ActionResult<FinAnaMcCategoriaItem[]>
> {
  const gate = await requireFinanzasLectura();
  if (gate) return gate;

  const items = await listarFinAnaMcCategorias();
  return { ok: true, data: items };
}

export async function reemplazarFinAnaMcCategoriasAction(
  params: unknown
): Promise<ActionResult<FinAnaMcCategoriaItem[]>> {
  const gate = await requireEditorFinanzas();
  if (gate) return gate;

  const parsed = reemplazarFinAnaMcCategoriasSchema.safeParse(params);
  if (!parsed.success) return { ok: false, error: "Datos inválidos." };

  const res = await reemplazarFinAnaMcCategorias(parsed.data);
  if (!res.success) return { ok: false, error: res.error };

  revalidarLectoresCategoriasMc();
  return { ok: true, data: res.data };
}

/** Editor: reescribe la tabla de marcaciones 0…300 con el % de venta de ahora. */
export async function simularMcPondPromedioAction(
  params: unknown
): Promise<ActionResult<ResultadoSimulacionMcPondProm>> {
  const gate = await requireEditorFinanzas();
  if (gate) return gate;

  const parsed = simularMcPondPromedioSchema.safeParse(params);
  if (!parsed.success) return { ok: false, error: "Datos inválidos." };

  const res = await simularMcPondPromedio(parsed.data);
  if (!res.success) return { ok: false, error: res.error };

  revalidatePath(RUTA_MARGEN_CONTRIBUCION);
  return { ok: true, data: res.data };
}
