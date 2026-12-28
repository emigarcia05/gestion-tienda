import { Prisma } from "@prisma/client";
import { decimalToNumber } from "@/lib/factura";
import { prisma } from "@/lib/prisma";
import type { ActualizarFinAnaCosFinaInput } from "@/lib/validations/finAnaCosFina";
import { ensureFinAnaCosFinaTerminalesMarcasSeed } from "@/services/finAnaCosFinaTerminalMarca.service";
import { ensureFinAnaCosFinaPagosSeed } from "@/services/finAnaCosFinaPago.service";
import {
  claveMatrizFinAnaCosFina,
  deseadosMatrizFinAnaCosFina,
  sincronizarMatrizFinAnaCosFina,
} from "@/services/finAnaCosFinaMatriz.service";

export type FinAnaCosFinaItem = {
  id: string;
  habilitado: boolean;
  impCheque: boolean;
  terminalId: string | null;
  terminalNombre: string;
  terminalOrden: number;
  pagoId: string;
  pagoNombre: string;
  cuotaId: string | null;
  /** Etiqueta del catálogo `cobros_cuotas.cuotas`; null si el par todavía no tiene cuota. */
  cuotas: string | null;
  /** Métodos aceptados en esta cuota (`cobros_cuota_vinculo_metodos`). Vacío si la fila no tiene cuota. */
  metodoNombres: string[];
  diasAcreditacion: number | null;
  arancel: number;
  costoFinanciero: number;
};

const FIN_ANA_COS_FINA_SELECT = {
  id: true,
  habilitado: true,
  impCheque: true,
  terminalId: true,
  pagoId: true,
  cuotaId: true,
  diasAcreditacion: true,
  arancel: true,
  costoFinanciero: true,
  terminal: {
    select: {
      nombre: true,
      orden: true,
    },
  },
  pago: { select: { nombre: true } },
  cuota: { select: { cuotas: true } },
} as const;

type FinAnaCosFinaRow = {
  id: string;
  habilitado: boolean;
  impCheque: boolean;
  terminalId: string | null;
  pagoId: string;
  cuotaId: string | null;
  diasAcreditacion: number | null;
  arancel: Prisma.Decimal;
  costoFinanciero: Prisma.Decimal;
  terminal: { nombre: string; orden: number } | null;
  pago: { nombre: string };
  cuota: { cuotas: string } | null;
};

function mapRow(
  row: FinAnaCosFinaRow,
  metodosPorClave: ReadonlyMap<string, string[]>
): FinAnaCosFinaItem {
  return {
    id: row.id,
    habilitado: row.habilitado,
    impCheque: row.impCheque,
    terminalId: row.terminalId,
    terminalNombre: row.terminal ? row.terminal.nombre.toUpperCase() : "",
    terminalOrden: row.terminal?.orden ?? 0,
    pagoId: row.pagoId,
    pagoNombre: row.pago.nombre.toUpperCase(),
    cuotaId: row.cuotaId,
    cuotas: row.cuota?.cuotas ?? null,
    metodoNombres:
      metodosPorClave.get(
        claveMatrizFinAnaCosFina(row.terminalId, row.pagoId, row.cuotaId)
      ) ?? [],
    diasAcreditacion: row.diasAcreditacion,
    arancel: decimalToNumber(row.arancel),
    costoFinanciero: decimalToNumber(row.costoFinanciero),
  };
}

function sortItems(items: FinAnaCosFinaItem[]): FinAnaCosFinaItem[] {
  return [...items].sort((a, b) => {
    const byPago = a.pagoNombre.localeCompare(b.pagoNombre, "es", { sensitivity: "base" });
    if (byPago !== 0) return byPago;
    const byEntidad = a.terminalNombre.localeCompare(b.terminalNombre, "es", {
      sensitivity: "base",
    });
    if (byEntidad !== 0) return byEntidad;
    return (a.cuotas ?? "").localeCompare(b.cuotas ?? "", "es", { sensitivity: "base" });
  });
}

/** Sincroniza la matriz con la combinación vigente. */
async function ensureFinAnaCosFinaSeed(): Promise<void> {
  await ensureFinAnaCosFinaTerminalesMarcasSeed();
  await ensureFinAnaCosFinaPagosSeed();
  await prisma.$transaction((tx) => sincronizarMatrizFinAnaCosFina(tx));
}

async function metodosAceptadosPorClave(): Promise<Map<string, string[]>> {
  const links = await prisma.cobrosCuotaVinculoMetodo.findMany({
    where: { metodo: { habilitada: true } },
    select: {
      cuotaId: true,
      pagoId: true,
      entidadId: true,
      metodo: { select: { nombre: true } },
    },
    orderBy: { metodo: { nombre: "asc" } },
  });
  const map = new Map<string, string[]>();
  for (const link of links) {
    const clave = claveMatrizFinAnaCosFina(link.entidadId, link.pagoId, link.cuotaId);
    const lista = map.get(clave) ?? [];
    lista.push(link.metodo.nombre.toLocaleUpperCase("es-AR"));
    map.set(clave, lista);
  }
  return map;
}

export async function listarFinAnaCosFina(): Promise<FinAnaCosFinaItem[]> {
  await ensureFinAnaCosFinaSeed();
  const deseados = await deseadosMatrizFinAnaCosFina(prisma);
  const [rows, metodosPorClave] = await Promise.all([
    deseados.length === 0
      ? Promise.resolve([])
      : prisma.finAnaCosFina.findMany({
          where: {
            OR: deseados.map((d) => ({
              terminalId: d.terminalId,
              pagoId: d.pagoId,
              cuotaId: d.cuotaId,
            })),
          },
          select: FIN_ANA_COS_FINA_SELECT,
        }),
    metodosAceptadosPorClave(),
  ]);
  return sortItems(rows.map((row) => mapRow(row, metodosPorClave)));
}

export async function actualizarFinAnaCosFina(
  input: ActualizarFinAnaCosFinaInput
): Promise<FinAnaCosFinaItem> {
  const { id, campos } = input;
  const data: Prisma.FinAnaCosFinaUpdateInput = {};

  if (campos.habilitado !== undefined) {
    data.habilitado = campos.habilitado;
  }
  if (campos.impCheque !== undefined) {
    data.impCheque = campos.impCheque;
  }
  if (campos.diasAcreditacion !== undefined) {
    data.diasAcreditacion = campos.diasAcreditacion;
  }
  if (campos.arancel !== undefined) {
    data.arancel = new Prisma.Decimal(campos.arancel);
  }
  if (campos.costoFinanciero !== undefined) {
    data.costoFinanciero = new Prisma.Decimal(campos.costoFinanciero);
  }

  const updated = await prisma.finAnaCosFina.update({
    where: { id },
    data,
    select: FIN_ANA_COS_FINA_SELECT,
  });
  const metodosPorClave = await metodosAceptadosPorClave();

  return mapRow(updated, metodosPorClave);
}
