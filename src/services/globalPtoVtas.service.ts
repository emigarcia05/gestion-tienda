import { prisma } from "@/lib/prisma";
import {
  fechaUtcMediodiaDesdeIsoYmd,
  isoYmdFromPrismaDateOnly,
} from "@/lib/fechaArgentina";
import { normalizarNombreTitularCaja } from "@/lib/cajasTesoreriaTitulares";
import type {
  GlobalPtoVtaItem,
  GlobalPtoVtaSucursalOption,
  PtoVentasCodArcaItem,
} from "@/lib/globalPtoVtas";
import type {
  CrearGlobalPtoVtaInput,
  EditarGlobalPtoVtaInput,
} from "@/lib/validations/globalPtoVtas";
import type { ServiceResult } from "@/types/service.types";
import type { Prisma } from "@prisma/client";

const sucursalSelect = { id: true, nombre: true } as const;

const ptoVtaSelect = {
  id: true,
  ptoVenta: true,
  titular: true,
  cuit: true,
  iiBb: true,
  iiBbMultilateral: true,
  condicionIva: true,
  domicilioComercial: true,
  inicioActividades: true,
  sucursales: {
    select: { sucursal: { select: sucursalSelect } },
  },
  condicionIvaArca: { select: { descripcion: true } },
} as const;

type PtoVtaRow = Prisma.GlobalPtoVtaGetPayload<{ select: typeof ptoVtaSelect }>;

function mapSucursal(s: { id: string; nombre: string }): GlobalPtoVtaSucursalOption {
  return { id: s.id, nombre: s.nombre };
}

function mapRow(row: PtoVtaRow): GlobalPtoVtaItem {
  return {
    id: row.id,
    ptoVenta: row.ptoVenta,
    titular: row.titular.toLocaleUpperCase("es-AR"),
    cuit: row.cuit,
    iiBb: row.iiBb,
    iiBbMultilateral: row.iiBbMultilateral,
    condicionIva: row.condicionIva,
    condicionIvaDescripcion: row.condicionIvaArca?.descripcion ?? null,
    domicilioComercial: row.domicilioComercial,
    inicioActividades: row.inicioActividades
      ? isoYmdFromPrismaDateOnly(row.inicioActividades)
      : null,
    sucursales: row.sucursales
      .map((link) => mapSucursal(link.sucursal))
      .sort((a, b) => a.nombre.localeCompare(b.nombre, "es-AR")),
  };
}

function mapDbError(error: unknown, fallback: string): string {
  if (error && typeof error === "object" && "code" in error) {
    const code = (error as { code?: string }).code;
    if (code === "P2002") return "Ya existe un punto de venta con ese número.";
    if (code === "P2003") return "Hay sucursales, condición IVA o titular inválidos.";
    if (code === "P2025") return "El punto de venta no existe.";
  }
  return error instanceof Error ? error.message : fallback;
}

function datosFiscalesDesdeInput(
  input: Pick<
    CrearGlobalPtoVtaInput,
    | "cuit"
    | "iiBb"
    | "iiBbMultilateral"
    | "condicionIva"
    | "domicilioComercial"
    | "inicioActividades"
  >
) {
  return {
    cuit: input.cuit,
    iiBb: input.iiBb,
    iiBbMultilateral: input.iiBbMultilateral,
    condicionIva: input.condicionIva,
    domicilioComercial: input.domicilioComercial,
    inicioActividades: input.inicioActividades
      ? fechaUtcMediodiaDesdeIsoYmd(input.inicioActividades)
      : null,
  };
}

async function validarSucursales(
  sucursalIds: string[]
): Promise<ServiceResult<void>> {
  const encontradas = await prisma.sucursal.findMany({
    where: { id: { in: sucursalIds } },
    select: { id: true },
  });
  if (encontradas.length !== sucursalIds.length) {
    return { success: false, error: "Seleccioná una sucursal válida." };
  }
  return { success: true, data: undefined };
}

async function validarCondicionIva(
  codigo: number | null,
  codigoPersistido?: number | null
): Promise<ServiceResult<void>> {
  if (codigo == null) return { success: true, data: undefined };
  const row = await prisma.ptoVentasCodArca.findUnique({
    where: { codigo },
    select: { codigo: true, activo: true },
  });
  if (!row) {
    return { success: false, error: "Seleccioná una condición IVA válida." };
  }
  if (!row.activo && row.codigo !== codigoPersistido) {
    return { success: false, error: "Seleccioná una condición IVA válida." };
  }
  return { success: true, data: undefined };
}

async function validarTitularCatalogo(nombre: string): Promise<ServiceResult<string>> {
  const norm = normalizarNombreTitularCaja(nombre);
  if (!norm) {
    return { success: false, error: "Seleccioná un titular válido." };
  }
  const row = await prisma.tesoreriaTitular.findUnique({
    where: { nombre: norm },
    select: { nombre: true },
  });
  if (!row) {
    return { success: false, error: "Seleccioná un titular válido." };
  }
  return { success: true, data: row.nombre };
}

/** Catálogo ARCA de condiciones frente al IVA (para el Select de pto. vta.). */
export async function listarPtoVentasCodArca(): Promise<PtoVentasCodArcaItem[]> {
  const rows = await prisma.ptoVentasCodArca.findMany({
    orderBy: { codigo: "asc" },
    select: { codigo: true, descripcion: true, activo: true },
  });
  return rows.map((r) => ({
    codigo: r.codigo,
    descripcion: r.descripcion,
    activo: r.activo,
  }));
}

/** Todas las sucursales se pueden asociar a un pto. vta. */
export async function listarSucursalesParaPtoVtas(): Promise<
  GlobalPtoVtaSucursalOption[]
> {
  const rows = await prisma.sucursal.findMany({
    select: sucursalSelect,
    orderBy: { nombre: "asc" },
  });
  return rows.map(mapSucursal);
}

export async function listarGlobalPtoVtas(): Promise<GlobalPtoVtaItem[]> {
  const rows = await prisma.globalPtoVta.findMany({
    select: ptoVtaSelect,
    orderBy: { ptoVenta: "asc" },
  });
  return rows.map(mapRow);
}

export async function crearGlobalPtoVta(
  input: CrearGlobalPtoVtaInput
): Promise<ServiceResult<GlobalPtoVtaItem>> {
  const sucursalesOk = await validarSucursales(input.sucursalIds);
  if (!sucursalesOk.success) return sucursalesOk;
  const condicionOk = await validarCondicionIva(input.condicionIva);
  if (!condicionOk.success) return condicionOk;
  const titularOk = await validarTitularCatalogo(input.titular);
  if (!titularOk.success) return titularOk;
  try {
    const row = await prisma.globalPtoVta.create({
      data: {
        ptoVenta: input.ptoVenta,
        titular: titularOk.data,
        ...datosFiscalesDesdeInput(input),
        sucursales: {
          create: input.sucursalIds.map((sucursalId) => ({ sucursalId })),
        },
      },
      select: ptoVtaSelect,
    });
    return { success: true, data: mapRow(row) };
  } catch (error) {
    console.error("[globalPtoVtas][crear]", error);
    return { success: false, error: mapDbError(error, "No se pudo crear el punto de venta.") };
  }
}

export async function editarGlobalPtoVta(
  input: EditarGlobalPtoVtaInput
): Promise<ServiceResult<GlobalPtoVtaItem>> {
  const sucursalesOk = await validarSucursales(input.sucursalIds);
  if (!sucursalesOk.success) return sucursalesOk;
  try {
    const existente = await prisma.globalPtoVta.findUnique({
      where: { id: input.id },
      select: { condicionIva: true },
    });
    if (!existente) {
      return { success: false, error: "El punto de venta no existe." };
    }
    const condicionOk = await validarCondicionIva(
      input.condicionIva,
      existente.condicionIva
    );
    if (!condicionOk.success) return condicionOk;
    const titularOk = await validarTitularCatalogo(input.titular);
    if (!titularOk.success) return titularOk;

    const row = await prisma.$transaction(async (tx) => {
      // Solo borra las sucursales quitadas: el Cascade a `sucursal_ptos_vtas_factura` no toca las que siguen.
      await tx.ptoVtaSucursal.deleteMany({
        where: { ptoVtaId: input.id, sucursalId: { notIn: input.sucursalIds } },
      });
      await tx.ptoVtaSucursal.createMany({
        data: input.sucursalIds.map((sucursalId) => ({ ptoVtaId: input.id, sucursalId })),
        skipDuplicates: true,
      });
      return tx.globalPtoVta.update({
        where: { id: input.id },
        data: {
          ptoVenta: input.ptoVenta,
          titular: titularOk.data,
          ...datosFiscalesDesdeInput(input),
        },
        select: ptoVtaSelect,
      });
    });
    return { success: true, data: mapRow(row) };
  } catch (error) {
    console.error("[globalPtoVtas][editar]", error);
    return { success: false, error: mapDbError(error, "No se pudo actualizar el punto de venta.") };
  }
}

export async function eliminarGlobalPtoVta(
  id: string
): Promise<ServiceResult<{ id: string }>> {
  try {
    const usados = await prisma.comprobanteVta.count({
      where: { ptoVtaId: id },
    });
    if (usados > 0) {
      return {
        success: false,
        error: "No se puede eliminar: hay comprobantes asociados.",
      };
    }
    await prisma.globalPtoVta.delete({ where: { id } });
    return { success: true, data: { id } };
  } catch (error) {
    console.error("[globalPtoVtas][eliminar]", error);
    return { success: false, error: mapDbError(error, "No se pudo eliminar el punto de venta.") };
  }
}
