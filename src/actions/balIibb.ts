"use server";

import { revalidatePath } from "next/cache";
import { requireEditorFinanzas } from "@/lib/actionGates";
import { APP_ROUTES } from "@/lib/appRoutes";
import { getIdPersonalSesion } from "@/lib/sesion";
import type { ActionResult } from "@/lib/types";
import {
  ajustarSaldoBalIibbSchema,
  crearAjusteBalIibbSchema,
  eliminarAjusteBalIibbSchema,
  registrarPagoIibbArcaSchema,
} from "@/lib/validations/balIibb";
import {
  ajustarSaldoBalIibb,
  crearAjusteBalIibb,
  eliminarAjusteBalIibb,
  registrarPagoIibbArca,
} from "@/services/balIibb.service";

function revalidarIibb(): void {
  revalidatePath(APP_ROUTES.finanzas.balance.balanceIibb);
  revalidatePath(APP_ROUTES.finanzas.tesoreria.movimientos);
  revalidatePath(APP_ROUTES.finanzas.tesoreria.cajas);
  revalidatePath(APP_ROUTES.finanzas.tesoreria.flujoDeFondos);
}

export async function crearAjusteBalIibbAction(raw: unknown): Promise<ActionResult<{ id: string }>> {
  const gate = await requireEditorFinanzas();
  if (gate) return gate;
  const parsed = crearAjusteBalIibbSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Datos inválidos." };
  }
  try {
    const res = await crearAjusteBalIibb(parsed.data);
    if (!res.success) return { ok: false, error: res.error };
    revalidarIibb();
    return { ok: true, data: res.data };
  } catch (e) {
    console.error("[crearAjusteBalIibbAction]", e);
    return { ok: false, error: "No se pudo registrar el ajuste." };
  }
}

export async function ajustarSaldoBalIibbAction(raw: unknown): Promise<ActionResult<{ id: string }>> {
  const gate = await requireEditorFinanzas();
  if (gate) return gate;
  const parsed = ajustarSaldoBalIibbSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Datos inválidos." };
  }
  try {
    const res = await ajustarSaldoBalIibb(parsed.data);
    if (!res.success) return { ok: false, error: res.error };
    revalidarIibb();
    return { ok: true, data: res.data };
  } catch (e) {
    console.error("[ajustarSaldoBalIibbAction]", e);
    return { ok: false, error: "No se pudo ajustar el saldo." };
  }
}

export async function registrarPagoIibbArcaAction(raw: unknown): Promise<ActionResult<{ id: string }>> {
  const gate = await requireEditorFinanzas();
  if (gate) return gate;
  const personalId = await getIdPersonalSesion();
  if (personalId == null) return { ok: false, error: "No hay usuario de sesión." };
  const parsed = registrarPagoIibbArcaSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Datos inválidos." };
  }
  try {
    const res = await registrarPagoIibbArca({ ...parsed.data, personalId });
    if (!res.success) return { ok: false, error: res.error };
    revalidarIibb();
    return { ok: true, data: res.data };
  } catch (e) {
    console.error("[registrarPagoIibbArcaAction]", e);
    return { ok: false, error: "No se pudo registrar el pago de IIBB." };
  }
}

export async function eliminarAjusteBalIibbAction(raw: unknown): Promise<ActionResult<void>> {
  const gate = await requireEditorFinanzas();
  if (gate) return gate;
  const parsed = eliminarAjusteBalIibbSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, error: "ID inválido." };
  try {
    const res = await eliminarAjusteBalIibb(parsed.data.id);
    if (!res.success) return { ok: false, error: res.error };
    revalidarIibb();
    return { ok: true, data: undefined };
  } catch (e) {
    console.error("[eliminarAjusteBalIibbAction]", e);
    return { ok: false, error: "No se pudo borrar el ajuste." };
  }
}
