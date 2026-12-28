"use server";

import { esEditor, getRol } from "@/lib/sesion";
import { PERMISOS, puede } from "@/lib/permisos";
import { firstZodFlattenErrorMessage } from "@/lib/actionResult";
import { revalidateListaPrecios } from "@/lib/revalidateListaPrecios";
import type { ActionResult } from "@/lib/types";
import { actualizarCotizacionUsdSchema } from "@/lib/validations/cotizacionUsd";
import {
  actualizarCotizacionUsd,
  getCotizacionUsdEstado,
  type CotizacionUsdEstado,
} from "@/services/cotizacionUsd.service";

export type { CotizacionUsdEstado } from "@/services/cotizacionUsd.service";

function puedeLeerCotizacionUsd(rol: Awaited<ReturnType<typeof getRol>>): boolean {
  return (
    puede(rol, PERMISOS.proveedores.listaPrecios) ||
    puede(rol, PERMISOS.listaPrecios.acciones.importarLista) ||
    puede(rol, PERMISOS.listaPrecios.acciones.gestionarCotizacionUsd)
  );
}

export async function getCotizacionUsdAction(): Promise<ActionResult<CotizacionUsdEstado>> {
  const rol = await getRol();
  if (!puedeLeerCotizacionUsd(rol)) {
    return { ok: false, error: "Sin permisos para consultar la cotización USD." };
  }

  try {
    const estado = await getCotizacionUsdEstado();
    return { ok: true, data: estado };
  } catch (e) {
    const message = e instanceof Error ? e.message : "Error al obtener la cotización USD.";
    return { ok: false, error: message };
  }
}

export async function actualizarCotizacionUsdAction(
  raw: unknown
): Promise<ActionResult<{ actualizados: number; estado: CotizacionUsdEstado }>> {
  const rol = await getRol();
  if (!puede(rol, PERMISOS.listaPrecios.acciones.gestionarCotizacionUsd)) {
    return { ok: false, error: "Sin permisos para actualizar la cotización USD." };
  }
  if (!(await esEditor())) {
    return { ok: false, error: "Sin permisos de editor." };
  }

  const parsed = actualizarCotizacionUsdSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      error: firstZodFlattenErrorMessage(parsed.error, "Cotización inválida."),
    };
  }

  try {
    const result = await actualizarCotizacionUsd(parsed.data.valor);
    if (!result.success) {
      return { ok: false, error: result.error };
    }
    revalidateListaPrecios();
    return { ok: true, data: result.data };
  } catch (e) {
    const message = e instanceof Error ? e.message : "Error al actualizar la cotización USD.";
    return { ok: false, error: message };
  }
}
