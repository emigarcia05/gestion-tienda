"use server";

import { revalidatePath } from "next/cache";
import { getRol } from "@/lib/sesion";
import { PERMISOS, puede } from "@/lib/permisos";
import { GP_ROUTES } from "@/lib/gestionProductosRoutes";
import type { ActionResult } from "@/lib/types";
import {
  asignarFamiliaCalidadSchema,
  familiasDisponiblesAnalisisCatSchema,
  familiasPrioridadAnalisisCatSchema,
  itemsFamiliaPresentacionSchema,
  moverFamiliaCalidadSchema,
  presentacionesFamiliaSchema,
  quitarFamiliaCalidadSchema,
  subrubrosAnalisisCatSchema,
} from "@/lib/validations/analisisCatFamilias";
import {
  asignarFamiliaCalidadAnalisisCat,
  listarFamiliasDisponiblesAnalisisCat,
  listarFamiliasPrioridadAnalisisCat,
  listarItemsFamiliaPresentacion,
  listarPresentacionesFamiliaAnalisisCat,
  listarSubrubrosAnalisisCat,
  moverFamiliaCalidadAnalisisCat,
  quitarFamiliaCalidadAnalisisCat,
  type FamiliaPrioridadAnalisisCat,
  type ItemFamiliaPresentacion,
  type PresentacionFamiliaAnalisisCat,
  type SubrubroAnalisisCat,
} from "@/services/analisisCatFamilias.service";

const PATH = GP_ROUTES.analisisPrecios.compCategorias.comparacion;

function sinPermiso(): ActionResult<never> {
  return { ok: false, error: "No tenés permiso para ver Análisis Cat." };
}

function sinPermisoEditar(): ActionResult<never> {
  return { ok: false, error: "No tenés permiso para editar la prioridad de familias." };
}

async function puedeVer(): Promise<boolean> {
  const rol = await getRol();
  return puede(rol, PERMISOS.comparacionCategorias.acceso);
}

async function puedeEditar(): Promise<boolean> {
  const rol = await getRol();
  return puede(rol, PERMISOS.comparacionCategorias.editar);
}

export async function listarSubrubrosAnalisisCatAction(
  raw: unknown,
): Promise<ActionResult<SubrubroAnalisisCat[]>> {
  if (!(await puedeVer())) return sinPermiso();
  const parsed = subrubrosAnalisisCatSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, error: "El rubro no es válido." };
  const data = await listarSubrubrosAnalisisCat(parsed.data.rubroId);
  return { ok: true, data };
}

export async function listarFamiliasPrioridadAnalisisCatAction(
  raw: unknown,
): Promise<ActionResult<FamiliaPrioridadAnalisisCat[]>> {
  if (!(await puedeVer())) return sinPermiso();
  const parsed = familiasPrioridadAnalisisCatSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, error: "La selección no es válida." };
  const data = await listarFamiliasPrioridadAnalisisCat(
    parsed.data.rubroId,
    parsed.data.subrubroId,
    parsed.data.calidadId,
  );
  return { ok: true, data };
}

export async function listarFamiliasDisponiblesAnalisisCatAction(
  raw: unknown,
): Promise<ActionResult<{ id: string; familiaNombre: string }[]>> {
  if (!(await puedeEditar())) return sinPermisoEditar();
  const parsed = familiasDisponiblesAnalisisCatSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, error: "La selección no es válida." };
  const data = await listarFamiliasDisponiblesAnalisisCat(
    parsed.data.rubroId,
    parsed.data.subrubroId,
  );
  return { ok: true, data };
}

export async function asignarFamiliaCalidadAction(
  raw: unknown,
): Promise<ActionResult> {
  if (!(await puedeEditar())) return sinPermisoEditar();
  const parsed = asignarFamiliaCalidadSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, error: "No se pudo asignar la familia." };
  const res = await asignarFamiliaCalidadAnalisisCat(parsed.data);
  if (!res.ok) return res;
  revalidatePath(PATH);
  return { ok: true, data: undefined };
}

export async function quitarFamiliaCalidadAction(raw: unknown): Promise<ActionResult> {
  if (!(await puedeEditar())) return sinPermisoEditar();
  const parsed = quitarFamiliaCalidadSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, error: "No se pudo quitar la familia." };
  const res = await quitarFamiliaCalidadAnalisisCat(parsed.data.familiaId);
  if (!res.ok) return res;
  revalidatePath(PATH);
  return { ok: true, data: undefined };
}

export async function moverFamiliaCalidadAction(raw: unknown): Promise<ActionResult> {
  if (!(await puedeEditar())) return sinPermisoEditar();
  const parsed = moverFamiliaCalidadSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, error: "No se pudo mover la familia." };
  const res = await moverFamiliaCalidadAnalisisCat(parsed.data.familiaId, parsed.data.direccion);
  if (!res.ok) return res;
  revalidatePath(PATH);
  return { ok: true, data: undefined };
}

export async function listarPresentacionesFamiliaAction(
  raw: unknown,
): Promise<ActionResult<PresentacionFamiliaAnalisisCat[]>> {
  if (!(await puedeVer())) return sinPermiso();
  const parsed = presentacionesFamiliaSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, error: "La familia no es válida." };
  const data = await listarPresentacionesFamiliaAnalisisCat(parsed.data.familiaId);
  return { ok: true, data };
}

export async function listarItemsFamiliaPresentacionAction(
  raw: unknown,
): Promise<ActionResult<ItemFamiliaPresentacion[]>> {
  if (!(await puedeVer())) return sinPermiso();
  const parsed = itemsFamiliaPresentacionSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, error: "La presentación no es válida." };
  const data = await listarItemsFamiliaPresentacion(
    parsed.data.familiaId,
    parsed.data.presentacionId,
  );
  return { ok: true, data };
}
