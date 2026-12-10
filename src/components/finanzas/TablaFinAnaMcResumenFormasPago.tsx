"use client";

import { useMemo } from "react";
import { BotoneraStepperVertical } from "@/components/shared/EnteroStepperInput";
import {
  EmptyTableRow,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { LINEA_CABEZAL_SECUNDARIA_MC } from "@/components/finanzas/TablaFinAnaMargenContribucion";
import {
  ETIQUETA_PAR_ESCENARIOS_MC,
  FIN_ANA_MC_DESCUENTO_MAX,
  FIN_ANA_MC_DESCUENTO_MIN,
  calcularValoresMargenContribucion,
  cxFinancieroRatioMargenContribucion,
  fmtParEscenariosMargenContribucion,
  fmtPctHastaUnDecimalMargenContribucion,
  mcFinalPromedioPct,
  mcMargenContribucionPorFormaPago,
  mcMezclaVentasPct,
  mcPonderadoMargenContribucionPorFormaPago,
  sumaCostosRatioMargenContribucionPorFormaPago,
  type ParametrosFormulaMargenContribucion,
  type ValoresCalculadosMargenContribucion,
} from "@/lib/finAnaMargenContribucion";
import type { ColumnaMargenContribucion } from "@/lib/finAnaMcColumnas";
import { cn } from "@/lib/utils";

const PASO_DESCUENTO = 5;

interface Props {
  /** Filas visibles. Sin filtro de forma, son todas las habilitadas. */
  columnas: ColumnaMargenContribucion[];
  /** Universo del PROM. de M.C. ponderado: no cambia al filtrar la vista. */
  columnasParaPromedio: ColumnaMargenContribucion[];
  descuentoPctPorColumna: Record<string, number>;
  onDescuentoColumnaChange: (columnaId: string, descuentoPct: number) => void;
  porcUtilidadPct: number | null;
  pxLista: number;
  formulaParams: ParametrosFormulaMargenContribucion;
  participacionConIvaPct: number;
  participacionSinIvaPct: number;
  /** Orden fijado con ORDENAR. `null` mantiene el orden de `columnas`. */
  ordenIds?: readonly string[] | null;
}

type EscenarioFila = {
  costos: number | null;
  impuestos: number | null;
  cxMercaderia: number | null;
  cxFin: number | null;
  mc: number | null;
  mcNeto: number | null;
};

function fmtDescuento(valor: number): string {
  return `${valor.toLocaleString("es-AR")}%`;
}

function escenarioDe(
  calculados: ValoresCalculadosMargenContribucion,
  cxFinPct: number
): EscenarioFila {
  const hayVenta = calculados.precioVenta > 0;
  return {
    costos: sumaCostosRatioMargenContribucionPorFormaPago(calculados, cxFinPct),
    impuestos: hayVenta ? calculados.iva + calculados.iibb : null,
    cxMercaderia: calculados.cxMercaderia,
    cxFin: hayVenta ? cxFinancieroRatioMargenContribucion(cxFinPct) : null,
    mc: mcMargenContribucionPorFormaPago(calculados, cxFinPct),
    mcNeto: mcPonderadoMargenContribucionPorFormaPago(calculados, cxFinPct),
  };
}

function CeldaPar({
  conIva,
  sinIva,
  escala = "ratio",
  className,
}: {
  conIva: number | null;
  sinIva: number | null;
  escala?: "ratio" | "base100";
  className?: string;
}) {
  return (
    <TableCell
      className={cn("celda-datos celda-numero px-2 py-1 tabular-nums", className)}
      title={ETIQUETA_PAR_ESCENARIOS_MC}
    >
      {fmtParEscenariosMargenContribucion(conIva, sinIva, escala)}
    </TableCell>
  );
}

/**
 * Grilla fija de Margen Contribución: una fila por forma de pago.
 * El descuento es por fila. El PROM. de M.C. ponderado usa todas las formas.
 */
export default function TablaFinAnaMcResumenFormasPago({
  columnas,
  columnasParaPromedio,
  descuentoPctPorColumna,
  onDescuentoColumnaChange,
  porcUtilidadPct,
  pxLista,
  formulaParams,
  participacionConIvaPct,
  participacionSinIvaPct,
  ordenIds = null,
}: Props) {
  const calculo = useMemo(() => {
    function filasDe(lista: ColumnaMargenContribucion[]) {
      return lista
        .map((columna) => {
          const descuentoPct = descuentoPctPorColumna[columna.id] ?? 0;
          const base = {
            pxLista,
            descuentoPct,
            porcUtilidadPct,
            formulas: formulaParams,
          };
          const conIva = escenarioDe(
            calcularValoresMargenContribucion({ ...base, tipoComprobante: "FACTURA_A" }),
            columna.cxFinPctPorTipo.FACTURA_A
          );
          const sinIva = escenarioDe(
            calcularValoresMargenContribucion({ ...base, tipoComprobante: "FACTURA_C" }),
            columna.cxFinPctPorTipo.FACTURA_C
          );
          const ponderado = mcMezclaVentasPct(
            conIva.mc,
            sinIva.mc,
            participacionConIvaPct,
            participacionSinIvaPct
          );
          return { columna, descuentoPct, conIva, sinIva, ponderado };
        });
    }

    const todas = filasDe(columnasParaPromedio);
    const visibles = new Set(columnas.map((columna) => columna.id));
    const enVista = todas.filter((fila) => visibles.has(fila.columna.id));
    const pos = ordenIds ? new Map(ordenIds.map((id, index) => [id, index])) : null;
    const filas = pos
      ? [...enVista].sort((a, b) => {
          const ia = pos.get(a.columna.id);
          const ib = pos.get(b.columna.id);
          if (ia == null && ib == null) return 0;
          if (ia == null) return 1;
          if (ib == null) return -1;
          return ia - ib;
        })
      : enVista;
    return {
      filas,
      promPonderado: mcFinalPromedioPct(todas.map((fila) => fila.ponderado)),
    };
  }, [
    columnas,
    columnasParaPromedio,
    descuentoPctPorColumna,
    porcUtilidadPct,
    pxLista,
    formulaParams,
    participacionConIvaPct,
    participacionSinIvaPct,
    ordenIds,
  ]);

  const { filas, promPonderado } = calculo;

  function cambiarDescuento(id: string, actual: number, delta: number) {
    const siguiente = Math.min(
      FIN_ANA_MC_DESCUENTO_MAX,
      Math.max(FIN_ANA_MC_DESCUENTO_MIN, actual + delta)
    );
    if (siguiente === actual) return;
    onDescuentoColumnaChange(id, siguiente);
  }

  return (
    <div className="contenedor-tabla-gestion min-w-0 w-full">
      <Table variant="compact" scrollX={false} className="tabla-fin-ana-mc-resumen">
        <colgroup>
          <col />
          <col className="w-[7.5rem]" />
          <col className="w-[8rem]" />
          <col className="w-[8rem]" />
          <col className="w-[8rem]" />
          <col className="w-[7rem]" />
          <col className="w-[7.5rem]" />
          <col className="w-[7.5rem]" />
        </colgroup>
        <TableHeader>
          <TableRow>
            <TableHead rowSpan={2} className="font-bold">
              FORMA DE PAGO
            </TableHead>
            <TableHead rowSpan={2} className="font-bold">
              DESC.
            </TableHead>
            <TableHead colSpan={3} className="tabla-bloque-secundario-head">
              MARGEN DE CONTRIBUCIÓN
            </TableHead>
            <TableHead colSpan={3} className="tabla-bloque-secundario-head-divider">
              COSTOS
            </TableHead>
          </TableRow>
          <TableRow className="tabla-thead-segunda-fila">
            <TableHead className="font-bold" title={`PROM. ${fmtPctHastaUnDecimalMargenContribucion(promPonderado)}`}>
              <span className="block">M.C POND.</span>
              <span className={LINEA_CABEZAL_SECUNDARIA_MC}>
                {`PROM. ${fmtPctHastaUnDecimalMargenContribucion(promPonderado)}`}
              </span>
            </TableHead>
            <TableHead title={ETIQUETA_PAR_ESCENARIOS_MC}>M.C NETO</TableHead>
            <TableHead title={ETIQUETA_PAR_ESCENARIOS_MC}>M.C BRUTO</TableHead>
            <TableHead className="tabla-bloque-secundario-head-divider" title={ETIQUETA_PAR_ESCENARIOS_MC}>
              IMP.
            </TableHead>
            <TableHead title={ETIQUETA_PAR_ESCENARIOS_MC}>CX. MERC.</TableHead>
            <TableHead title={ETIQUETA_PAR_ESCENARIOS_MC}>CX. FINAN.</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {filas.length === 0 ? (
            <EmptyTableRow colSpan={8} message="Sin formas de pago habilitadas" />
          ) : (
            filas.map(({ columna, descuentoPct, conIva, sinIva, ponderado }) => (
              <TableRow key={columna.id} className="tabla-fila-altura-auto">
                <TableCell className="celda-datos px-2 py-1 leading-tight" title={columna.etiqueta}>
                  <div className="flex min-w-0 items-center gap-1.5">
                    <span
                      className="size-2 shrink-0 rounded-full"
                      style={{ backgroundColor: columna.color }}
                      aria-hidden
                    />
                    <div className="min-w-0 flex-1 text-center">
                      <span
                        className={cn(
                          LINEA_CABEZAL_SECUNDARIA_MC,
                          "text-muted-foreground",
                          !columna.cuotaEtiqueta && "invisible"
                        )}
                      >
                        {columna.cuotaEtiqueta ?? "\u00a0"}
                      </span>
                      <span className="block truncate font-bold">{columna.formaNombre}</span>
                      <span
                        className={cn(
                          LINEA_CABEZAL_SECUNDARIA_MC,
                          "text-muted-foreground",
                          !columna.entidadNombre && "invisible"
                        )}
                      >
                        {columna.entidadNombre ?? "\u00a0"}
                      </span>
                    </div>
                  </div>
                </TableCell>
                <TableCell className="celda-datos">
                  <div className="factura-cant-stepper">
                    <span className="w-14 shrink-0 text-right font-bold tabular-nums">
                      {fmtDescuento(descuentoPct)}
                    </span>
                    <BotoneraStepperVertical
                      onAumentar={() =>
                        cambiarDescuento(columna.id, descuentoPct, PASO_DESCUENTO)
                      }
                      onDisminuir={() =>
                        cambiarDescuento(columna.id, descuentoPct, -PASO_DESCUENTO)
                      }
                      disabledAumentar={descuentoPct >= FIN_ANA_MC_DESCUENTO_MAX}
                      disabledDisminuir={descuentoPct <= FIN_ANA_MC_DESCUENTO_MIN}
                      ariaAumentar={`Subir descuento de ${columna.etiqueta}`}
                      ariaDisminuir={`Bajar descuento de ${columna.etiqueta}`}
                    />
                  </div>
                </TableCell>
                <TableCell className="celda-datos celda-numero px-2 py-1 font-bold tabular-nums">
                  {fmtPctHastaUnDecimalMargenContribucion(ponderado)}
                </TableCell>
                <CeldaPar conIva={conIva.mcNeto} sinIva={sinIva.mcNeto} escala="base100" />
                <CeldaPar conIva={conIva.mc} sinIva={sinIva.mc} />
                <CeldaPar
                  conIva={conIva.impuestos}
                  sinIva={sinIva.impuestos}
                  className="tabla-bloque-secundario-cell-divider"
                />
                <CeldaPar conIva={conIva.cxMercaderia} sinIva={sinIva.cxMercaderia} />
                <CeldaPar conIva={conIva.cxFin} sinIva={sinIva.cxFin} />
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </div>
  );
}
