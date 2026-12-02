import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import type { CobrosMetodoItem, FinAnaCosFinaPagoItem } from "@/lib/finAnaCosFinaPagos";
import type {
  CrearCobrosMetodoInput,
  CrearFinAnaCosFinaPagoInput,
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
  entidades: {
    orderBy: { entidad: { nombre: "asc" as const } },
    select: {
      entidadId: true,
      entidad: { select: { nombre: true } },
    },
  },
  metodos: {
    orderBy: { metodo: { nombre: "asc" as const } },
    select: {
      metodoId: true,
      metodo: { select: { nombre: true } },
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
  entidades: { entidadId: string; entidad: { nombre: string } }[];
  metodos: { metodoId: string; metodo: { nombre: string } }[];
};

function mapPago(row: PagoRowConEntidades): FinAnaCosFinaPagoItem {
  return {
    id: row.id,
    nombre: row.nombre.toUpperCase(),
    enCostosFinancieros: row.enCostosFinancieros,
    enMargenContribucion: row.enMargenContribucion,
    fechaAcreditacionVariable: row.fechaAcreditacionVariable,
    alias: row.alias,
    aceptaCuotas: row.aceptaCuotas,
    esCheque: false,
    entidadIds: row.entidades.map((e) => e.entidadId),
    entidadNombres: row.entidades.map((e) => e.entidad.nombre.toUpperCase()),
    entidadAlias: row.entidades.map(() => ""),
    metodoIds: row.metodos.map((m) => m.metodoId),
    metodoNombres: row.metodos.map((m) => m.metodo.nombre.toUpperCase()),
  };
}

async function assertMetodos(
  tx: Prisma.TransactionClient,
  metodoIds: string[]
): Promise<string | null> {
  if (metodoIds.length === 0) return null;
  const filas = await tx.cobrosMetodo.findMany({
    where: { id: { in: metodoIds }, habilitada: true },
    select: { id: true },
  });
  if (filas.length !== new Set(metodoIds).size) return "Hay un método que no existe.";
  return null;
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
      const metodosError = await assertMetodos(tx, input.metodoIds);
      if (metodosError) throw new Error(metodosError);
      const created = await tx.finAnaCosFinaPagoCat.create({
        data: {
          nombre,
          enCostosFinancieros: true,
          enMargenContribucion: true,
          alias: input.alias,
          aceptaCuotas: input.aceptaCuotas,
          entidades:
            entidadIds.length === 0
              ? undefined
              : {
                  create: entidadIds.map((entidadId) => ({ entidadId })),
                },
          metodos:
            input.metodoIds.length === 0
              ? undefined
              : {
                  create: input.metodoIds.map((metodoId) => ({ metodoId })),
                },
        },
        select: pagoSelect,
      });

      await sincronizarMatrizFinAnaCosFina(tx);
      return created;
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
  if (quitadas.length > 0) {
    const usadas = await prisma.finAnaCosFina.findMany({
      where: {
        pagoId: input.id,
        terminalId: { in: quitadas },
        movimientosTesoreria: { some: {} },
      },
      select: { terminal: { select: { nombre: true } } },
    });
    const nombres: string[] = [];
    for (const fila of usadas) {
      const nombre = fila.terminal?.nombre.toLocaleUpperCase("es-AR");
      if (nombre && !nombres.includes(nombre)) nombres.push(nombre);
    }
    if (nombres.length > 0) {
      return {
        success: false,
        error: `No se puede quitar ${nombres.join(", ")}: hay cobros registrados con esa forma de pago.`,
      };
    }
  }

  try {
    const updated = await prisma.$transaction(async (tx) => {
      const existing = await tx.finAnaCosFinaPagoCat.findUnique({
        where: { id: input.id },
        select: { id: true },
      });
      if (!existing) {
        throw Object.assign(new Error("Forma de pago no encontrada."), { code: "P2025" });
      }

      const metodosError = await assertMetodos(tx, input.metodoIds);
      if (metodosError) throw new Error(metodosError);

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

      await tx.cobrosFormaPagoMetodo.deleteMany({ where: { pagoId: input.id } });
      if (input.metodoIds.length > 0) {
        await tx.cobrosFormaPagoMetodo.createMany({
          data: input.metodoIds.map((metodoId) => ({ pagoId: input.id, metodoId })),
        });
      }

      const row = await tx.finAnaCosFinaPagoCat.update({
        where: { id: input.id },
        data: {
          nombre,
          alias: input.alias,
          aceptaCuotas: input.aceptaCuotas,
        },
        select: pagoSelect,
      });

      await sincronizarMatrizFinAnaCosFina(tx);
      return row;
    });

    return { success: true, data: mapPago(updated) };
  } catch (error: unknown) {
    return {
      success: false,
      error: mapDbError(error, "No se pudo editar la forma de pago."),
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

export async function listarCobrosMetodos(): Promise<CobrosMetodoItem[]> {
  const rows = await prisma.cobrosMetodo.findMany({
    where: { habilitada: true },
    orderBy: [{ orden: "asc" }, { nombre: "asc" }],
    select: { id: true, nombre: true },
  });
  return rows.map((row) => ({ id: row.id, nombre: row.nombre.toLocaleUpperCase("es-AR") }));
}

export async function crearCobrosMetodo(
  input: CrearCobrosMetodoInput
): Promise<ServiceResult<CobrosMetodoItem>> {
  try {
    const row = await prisma.cobrosMetodo.create({
      data: { nombre: input.nombre },
      select: { id: true, nombre: true },
    });
    return {
      success: true,
      data: { id: row.id, nombre: row.nombre.toLocaleUpperCase("es-AR") },
    };
  } catch (error: unknown) {
    return { success: false, error: mapDbError(error, "No se pudo crear el método.") };
  }
}
