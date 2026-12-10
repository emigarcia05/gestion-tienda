"use client";

import { useMemo, useState } from "react";
import { ChevronDown, ChevronRight, Minus, Plus } from "lucide-react";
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
  /** Todas las combinaciones habilitadas (no dependen de los filtros FORMA / ENTIDAD / CUOTAS). */
  columnas: ColumnaMargenContribucion[];
  descuentoPctPorColumna: Record<string, number>;
  onDescuentoColumnaChange: (columnaId: string, descuentoPct: number) => void;
  porcUtilidadPct: number | null;
  pxLista: number;
  formulaParams: ParametrosFormulaMargenContribucion;
  participacionConIvaPct: number;
  participacionSinIvaPct: number;
}

type EscenarioFila = {
  costos: number | null;
  impuestos: number | null;
  cxMercaderia: number | null;
  cxFin: number | null;
  mc: number | null;
  mcNeto: number | null;
};

/** Mayor primero; sin valor (null) al final. */
function compararDesc(a: number | null, b: number | null): number {
  if (a == null) return b == null ? 0 : 1;
  if (b == null) return -1;
  return b - a;
}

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
}: {
  conIva: number | null;
  sinIva: number | null;
  escala?: "ratio" | "base100";
}) {
  return (
    <TableCell
      className="celda-datos celda-numero px-2 py-1 font-bold tabular-nums"
      title={ETIQUETA_PAR_ESCENARIOS_MC}
    >
      {fmtParEscenariosMargenContribucion(conIva, sinIva, escala)}
    </TableCell>
  );
}

function BotonGrupo({
  abierto,
  etiqueta,
  onToggle,
}: {
  abierto: boolean;
  etiqueta: string;
  onToggle: () => void;
}) {
  const Icono = abierto ? ChevronDown : ChevronRight;
  return (
    <button type="button" className="tabla-mc-grupo-btn" aria-expanded={abierto} onClick={onToggle}>
      <span>{etiqueta}</span>
      <Icono className="size-3 shrink-0" aria-hidden />
    </button>
  );
}

/**
 * Grilla de Margen Contribución que acompaña al gráfico: una fila por forma de pago.
 * COSTOS y M.C. (BRUTO Y NETO) se abren en subcolumnas. El descuento es por fila.
 */
export default function TablaFinAnaMcResumenFormasPago({
  columnas,
  descuentoPctPorColumna,
  onDescuentoColumnaChange,
  porcUtilidadPct,
  pxLista,
  formulaParams,
  participacionConIvaPct,
  participacionSinIvaPct,
}: Props) {
  const [costosAbiertos, setCostosAbiertos] = useState(false);
  const [margenAbierto, setMargenAbierto] = useState(false);

  const filas = useMemo(
    () =>
      columnas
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
        })
        .sort(
          (a, b) =>
            compararDesc(a.conIva.mcNeto, b.conIva.mcNeto) ||
            compararDesc(a.sinIva.mcNeto, b.sinIva.mcNeto)
        ),
    [
      columnas,
      descuentoPctPorColumna,
      porcUtilidadPct,
      pxLista,
      formulaParams,
      participacionConIvaPct,
      participacionSinIvaPct,
    ]
  );

  const promPonderado = mcFinalPromedioPct(filas.map((fila) => fila.ponderado));
  const columnasDatos =
    3 + (costosAbiertos ? 3 : 1) + (margenAbierto ? 2 : 1);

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
          {costosAbiertos ? (
            <>
              <col className="w-[7rem]" />
              <col className="w-[7rem]" />
              <col className="w-[7rem]" />
            </>
          ) : (
            <col className="w-[8rem]" />
          )}
          {margenAbierto ? (
            <>
              <col className="w-[8rem]" />
              <col className="w-[8rem]" />
            </>
          ) : (
            <col className="w-[9rem]" />
          )}
          <col className="w-[9rem]" />
        </colgroup>
        <TableHeader>
          <TableRow>
            <TableHead rowSpan={2}>FORMA DE PAGO</TableHead>
            <TableHead rowSpan={2}>DESC.</TableHead>
            <TableHead colSpan={costosAbiertos ? 3 : 1}>
              <BotonGrupo
                abierto={costosAbiertos}
                etiqueta="COSTOS"
                onToggle={() => setCostosAbiertos((abierto) => !abierto)}
              />
            </TableHead>
            <TableHead colSpan={margenAbierto ? 2 : 1} title={ETIQUETA_PAR_ESCENARIOS_MC}>
              <BotonGrupo
                abierto={margenAbierto}
                etiqueta="M.C. (BRUTO Y NETO)"
                onToggle={() => setMargenAbierto((abierto) => !abierto)}
              />
            </TableHead>
            <TableHead rowSpan={2}>
              <span className="block">M.C. PONDERADO</span>
              <span className={LINEA_CABEZAL_SECUNDARIA_MC}>
                {`PROM. ${fmtPctHastaUnDecimalMargenContribucion(promPonderado)}`}
              </span>
            </TableHead>
          </TableRow>
          <TableRow className="tabla-thead-segunda-fila">
            {costosAbiertos ? (
              <>
                <TableHead>IMPUESTOS</TableHead>
                <TableHead>CX MERCADERÍA</TableHead>
                <TableHead>CX FINANCIERO</TableHead>
              </>
            ) : (
              <TableHead>
                <span className={LINEA_CABEZAL_SECUNDARIA_MC}>{ETIQUETA_PAR_ESCENARIOS_MC}</span>
              </TableHead>
            )}
            {margenAbierto ? (
              <>
                <TableHead title={ETIQUETA_PAR_ESCENARIOS_MC}>
                  <span className="block">M.C.</span>
                  <span className={LINEA_CABEZAL_SECUNDARIA_MC}>{ETIQUETA_PAR_ESCENARIOS_MC}</span>
                </TableHead>
                <TableHead title={ETIQUETA_PAR_ESCENARIOS_MC}>
                  <span className="block">M.C. NETO</span>
                  <span className={LINEA_CABEZAL_SECUNDARIA_MC}>{ETIQUETA_PAR_ESCENARIOS_MC}</span>
                </TableHead>
              </>
            ) : (
              <TableHead>
                <span className={LINEA_CABEZAL_SECUNDARIA_MC}>BRUTO | NETO</span>
              </TableHead>
            )}
          </TableRow>
        </TableHeader>
        <TableBody>
          {filas.length === 0 ? (
            <EmptyTableRow colSpan={columnasDatos} message="Sin formas de pago habilitadas" />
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
                      {columna.cuotaEtiqueta ? (
                        <span className={cn(LINEA_CABEZAL_SECUNDARIA_MC, "text-muted-foreground")}>
                          {columna.cuotaEtiqueta}
                        </span>
                      ) : null}
                      <span className="block truncate font-semibold">{columna.formaNombre}</span>
                      {columna.entidadNombre ? (
                        <span className={cn(LINEA_CABEZAL_SECUNDARIA_MC, "text-muted-foreground")}>
                          {columna.entidadNombre}
                        </span>
                      ) : null}
                    </div>
                  </div>
                </TableCell>
                <TableCell className="celda-datos">
                  <span className="tabla-head-paso-controles">
                    <button
                      type="button"
                      className="tabla-head-paso-btn"
                      aria-label={`Bajar descuento de ${columna.etiqueta}`}
                      disabled={descuentoPct <= FIN_ANA_MC_DESCUENTO_MIN}
                      onClick={() => cambiarDescuento(columna.id, descuentoPct, -PASO_DESCUENTO)}
                    >
                      <Minus className="size-3" aria-hidden />
                    </button>
                    <span className="tabular-nums">{fmtDescuento(descuentoPct)}</span>
                    <button
                      type="button"
                      className="tabla-head-paso-btn"
                      aria-label={`Subir descuento de ${columna.etiqueta}`}
                      disabled={descuentoPct >= FIN_ANA_MC_DESCUENTO_MAX}
                      onClick={() => cambiarDescuento(columna.id, descuentoPct, PASO_DESCUENTO)}
                    >
                      <Plus className="size-3" aria-hidden />
                    </button>
                  </span>
                </TableCell>
                {costosAbiertos ? (
                  <>
                    <CeldaPar conIva={conIva.impuestos} sinIva={sinIva.impuestos} />
                    <CeldaPar conIva={conIva.cxMercaderia} sinIva={sinIva.cxMercaderia} />
                    <CeldaPar conIva={conIva.cxFin} sinIva={sinIva.cxFin} />
                  </>
                ) : (
                  <CeldaPar conIva={conIva.costos} sinIva={sinIva.costos} />
                )}
                {margenAbierto ? (
                  <>
                    <CeldaPar conIva={conIva.mc} sinIva={sinIva.mc} />
                    <CeldaPar conIva={conIva.mcNeto} sinIva={sinIva.mcNeto} escala="base100" />
                  </>
                ) : (
                  <TableCell
                    className="celda-datos px-2 py-1 leading-tight font-bold tabular-nums"
                    title={ETIQUETA_PAR_ESCENARIOS_MC}
                  >
                    <span className="block">
                      {fmtParEscenariosMargenContribucion(conIva.mc, sinIva.mc)}
                    </span>
                    <span className={cn(LINEA_CABEZAL_SECUNDARIA_MC, "text-muted-foreground")}>
                      {fmtParEscenariosMargenContribucion(conIva.mcNeto, sinIva.mcNeto, "base100")}
                    </span>
                  </TableCell>
                )}
                <TableCell className="celda-datos celda-numero px-2 py-1 font-bold tabular-nums">
                  {fmtPctHastaUnDecimalMargenContribucion(ponderado)}
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </div>
  );
}
