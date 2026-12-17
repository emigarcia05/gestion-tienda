/**
 * Tabla de vinculación `fin_ana_mc_marcacion`: una fila por marcación entera 0…300.
 * Actualizar marcación reescribe la categoría y el M.C. POND. PROM. de cada fila.
 * El ítem no guarda una copia: su clave es el PORC. UTILIDAD de la lista 1 - GENERAL.
 */
import {
  MC_GRAFICO_PORC_UTILIDAD_MAX,
  MC_GRAFICO_PORC_UTILIDAD_MIN,
  mcPondPromedioDeMarcacion,
} from "@/lib/finAnaMargenContribucion";
import {
  filasHabilitadasColumnasMargenContribucion,
  todasLasColumnasMargenContribucion,
} from "@/lib/finAnaMcColumnas";
import { resolverParametrosFormulaMargenContribucion } from "@/lib/finAnaMcFormulas";
import { resolverCategoriaMargenPxListas } from "@/lib/pxListasPreciosCategoria";
import { prisma } from "@/lib/prisma";
import { listarFinAnaCosFina } from "@/services/finAnaCosFina.service";
import { listarFinAnaMcCategorias } from "@/services/finAnaMcCategorias.service";
import { listarFormulasMargenContribucion } from "@/services/finAnaMcFormulas.service";
import { listarAjustesMargenContribucion } from "@/services/margenContribucionDesc.service";
import type { SimularMcPondPromedioInput } from "@/lib/validations/margenContribucionDesc";
import type { ServiceResult } from "@/types";

/** No entra en el editor de fórmulas: es el mix de ventas, no un coeficiente. */
export const CODIGO_PARTICIPACION_CON_IVA = "PARTICIPACION_CON_IVA";

const PARTICIPACION_DEFAULT = 50;

export type ResultadoSimulacionMcPondProm = {
  /** Filas de marcación reescritas (0…300). */
  filas: number;
};

function participacionValida(valor: number): boolean {
  return Number.isInteger(valor) && valor >= 0 && valor <= 100;
}

/** Guarda el % de venta con IVA sin reescribir la tabla de marcaciones. */
export async function guardarParticipacionConIvaPct(
  participacionConIvaPct: number
): Promise<ServiceResult<{ participacionConIvaPct: number }>> {
  if (!participacionValida(participacionConIvaPct)) {
    return { success: false, error: "El % de venta con IVA tiene que ser un entero de 0 a 100." };
  }
  try {
    await prisma.finAnaMcFormula.upsert({
      where: { codigo: CODIGO_PARTICIPACION_CON_IVA },
      create: {
        id: "fin_mc_form_participacion_con_iva",
        codigo: CODIGO_PARTICIPACION_CON_IVA,
        etiqueta: "PARTICIPACION VTA CON IVA",
        valor: participacionConIvaPct,
        orden: 40,
      },
      update: { valor: participacionConIvaPct },
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Error al guardar el % de IVA.";
    return { success: false, error: msg };
  }
  return { success: true, data: { participacionConIvaPct } };
}

/** % de venta con IVA guardado. Sin fila, 50. */
export async function leerParticipacionConIvaPct(): Promise<number> {
  const row = await prisma.finAnaMcFormula.findUnique({
    where: { codigo: CODIGO_PARTICIPACION_CON_IVA },
    select: { valor: true },
  });
  if (!row) return PARTICIPACION_DEFAULT;
  const n = Number(row.valor);
  return participacionValida(n) ? n : PARTICIPACION_DEFAULT;
}

/**
 * Reescribe categoría y M.C. POND. PROM. de cada marcación 0…300 y guarda el % de venta.
 */
export async function simularMcPondPromedio(
  input: SimularMcPondPromedioInput
): Promise<ServiceResult<ResultadoSimulacionMcPondProm>> {
  if (!participacionValida(input.participacionConIvaPct)) {
    return { success: false, error: "El % de venta con IVA tiene que ser un entero de 0 a 100." };
  }

  const [filasCx, ajustes, formulas, categorias] = await Promise.all([
    listarFinAnaCosFina(),
    listarAjustesMargenContribucion(),
    listarFormulasMargenContribucion(),
    listarFinAnaMcCategorias(),
  ]);

  const participaciones = { ...ajustes.participaciones };
  for (const fila of input.participaciones) {
    participaciones[fila.cxFinId] = fila.participacionPct;
  }

  const columnas = todasLasColumnasMargenContribucion(
    filasHabilitadasColumnasMargenContribucion(filasCx)
  );
  if (columnas.length === 0) {
    return { success: false, error: "Hace falta al menos una forma de pago habilitada." };
  }

  const sumaParticipacion = columnas.reduce(
    (suma, columna) => suma + (participaciones[columna.id] ?? 0),
    0
  );
  if (sumaParticipacion !== 100) {
    return {
      success: false,
      error: "La suma de los % de las formas de pago tiene que ser 100.",
    };
  }

  const formulaParams = resolverParametrosFormulaMargenContribucion(formulas);
  const participacionConIvaPct = input.participacionConIvaPct;
  const participacionSinIvaPct = 100 - participacionConIvaPct;
  const filas: { marcacion: number; categoria: string | null; mcPondProm: number | null }[] = [];

  for (
    let marcacion = MC_GRAFICO_PORC_UTILIDAD_MIN;
    marcacion <= MC_GRAFICO_PORC_UTILIDAD_MAX;
    marcacion += 1
  ) {
    const categoria = resolverCategoriaMargenPxListas(marcacion, categorias);
    const mc = mcPondPromedioDeMarcacion({
      porcUtilidadPct: marcacion,
      columnas,
      descuentoPctPorColumna: ajustes.descuentos,
      participacionPctPorColumna: participaciones,
      pxLista: formulaParams.pxListaCIva,
      formulas: formulaParams,
      participacionConIvaPct,
      participacionSinIvaPct,
    });
    filas.push({
      marcacion,
      categoria: categoria === "" ? null : categoria,
      mcPondProm: mc,
    });
  }

  await prisma.$transaction(async (tx) => {
    for (const fila of input.participaciones) {
      await tx.margenContribucionDesc.upsert({
        where: { cxFinId: fila.cxFinId },
        create: { cxFinId: fila.cxFinId, participacionPct: fila.participacionPct },
        update: { participacionPct: fila.participacionPct },
      });
    }
    await tx.finAnaMcFormula.upsert({
      where: { codigo: CODIGO_PARTICIPACION_CON_IVA },
      create: {
        id: "fin_mc_form_participacion_con_iva",
        codigo: CODIGO_PARTICIPACION_CON_IVA,
        etiqueta: "PARTICIPACION VTA CON IVA",
        valor: participacionConIvaPct,
        orden: 40,
      },
      update: { valor: participacionConIvaPct },
    });
    await tx.finAnaMcMarcacion.deleteMany();
    await tx.finAnaMcMarcacion.createMany({ data: filas });
  });

  return { success: true, data: { filas: filas.length } };
}
