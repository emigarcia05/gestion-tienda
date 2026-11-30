/**
 * Sucursales para el filtro de Estadísticas · VENTAS.
 * Carga de Datos y su tabla `est_por_prod` se eliminaron.
 */

import { prisma } from "@/lib/prisma";
import type { SucursalEstOption } from "@/lib/estPorProdTypes";

export async function listarSucursalesParaEstPorProd(): Promise<SucursalEstOption[]> {
  try {
    const rows = await prisma.sucursal.findMany({
      orderBy: { nombre: "asc" },
      select: { id: true, nombre: true },
    });
    return rows.map((r) => ({ id: r.id, nombre: r.nombre }));
  } catch (e: unknown) {
    console.error("[estPorProd.service] listarSucursalesParaEstPorProd:", e);
    return [];
  }
}
