"use server";

import { revalidatePath } from "next/cache";
import { requireEditorFinanzas } from "@/lib/actionGates";
import { APP_ROUTES } from "@/lib/appRoutes";
import { revalidatePedidoUrgenteTrasCambioIvaSaldo } from "@/lib/revalidatePedidoUrgenteTrasCambioIvaSaldo";
import { getIdPersonalSesion } from "@/lib/sesion";
import type { ActionResult } from "@/lib/types";
import {
  ajustarSaldoBalIvaSchema,
  crearAjusteBalIvaSchema,
  eliminarAjusteBalIvaSchema,
  guardarRelacionObjetivoBalIvaSchema,
  registrarPagoIvaArcaSchema,
} from "@/lib/validations/balIva";
import {
  ajustarSaldoBalIva,
  crearAjusteBalIva,
  eliminarAjusteBalIva,
  guardarRelacionObjetivoBalIva,
  registrarPagoIvaArca,
} from "@/services/balIva.service";
import type { RangoRelacionObjetivoIva } from "@/lib/balIva";

function revalidarSaldoIva(): void {
  revalidatePath(APP_ROUTES.finanzas.balance.balanceIva);
  revalidatePath(APP_ROUTES.finanzas.tesoreria.movimientos);
  revalidatePath(APP_ROUTES.finanzas.tesoreria.cajas);
  revalidatePath(APP_ROUTES.finanzas.tesoreria.flujoDeFondos);
  revalidatePedidoUrgenteTrasCambioIvaSaldo();
}

export async function crearAjusteBalIvaAction(raw: unknown): Promise<ActionResult<{ id: string }>> {
  const gate = await requireEditorFinanzas();
  if (gate) return gate;
  const parsed = crearAjusteBalIvaSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Datos inválidos." };
  }
  try {
    const res = await crearAjusteBalIva(parsed.data);
    if (!res.success) return { ok: false, error: res.error };
    revalidarSaldoIva();
    return { ok: true, data: res.data };
  } catch (e) {
    console.error("[crearAjusteBalIvaAction]", e);
    return { ok: false, error: "No se pudo registrar el ajuste." };
  }
}

export async function guardarRelacionObjetivoBalIvaAction(
  raw: unknown
): Promise<ActionResult<RangoRelacionObjetivoIva>> {
  const gate = await requireEditorFinanzas();
  if (gate) return gate;
  const parsed = guardarRelacionObjetivoBalIvaSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Datos inválidos." };
  }
  try {
    const res = await guardarRelacionObjetivoBalIva(parsed.data);
    if (!res.success) return { ok: false, error: res.error };
    revalidarSaldoIva();
    return { ok: true, data: res.data };
  } catch (e) {
    console.error("[guardarRelacionObjetivoBalIvaAction]", e);
    return { ok: false, error: "No se pudo guardar la relación objetivo." };
  }
}

export async function ajustarSaldoBalIvaAction(raw: unknown): Promise<ActionResult<{ id: string }>> {
  const gate = await requireEditorFinanzas();
  if (gate) return gate;
  const parsed = ajustarSaldoBalIvaSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Datos inválidos." };
  }
  try {
    const res = await ajustarSaldoBalIva(parsed.data);
    if (!res.success) return { ok: false, error: res.error };
    revalidarSaldoIva();
    return { ok: true, data: res.data };
  } catch (e) {
    console.error("[ajustarSaldoBalIvaAction]", e);
    return { ok: false, error: "No se pudo ajustar el saldo." };
  }
}

export async function registrarPagoIvaArcaAction(raw: unknown): Promise<ActionResult<{ id: string }>> {
  const gate = await requireEditorFinanzas();
  if (gate) return gate;
  const personalId = await getIdPersonalSesion();
  if (personalId == null) return { ok: false, error: "No hay usuario de sesión." };
  const parsed = registrarPagoIvaArcaSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Datos inválidos." };
  }
  try {
    const res = await registrarPagoIvaArca({ ...parsed.data, personalId });
    if (!res.success) return { ok: false, error: res.error };
    revalidarSaldoIva();
    return { ok: true, data: res.data };
  } catch (e) {
    console.error("[registrarPagoIvaArcaAction]", e);
    return { ok: false, error: "No se pudo registrar el pago de IVA." };
  }
}

export async function eliminarAjusteBalIvaAction(raw: unknown): Promise<ActionResult<void>> {
  const gate = await requireEditorFinanzas();
  if (gate) return gate;
  const parsed = eliminarAjusteBalIvaSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, error: "ID inválido." };
  try {
    const res = await eliminarAjusteBalIva(parsed.data.id);
    if (!res.success) return { ok: false, error: res.error };
    revalidarSaldoIva();
    return { ok: true, data: undefined };
  } catch (e) {
    console.error("[eliminarAjusteBalIvaAction]", e);
    return { ok: false, error: "No se pudo borrar el ajuste." };
  }
}
