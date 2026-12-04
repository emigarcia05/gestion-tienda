"use server";

import { revalidatePath } from "next/cache";
import {
  requireDescPromosLectura,
  requireEditorDescPromos,
  requireFacturacionLectura,
} from "@/lib/actionGates";
import { firstZodErrorMessage, fromServiceResult } from "@/lib/actionResult";
import {
  DESC_PROMOS_PATH,
  type CuotaCatalogoDescPromo,
  type DescPromoFila,
} from "@/lib/descPromo";
import type { ActionResult } from "@/lib/types";
import {
  costosVigentesDescPromoSchema,
  crearDescPromoSchema,
  editarDescPromoSchema,
  eliminarDescPromoSchema,
  moverPrioridadDescPromoSchema,
} from "@/lib/validations/descPromo";
import {
  costosVigentesDescPromo,
  crearDescPromo,
  editarDescPromo,
  eliminarDescPromo,
  listarDescPromos,
  listarCuotasCatalogoDescPromo,
  listarDescPromosPorFormaPago,
  listarDescuentosMensajePresupuesto,
  listarFormasPagoPresupuesto,
  moverPrioridadDescPromo,
} from "@/services/descPromo.service";
import type { FilaFormaPagoPresupuestoPdf } from "@/lib/facturaFormasPagoPdf";
import type { DescuentoMensajePresupuesto } from "@/lib/mensajeWhatsappPresupuesto";

function revalidateDescPromos() {
  revalidatePath(DESC_PROMOS_PATH);
}

export async function listarDescPromosAction(): Promise<ActionResult<DescPromoFila[]>> {
  const gate = await requireDescPromosLectura();
  if (gate) return gate;
  try {
    return { ok: true, data: await listarDescPromos() };
  } catch (e) {
    console.error("[listarDescPromosAction]", e);
    return { ok: false, error: "No se pudieron listar los descuentos." };
  }
}

/** Formas de pago del recuadro de presupuesto. Facturación o Descuentos. */
export async function listarFormasPagoPresupuestoAction(): Promise<
  ActionResult<FilaFormaPagoPresupuestoPdf[]>
> {
  const facturacion = await requireFacturacionLectura();
  if (facturacion) {
    const descuentos = await requireDescPromosLectura();
    if (descuentos) return descuentos;
  }
  try {
    return { ok: true, data: await listarFormasPagoPresupuesto() };
  } catch (e) {
    console.error("[listarFormasPagoPresupuestoAction]", e);
    return { ok: false, error: "No se pudieron listar las formas de pago del presupuesto." };
  }
}

/** Descuentos que arman el mensaje de WhatsApp del presupuesto. */
export async function listarDescuentosMensajePresupuestoAction(): Promise<
  ActionResult<DescuentoMensajePresupuesto[]>
> {
  const facturacion = await requireFacturacionLectura();
  if (facturacion) {
    const descuentos = await requireDescPromosLectura();
    if (descuentos) return descuentos;
  }
  try {
    return { ok: true, data: await listarDescuentosMensajePresupuesto() };
  } catch (e) {
    console.error("[listarDescuentosMensajePresupuestoAction]", e);
    return { ok: false, error: "No se pudieron listar los descuentos del presupuesto." };
  }
}

export async function listarCuotasCatalogoDescPromoAction(): Promise<
  ActionResult<CuotaCatalogoDescPromo[]>
> {
  const gate = await requireFacturacionLectura();
  if (gate) return gate;
  try {
    return { ok: true, data: await listarCuotasCatalogoDescPromo() };
  } catch (e) {
    console.error("[listarCuotasCatalogoDescPromoAction]", e);
    return { ok: false, error: "No se pudieron listar las cuotas de las formas de pago." };
  }
}

export async function listarDescPromosFormaPagoFacturaAction(): Promise<
  ActionResult<DescPromoFila[]>
> {
  const gate = await requireFacturacionLectura();
  if (gate) return gate;
  try {
    return { ok: true, data: await listarDescPromosPorFormaPago() };
  } catch (e) {
    console.error("[listarDescPromosFormaPagoFacturaAction]", e);
    return { ok: false, error: "No se pudieron listar los descuentos por forma de pago." };
  }
}

/** Costo vigente sin IVA por `cod_tienda` (COSTO ACTUAL del lote DESC. POR STOCK). */
export async function costosVigentesDescPromoAction(
  raw: unknown
): Promise<ActionResult<Record<string, number>>> {
  const gate = await requireEditorDescPromos();
  if (gate) return gate;
  const parsed = costosVigentesDescPromoSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: firstZodErrorMessage(parsed.error) };
  }
  return { ok: true, data: await costosVigentesDescPromo(parsed.data.codTiendas) };
}

export async function crearDescPromoAction(
  raw: unknown
): Promise<ActionResult<DescPromoFila>> {
  const gate = await requireEditorDescPromos();
  if (gate) return gate;
  const parsed = crearDescPromoSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: firstZodErrorMessage(parsed.error) };
  }
  const result = fromServiceResult(await crearDescPromo(parsed.data));
  if (result.ok) revalidateDescPromos();
  return result;
}

export async function editarDescPromoAction(
  raw: unknown
): Promise<ActionResult<DescPromoFila>> {
  const gate = await requireEditorDescPromos();
  if (gate) return gate;
  const parsed = editarDescPromoSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: firstZodErrorMessage(parsed.error) };
  }
  const result = fromServiceResult(await editarDescPromo(parsed.data));
  if (result.ok) revalidateDescPromos();
  return result;
}

export async function eliminarDescPromoAction(
  raw: unknown
): Promise<ActionResult<{ id: string }>> {
  const gate = await requireEditorDescPromos();
  if (gate) return gate;
  const parsed = eliminarDescPromoSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: firstZodErrorMessage(parsed.error) };
  }
  const result = fromServiceResult(await eliminarDescPromo(parsed.data.id));
  if (result.ok) revalidateDescPromos();
  return result;
}

export async function moverPrioridadDescPromoAction(
  raw: unknown
): Promise<ActionResult<DescPromoFila>> {
  const gate = await requireEditorDescPromos();
  if (gate) return gate;
  const parsed = moverPrioridadDescPromoSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: firstZodErrorMessage(parsed.error) };
  }
  const result = fromServiceResult(
    await moverPrioridadDescPromo(parsed.data.id, parsed.data.direccion)
  );
  if (result.ok) revalidateDescPromos();
  return result;
}
