import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import type {
  CobrosMetodoItem,
  CuotaFormaPagoConfig,
  FinAnaCosFinaPagoItem,
} from "@/lib/finAnaCosFinaPagos";
import type {
  CrearCobrosMetodoInput,
  CrearFinAnaCosFinaPagoInput,
  EditarCobrosMetodoInput,
  EditarFinAnaCosFinaPagoInput,
} from "@/lib/validations/finAnaCosFinaPago";
import { sincronizarMatrizFinAnaCosFina } from "@/services/finAnaCosFinaMatriz.service";
import type { ServiceResult } from "@/types";

const pagoSelect = {
  id: true,
  nombre: true,
  enCostosFinancieros: true,
  enMargenContribucion: true,
  fechaAcreditacionVariable: true,
  alias: true,
  aceptaCuotas: true,
  habilitada: true,
  entidades: {
    orderBy: { entidad: { nombre: "asc" as const } },
    select: {
      entidadId: true,
      entidad: { select: { nombre: true } },
    },
  },
  cuotaVinculos: {
    select: {
      cuota: { select: { id: true, cuotas: true, numero: true, habilitada: true } },
      metodos: {
        select: {
          metodoId: true,
          metodo: { select: { nombre: true, habilitada: true } },
        },
      },
    },
  },
} as const;

type PagoRowConEntidades = {
  id: string;
  nombre: string;
  enCostosFinancieros: boolean;
  enMargenContribucion: boolean;
  fechaAcreditacionVariable: boolean;
  alias: boolean;
  aceptaCuotas: boolean;
  habilitada: boolean;
  entidades: { entidadId: string; entidad: { nombre: string } }[];
  cuotaVinculos: {
    cuota: { id: string; cuotas: string; numero: number | null; habilitada: boolean };
    metodos: { metodoId: string; metodo: { nombre: string; habilitada: boolean } }[];
  }[];
};

function cuotasConfigDesdeVinculos(
  vinculos: PagoRowConEntidades["cuotaVinculos"]
): CuotaFormaPagoConfig[] {
  const porId = new Map<
    string,
    { cuotas: string; numero: number | null; metodos: Map<string, string> }
  >();
  for (const vinculo of vinculos) {
    if (!vinculo.cuota.habilitada) continue;
    const actual = porId.get(vinculo.cuota.id) ?? {
      cuotas: vinculo.cuota.cuotas,
      numero: vinculo.cuota.numero,
      metodos: new Map<string, string>(),
    };
    for (const metodo of vinculo.metodos) {
      if (!metodo.metodo.habilitada) continue;
      actual.metodos.set(
        metodo.metodoId,
        metodo.metodo.nombre.toLocaleUpperCase("es-AR")
      );
    }
    porId.set(vinculo.cuota.id, actual);
  }
  return [...porId.entries()]
    .sort(
      (a, b) =>
        (a[1].numero ?? 0) - (b[1].numero ?? 0) || a[1].cuotas.localeCompare(b[1].cuotas, "es")
    )
    .map(([cuotaId, dato]) => {
      const metodos = [...dato.metodos.entries()]
        .map(([id, nombre]) => ({ id, nombre }))
        .sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
      return {
        cuotaId,
        cuotas: dato.cuotas.toLocaleUpperCase("es-AR"),
        metodoIds: metodos.map((metodo) => metodo.id),
        metodos,
      };
    });
}

function mapPago(row: PagoRowConEntidades): FinAnaCosFinaPagoItem {
  return {
    id: row.id,
    nombre: row.nombre.toUpperCase(),
    enCostosFinancieros: row.enCostosFinancieros,
    enMargenContribucion: row.enMargenContribucion,
    fechaAcreditacionVariable: row.fechaAcreditacionVariable,
    alias: row.alias,
    aceptaCuotas: row.aceptaCuotas,
    habilitada: row.habilitada,
    cuotasConfig: cuotasConfigDesdeVinculos(row.cuotaVinculos),
    esCheque: false,
    entidadIds: row.entidades.map((e) => e.entidadId),
    entidadNombres: row.entidades.map((e) => e.entidad.nombre.toUpperCase()),
    entidadAlias: row.entidades.map(() => ""),
  };
}

function normalizarNombrePago(nombre: string): string {
  return nombre.trim().replace(/\s+/g, " ").toLocaleUpperCase("es-AR");
}

function mapDbError(error: unknown, fallback: string): string {
  if (
    error &&
    typeof error === "object" &&
    "code" in error &&
    typeof (error as { code?: unknown }).code === "string"
  ) {
    const code = (error as { code: string }).code;
    if (code === "P2002") return "Ya existe uno con ese nombre.";
    if (code === "P2003") {
      return "No se puede guardar: hay cobros o descuentos que usan esta forma de pago.";
    }
    if (code === "P2025") return "Forma de pago no encontrada.";
  }
  return error instanceof Error ? error.message : fallback;
}

const PAGOS_SEMILLA: {
  id: string;
  nombre: string;
  enCostosFinancieros: boolean;
  enMargenContribucion: boolean;
}[] = [
  {
    id: "clfinapago0000008efe",
    nombre: "EFECTIVO",
    enCostosFinancieros: false,
    enMargenContribucion: true,
  },
  {
    id: "clfinapago0000001deb",
    nombre: "DÉBITO",
    enCostosFinancieros: true,
    enMargenContribucion: true,
  },
  {
    id: "clfinapago0000002c01",
    nombre: "CRÉDITO",
    enCostosFinancieros: true,
    enMargenContribucion: true,
  },
];

async function resolverEntidadIdsExistentes(
  entidadIds: string[]
): Promise<ServiceResult<string[]>> {
  const unique = [...new Set(entidadIds)];
  if (unique.length === 0) {
    return { success: true, data: [] };
  }
  const encontradas = await prisma.finAnaCosFinaTerminalMarca.findMany({
    where: { id: { in: unique } },
    select: { id: true },
  });
  if (encontradas.length !== unique.length) {
    return { success: false, error: "Hay entidades inválidas." };
  }
  return { success: true, data: unique };
}

/**
 * Reescribe las cuotas de la forma. Sin `aceptaCuotas`, borra los vínculos.
 * Cada cuota de `cobros_cuotas` se repite en todas las entidades elegidas, con los mismos métodos.
 */
async function sincronizarCuotasFormaPago(
  tx: Prisma.TransactionClient,
  pagoId: string,
  input: {
    aceptaCuotas: boolean;
    entidadIds: string[];
    cuotas: { cuotaId: string; metodoIds: string[] }[];
  }
): Promise<void> {
  if (!input.aceptaCuotas || input.cuotas.length === 0 || input.entidadIds.length === 0) {
    await tx.cobrosCuotaVinculo.deleteMany({ where: { pagoId } });
    return;
  }

  const metodoIds = [...new Set(input.cuotas.flatMap((cuota) => cuota.metodoIds))];
  const metodos = await tx.cobrosMetodo.findMany({
    where: { id: { in: metodoIds }, habilitada: true },
    select: { id: true },
  });
  if (metodos.length !== metodoIds.length) {
    throw new Error("Hay métodos inválidos.");
  }
  const cuotaIds = [...new Set(input.cuotas.map((cuota) => cuota.cuotaId))];
  const cuotas = await tx.cobrosCuota.findMany({
    where: { id: { in: cuotaIds }, habilitada: true },
    select: { id: true },
  });
  if (cuotas.length !== cuotaIds.length) {
    throw new Error("Hay cuotas inválidas.");
  }

  const deseados: { cuotaId: string; entidadId: string; metodoIds: string[] }[] = [];
  for (const cuota of input.cuotas) {
    const ids = [...new Set(cuota.metodoIds)];
    for (const entidadId of input.entidadIds) {
      deseados.push({ cuotaId: cuota.cuotaId, entidadId, metodoIds: ids });
    }
  }

  await tx.cobrosCuotaVinculo.deleteMany({ where: { pagoId } });
  if (deseados.length === 0) return;
  await tx.cobrosCuotaVinculo.createMany({
    data: deseados.map((fila) => ({
      cuotaId: fila.cuotaId,
      pagoId,
      entidadId: fila.entidadId,
    })),
  });
  const metodosFilas = deseados.flatMap((fila) =>
    fila.metodoIds.map((metodoId) => ({
      cuotaId: fila.cuotaId,
      pagoId,
      entidadId: fila.entidadId,
      metodoId,
    }))
  );
  if (metodosFilas.length > 0) {
    await tx.cobrosCuotaVinculoMetodo.createMany({ data: metodosFilas });
  }
}

export async function ensureFinAnaCosFinaPagosSeed(): Promise<void> {
  const count = await prisma.finAnaCosFinaPagoCat.count();
  if (count > 0) return;

  await prisma.finAnaCosFinaPagoCat.createMany({
    data: PAGOS_SEMILLA,
    skipDuplicates: true,
  });

  const entidades = await prisma.finAnaCosFinaTerminalMarca.findMany({
    select: { id: true },
  });
  if (entidades.length === 0) return;

  const pagos = await prisma.finAnaCosFinaPagoCat.findMany({ select: { id: true } });
  await prisma.cobrosFormaPagoEntidad.createMany({
    data: pagos.flatMap((p) =>
      entidades.map((e) => ({ pagoId: p.id, entidadId: e.id }))
    ),
    skipDuplicates: true,
  });
}

export async function listarFinAnaCosFinaPagos(): Promise<FinAnaCosFinaPagoItem[]> {
  await ensureFinAnaCosFinaPagosSeed();
  const rows = await prisma.finAnaCosFinaPagoCat.findMany({
    orderBy: [{ nombre: "asc" }],
    select: pagoSelect,
  });
  return rows.map(mapPago);
}

export async function crearFinAnaCosFinaPago(
  input: CrearFinAnaCosFinaPagoInput
): Promise<ServiceResult<FinAnaCosFinaPagoItem>> {
  const nombre = normalizarNombrePago(input.nombre);
  if (!nombre) {
    return { success: false, error: "El nombre no puede quedar vacío." };
  }

  const entidadesOk = await resolverEntidadIdsExistentes(input.entidadIds);
  if (!entidadesOk.success) return entidadesOk;
  const entidadIds = entidadesOk.data;

  try {
    const pago = await prisma.$transaction(async (tx) => {
      const created = await tx.finAnaCosFinaPagoCat.create({
        data: {
          nombre,
          enCostosFinancieros: true,
          enMargenContribucion: true,
          alias: input.alias,
          aceptaCuotas: input.aceptaCuotas,
          habilitada: input.habilitada,
          entidades:
            entidadIds.length === 0
              ? undefined
              : {
                  create: entidadIds.map((entidadId) => ({ entidadId })),
                },
        },
        select: { id: true },
      });

      await sincronizarCuotasFormaPago(tx, created.id, {
        aceptaCuotas: input.aceptaCuotas,
        entidadIds,
        cuotas: input.aceptaCuotas ? input.cuotas : [],
      });
      await sincronizarMatrizFinAnaCosFina(tx);
      return tx.finAnaCosFinaPagoCat.findUniqueOrThrow({
        where: { id: created.id },
        select: pagoSelect,
      });
    });

    return { success: true, data: mapPago(pago) };
  } catch (error: unknown) {
    return {
      success: false,
      error: mapDbError(error, "No se pudo crear la forma de pago."),
    };
  }
}

export async function editarFinAnaCosFinaPago(
  input: EditarFinAnaCosFinaPagoInput
): Promise<ServiceResult<FinAnaCosFinaPagoItem>> {
  const nombre = normalizarNombrePago(input.nombre);
  if (!nombre) {
    return { success: false, error: "El nombre no puede quedar vacío." };
  }

  const entidadesOk = await resolverEntidadIdsExistentes(input.entidadIds);
  if (!entidadesOk.success) return entidadesOk;
  const entidadIds = entidadesOk.data;

  const actuales = await prisma.cobrosFormaPagoEntidad.findMany({
    where: { pagoId: input.id },
    select: { entidadId: true },
  });
  const quitadas = actuales
    .map((row) => row.entidadId)
    .filter((entidadId) => !entidadIds.includes(entidadId));

  try {
    const updated = await prisma.$transaction(async (tx) => {
      const existing = await tx.finAnaCosFinaPagoCat.findUnique({
        where: { id: input.id },
        select: { id: true },
      });
      if (!existing) {
        throw Object.assign(new Error("Forma de pago no encontrada."), { code: "P2025" });
      }

      if (entidadIds.length === 0) {
        await tx.cobrosFormaPagoEntidad.deleteMany({ where: { pagoId: input.id } });
      } else {
        await tx.cobrosFormaPagoEntidad.deleteMany({
          where: {
            pagoId: input.id,
            entidadId: { notIn: entidadIds },
          },
        });
        await tx.cobrosFormaPagoEntidad.createMany({
          data: entidadIds.map((entidadId) => ({ pagoId: input.id, entidadId })),
          skipDuplicates: true,
        });
      }

      if (quitadas.length > 0) {
        await tx.cobrosCuotaVinculo.deleteMany({
          where: { pagoId: input.id, entidadId: { in: quitadas } },
        });
      }

      await tx.finAnaCosFinaPagoCat.update({
        where: { id: input.id },
        data: {
          nombre,
          alias: input.alias,
          aceptaCuotas: input.aceptaCuotas,
          habilitada: input.habilitada,
        },
      });

      await sincronizarCuotasFormaPago(tx, input.id, {
        aceptaCuotas: input.aceptaCuotas,
        entidadIds,
        cuotas: input.aceptaCuotas ? input.cuotas : [],
      });
      await sincronizarMatrizFinAnaCosFina(tx);
      return tx.finAnaCosFinaPagoCat.findUniqueOrThrow({
        where: { id: input.id },
        select: pagoSelect,
      });
    });

    return { success: true, data: mapPago(updated) };
  } catch (error: unknown) {
    return {
      success: false,
      error: mapDbError(error, "No se pudo editar la forma de pago."),
    };
  }
}

export async function deshabilitarFinAnaCosFinaPago(
  id: string
): Promise<ServiceResult<FinAnaCosFinaPagoItem>> {
  try {
    const updated = await prisma.finAnaCosFinaPagoCat.update({
      where: { id },
      data: { habilitada: false },
      select: pagoSelect,
    });
    return { success: true, data: mapPago(updated) };
  } catch (error: unknown) {
    return {
      success: false,
      error: mapDbError(error, "No se pudo deshabilitar la forma de pago."),
    };
  }
}

export async function eliminarFinAnaCosFinaPago(
  id: string
): Promise<ServiceResult<void>> {
  try {
    const count = await prisma.finAnaCosFinaPagoCat.count();
    if (count <= 1) {
      return {
        success: false,
        error: "Debe quedar al menos una forma de pago.",
      };
    }

    const [cobros, descuentos, cxFin] = await Promise.all([
      prisma.tesoreriaMovimiento.count({ where: { pagoId: id } }),
      prisma.descPromoFormaPago.count({ where: { pagoId: id } }),
      prisma.balCxFinanciero.count({ where: { pagoId: id } }),
    ]);
    const hayCobros = cobros > 0 || cxFin > 0;
    if (hayCobros && descuentos > 0) {
      return {
        success: false,
        error:
          "No se puede eliminar: hay cobros registrados y descuentos que usan esta forma de pago.",
      };
    }
    if (hayCobros) {
      return {
        success: false,
        error: "No se puede eliminar: hay cobros registrados con esta forma de pago.",
      };
    }
    if (descuentos > 0) {
      return {
        success: false,
        error: "No se puede eliminar: hay descuentos que usan esta forma de pago.",
      };
    }

    await prisma.finAnaCosFinaPagoCat.delete({ where: { id } });
    return { success: true, data: undefined };
  } catch (error: unknown) {
    return {
      success: false,
      error: mapDbError(error, "No se pudo eliminar la forma de pago."),
    };
  }
}

const METODO_SELECT = {
  id: true,
  nombre: true,
} as const;

function mapMetodo(row: { id: string; nombre: string }): CobrosMetodoItem {
  return {
    id: row.id,
    nombre: row.nombre.toLocaleUpperCase("es-AR"),
  };
}

export async function listarCobrosMetodos(): Promise<CobrosMetodoItem[]> {
  const rows = await prisma.cobrosMetodo.findMany({
    where: { habilitada: true },
    orderBy: { nombre: "asc" },
    select: METODO_SELECT,
  });
  return rows.map(mapMetodo);
}

export async function crearCobrosMetodo(
  input: CrearCobrosMetodoInput
): Promise<ServiceResult<CobrosMetodoItem>> {
  try {
    const row = await prisma.cobrosMetodo.create({
      data: { nombre: input.nombre },
      select: METODO_SELECT,
    });
    return { success: true, data: mapMetodo(row) };
  } catch (error: unknown) {
    return { success: false, error: mapDbError(error, "No se pudo crear el método.") };
  }
}

export async function editarCobrosMetodo(
  input: EditarCobrosMetodoInput
): Promise<ServiceResult<CobrosMetodoItem>> {
  try {
    const row = await prisma.cobrosMetodo.update({
      where: { id: input.id },
      data: { nombre: input.nombre },
      select: METODO_SELECT,
    });
    return { success: true, data: mapMetodo(row) };
  } catch (error: unknown) {
    return { success: false, error: mapDbError(error, "No se pudo editar el método.") };
  }
}

export async function eliminarCobrosMetodo(id: string): Promise<ServiceResult<void>> {
  try {
    await prisma.cobrosMetodo.delete({ where: { id } });
    return { success: true, data: undefined };
  } catch (error: unknown) {
    return { success: false, error: mapDbError(error, "No se pudo eliminar el método.") };
  }
}
