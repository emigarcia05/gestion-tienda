"use server";

import { revalidatePath } from "next/cache";
import { getRol } from "@/lib/sesion";
import { PERMISOS, puede } from "@/lib/permisos";
import { APP_ROUTES } from "@/lib/appRoutes";
import { GP_ROUTES } from "@/lib/gestionProductosRoutes";
import type { ActionResult } from "@/lib/types";
import {
  asignarFamiliaCalidadSchema,
  crearCombinacionAnalisisCatSchema,
  editarCombinacionAnalisisCatSchema,
  familiasDisponiblesAnalisisCatSchema,
  filtrosItemCompraAnalisisCatSchema,
  buscarItemsCompraAnalisisCatSchema,
  listarItemsCompraAnalisisCatSchema,
  asignarItemCompraAnalisisCatSchema,
  quitarItemCompraAnalisisCatSchema,
  guardarPxRefCompraAnalisisCatSchema,
  familiasPrioridadAnalisisCatSchema,
  itemsFamiliaPresentacionSchema,
  fijarPrioridadEstrategicaSchema,
  presentacionesFamiliaSchema,
  quitarCombinacionAnalisisCatSchema,
  quitarFamiliaCalidadSchema,
  subrubrosAnalisisCatSchema,
} from "@/lib/validations/analisisCatFamilias";
import {
  asignarFamiliaCalidadAnalisisCat,
  crearCombinacionAnalisisCat,
  editarCombinacionAnalisisCat,
  listarCombinacionesAnalisisCat,
  listarColoresParaCombinacion,
  listarFamiliasDisponiblesAnalisisCat,
  listarFamiliasPrioridadAnalisisCat,
  listarFiltrosItemCompraAnalisisCat,
  buscarItemsProveedorAnalisisCat,
  asignarItemCompraAnalisisCat,
  quitarItemCompraAnalisisCat,
  guardarPxRefCompraAnalisisCat,
  seleccionarPxRefCompraAnalisisCat,
  quitarPxRefCompraAnalisisCat,
  listarItemsCompraAnalisisCat,
  listarItemsFamiliaPresentacion,
  listarPresentacionesFamiliaAnalisisCat,
  listarRubrosParaCombinacion,
  listarSubrubrosAnalisisCat,
  listarSubrubrosParaCombinacion,
  fijarPrioridadEstrategicaAnalisisCat,
  quitarCombinacionAnalisisCat,
  quitarFamiliaCalidadAnalisisCat,
  type FamiliaPrioridadAnalisisCat,
  type ItemCompraAnalisisCat,
  type FiltrosItemCompraAnalisisCat,
  type ItemProveedorDisponibleAnalisisCat,
  type ItemFamiliaPresentacion,
  type ColorAnalisisCat,
  type CombinacionAnalisisCat,
  type PresentacionFamiliaAnalisisCat,
  type RubroAnalisisCat,
  type SubrubroAnalisisCat,
} from "@/services/analisisCatFamilias.service";

const PATH = GP_ROUTES.analisisPrecios.compCategorias.comparacion;
const PATH_COMPRA = APP_ROUTES.administrador.proveedores.analisisCatCompra;

function sinPermiso(): ActionResult<never> {
  return { ok: false, error: "No tenés permiso para ver esta comparación." };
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

export async function listarCombinacionesAnalisisCatAction(): Promise<
  ActionResult<CombinacionAnalisisCat[]>
> {
  if (!(await puedeVer())) return sinPermiso();
  const data = await listarCombinacionesAnalisisCat();
  return { ok: true, data };
}

export async function listarRubrosParaCombinacionAction(): Promise<
  ActionResult<RubroAnalisisCat[]>
> {
  if (!(await puedeEditar())) return sinPermisoEditar();
  const data = await listarRubrosParaCombinacion();
  return { ok: true, data };
}

export async function listarSubrubrosParaCombinacionAction(raw: unknown): Promise<
  ActionResult<SubrubroAnalisisCat[]>
> {
  if (!(await puedeEditar())) return sinPermisoEditar();
  const parsed = subrubrosAnalisisCatSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, error: "No se pudo leer el rubro." };
  const data = await listarSubrubrosParaCombinacion(parsed.data.rubroId);
  return { ok: true, data };
}

export async function crearCombinacionAnalisisCatAction(raw: unknown): Promise<ActionResult> {
  if (!(await puedeEditar())) return sinPermisoEditar();
  const parsed = crearCombinacionAnalisisCatSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, error: "La combinación no es válida." };
  const res = await crearCombinacionAnalisisCat(parsed.data);
  if (!res.ok) return res;
  revalidatePath(PATH);
  revalidatePath(PATH_COMPRA);
  return { ok: true, data: undefined };
}

export async function editarCombinacionAnalisisCatAction(raw: unknown): Promise<ActionResult> {
  if (!(await puedeEditar())) return sinPermisoEditar();
  const parsed = editarCombinacionAnalisisCatSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, error: "La combinación no es válida." };
  const res = await editarCombinacionAnalisisCat(parsed.data);
  if (!res.ok) return res;
  revalidatePath(PATH);
  revalidatePath(PATH_COMPRA);
  return { ok: true, data: undefined };
}

export async function quitarCombinacionAnalisisCatAction(raw: unknown): Promise<ActionResult> {
  if (!(await puedeEditar())) return sinPermisoEditar();
  const parsed = quitarCombinacionAnalisisCatSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, error: "No se pudo quitar la combinación." };
  const res = await quitarCombinacionAnalisisCat(parsed.data.id);
  if (!res.ok) return res;
  revalidatePath(PATH);
  return { ok: true, data: undefined };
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

export async function listarItemsCompraAnalisisCatAction(
  raw: unknown,
): Promise<ActionResult<ItemCompraAnalisisCat[]>> {
  if (!(await puedeVer())) return sinPermiso();
  const parsed = listarItemsCompraAnalisisCatSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, error: "La selección no es válida." };
  const data = await listarItemsCompraAnalisisCat(parsed.data.combinacionId);
  return { ok: true, data };
}

export async function buscarItemsProveedorAnalisisCatAction(
  raw: unknown,
): Promise<ActionResult<ItemProveedorDisponibleAnalisisCat[]>> {
  if (!(await puedeEditar())) return sinPermisoEditar();
  const parsed = buscarItemsCompraAnalisisCatSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, error: "La búsqueda no es válida." };
  const data = await buscarItemsProveedorAnalisisCat(
    parsed.data.combinacionId,
    parsed.data.q,
    parsed.data.proveedorId,
    parsed.data.marca,
  );
  return { ok: true, data };
}

export async function listarFiltrosItemCompraAnalisisCatAction(
  raw: unknown,
): Promise<ActionResult<FiltrosItemCompraAnalisisCat>> {
  if (!(await puedeEditar())) return sinPermisoEditar();
  const parsed = filtrosItemCompraAnalisisCatSchema.safeParse(raw ?? {});
  if (!parsed.success) return { ok: false, error: "El filtro no es válido." };
  const data = await listarFiltrosItemCompraAnalisisCat(parsed.data.proveedorId);
  return { ok: true, data };
}

export async function asignarItemCompraAnalisisCatAction(raw: unknown): Promise<ActionResult> {
  if (!(await puedeEditar())) return sinPermisoEditar();
  const parsed = asignarItemCompraAnalisisCatSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, error: "No se pudo agregar el ítem." };
  const res = await asignarItemCompraAnalisisCat(parsed.data);
  if (!res.ok) return res;
  revalidatePath(PATH_COMPRA);
  return { ok: true, data: undefined };
}

export async function guardarPxRefCompraAnalisisCatAction(raw: unknown): Promise<ActionResult> {
  if (!(await puedeEditar())) return sinPermisoEditar();
  const parsed = guardarPxRefCompraAnalisisCatSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, error: "No se pudo guardar el ítem de Px Competencia." };
  const res = await guardarPxRefCompraAnalisisCat(parsed.data);
  if (!res.ok) return res;
  revalidatePath(PATH_COMPRA);
  return { ok: true, data: undefined };
}

export async function seleccionarPxRefCompraAnalisisCatAction(raw: unknown): Promise<ActionResult> {
  if (!(await puedeEditar())) return sinPermisoEditar();
  const parsed = guardarPxRefCompraAnalisisCatSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, error: "No se pudo elegir el ítem de Px Competencia." };
  const res = await seleccionarPxRefCompraAnalisisCat(parsed.data);
  if (!res.ok) return res;
  revalidatePath(PATH_COMPRA);
  return { ok: true, data: undefined };
}

export async function quitarPxRefCompraAnalisisCatAction(raw: unknown): Promise<ActionResult> {
  if (!(await puedeEditar())) return sinPermisoEditar();
  const parsed = guardarPxRefCompraAnalisisCatSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, error: "No se pudo quitar el ítem de Px Competencia." };
  const res = await quitarPxRefCompraAnalisisCat(parsed.data);
  if (!res.ok) return res;
  revalidatePath(PATH_COMPRA);
  return { ok: true, data: undefined };
}

export async function quitarItemCompraAnalisisCatAction(raw: unknown): Promise<ActionResult> {
  if (!(await puedeEditar())) return sinPermisoEditar();
  const parsed = quitarItemCompraAnalisisCatSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, error: "No se pudo quitar el ítem." };
  const res = await quitarItemCompraAnalisisCat(parsed.data);
  if (!res.ok) return res;
  revalidatePath(PATH_COMPRA);
  return { ok: true, data: undefined };
}

export async function listarColoresParaCombinacionAction(): Promise<ActionResult<ColorAnalisisCat[]>> {
  if (!(await puedeVer())) return sinPermiso();
  const data = await listarColoresParaCombinacion();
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

export async function fijarPrioridadEstrategicaAction(raw: unknown): Promise<ActionResult> {
  if (!(await puedeEditar())) return sinPermisoEditar();
  const parsed = fijarPrioridadEstrategicaSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, error: "La prioridad no es válida." };
  const res = await fijarPrioridadEstrategicaAnalisisCat(parsed.data);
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
