"use client";

import { useMemo, useState } from "react";
import { Info } from "lucide-react";
import AppModal from "@/components/shared/AppModal";
import { BotoneraStepperVertical } from "@/components/shared/EnteroStepperInput";
import PorcentajeEnteroMaskInput from "@/components/shared/PorcentajeEnteroMaskInput";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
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
  FIN_ANA_MC_DESCUENTO_MAX,
  FIN_ANA_MC_DESCUENTO_MIN,
  calcularValoresMargenContribucion,
  cxFinancieroRatioMargenContribucion,
  fmtParEscenariosMargenContribucion,
  fmtPctHastaUnDecimalMargenContribucion,
  mcMargenContribucionPorFormaPago,
  mcMezclaVentasPct,
  mcPonderadoMargenContribucionPorFormaPago,
  mcPonderadoPromedioPorParticipacion,
  sumaCostosRatioMargenContribucionPorFormaPago,
  type ParametrosFormulaMargenContribucion,
  type ValoresCalculadosMargenContribucion,
} from "@/lib/finAnaMargenContribucion";
import type { ColumnaMargenContribucion } from "@/lib/finAnaMcColumnas";
import { cn } from "@/lib/utils";
import {
  CELDA_PX2_PY1_LEADING_TIGHT_CLASS,
  CONTENEDOR_TABLA_MIN_W_0_W_FULL_CLASS,
  FLEX_COL_GAP_2_CLASS,
  TEXT_CENTER_SM_FONT_SEMIBOLD_CLASS,
  TEXT_SM_LEADING_RELAXED_FOREGROUND_CLASS,
} from "@/lib/ui-classes";

const PASO_DESCUENTO = 5;
const ANCHO_COL_PAR_MC = "w-[8.5rem]";
const SUBTITULO_PAR_MC = "C/ IVA | S/ IVA";

type AyudaColumnaMc = "ponderado" | "neto" | "bruto" | "impuestos" | "cxMerc" | "cxFin";

const AYUDA_COLUMNA_MC: Record<AyudaColumnaMc, { titulo: string; lineas: readonly string[] }> = {
  ponderado: {
    titulo: "M.C POND.",
    lineas: [
      "Toma el M.C BRUTO de CON IVA y el de SIN IVA, cada uno al entero hacia abajo.",
      "M.C POND. de la fila = (% C/ IVA × M.C CON IVA + % S/ IVA × M.C SIN IVA) / 100.",
      "% C/ IVA es el filtro. % S/ IVA es 100 − % C/ IVA.",
      "El % de la izquierda es el peso de esa forma. PROM. = suma (% × M.C POND.) / suma de los %.",
      "Un % en 0 no entra. Si todos están en 0, el PROM. queda vacío.",
      "El PROM. usa las formas habilitadas, aunque el filtro de la grilla oculte alguna.",
    ],
  },
  neto: {
    titulo: "M.C NETO",
    lineas: [
      "PX VENTA C/ IVA = PX LISTA × (1 + DESC. / 100). Un DESC. negativo baja el precio y uno positivo lo sube.",
      "M.C NETO = M.C BRUTO × PX VENTA C/ IVA.",
      "La celda muestra C/ IVA | S/ IVA.",
    ],
  },
  bruto: {
    titulo: "M.C BRUTO",
    lineas: [
      "M.C BRUTO = 1 − (IMP. + CX. MERC. + CX. FINAN.).",
      "La celda muestra C/ IVA | S/ IVA.",
    ],
  },
  impuestos: {
    titulo: "IMP.",
    lineas: [
      "PX VENTA S/ IVA = PX VENTA C/ IVA / (1 + alícuota de IVA).",
      "IVA = (PX VENTA S/ IVA × alícuota de IVA) / PX VENTA C/ IVA.",
      "IIBB = (PX VENTA S/ IVA × alícuota de IIBB) / PX VENTA C/ IVA.",
      "IMP. = IVA + IIBB.",
      "C/ IVA suma los dos. S/ IVA no suma impuestos y queda en 0.",
      "La celda muestra C/ IVA | S/ IVA.",
    ],
  },
  cxMerc: {
    titulo: "CX. MERC.",
    lineas: [
      "PX LISTA S/ IVA = PX LISTA / (1 + alícuota de IVA).",
      "PX VENTA C/ IVA = PX LISTA × (1 + DESC. / 100).",
      "CX. MERC. = (PX LISTA S/ IVA / (1 + MARCACION (SIN IVA) / 100)) / PX VENTA C/ IVA.",
      "La celda muestra C/ IVA | S/ IVA.",
    ],
  },
  cxFin: {
    titulo: "CX. FINAN.",
    lineas: [
      "Sale de Cobros & Cx Financiero, de las filas habilitadas de esa forma de pago. Si hay varias, se promedia.",
      "C/ IVA usa CX TOTAL S/ IVA. S/ IVA usa CX TOTAL C/ IVA.",
      "Si la forma no está en costos financieros, el valor es 0.",
      "La celda muestra C/ IVA | S/ IVA.",
    ],
  },
};

function TituloConInfo({
  titulo,
  ayuda,
  onInfo,
}: {
  titulo: string;
  ayuda: string;
  onInfo: () => void;
}) {
  return (
    <span className="inline-flex items-center justify-center gap-1">
      <span className="block">{titulo}</span>
      <Button
        type="button"
        variant="ghost"
        className="tabla-mc-grupo-btn size-4 text-primary-foreground hover:bg-transparent hover:text-primary-foreground"
        aria-label={ayuda}
        onClick={onInfo}
      >
        <Info className="size-3.5" aria-hidden />
      </Button>
    </span>
  );
}

interface Props {
  /** Filas visibles. Sin filtro de forma, son todas las habilitadas. */
  columnas: ColumnaMargenContribucion[];
  /** Universo del PROM. de M.C. ponderado: no cambia al filtrar la vista. */
  columnasParaPromedio: ColumnaMargenContribucion[];
  descuentoPctPorColumna: Record<string, number>;
  onDescuentoColumnaChange: (columnaId: string, descuentoPct: number) => void;
  participacionPctPorColumna: Record<string, number>;
  onParticipacionColumnaChange: (columnaId: string, participacionPct: number) => void;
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
  title,
}: {
  conIva: number | null;
  sinIva: number | null;
  escala?: "ratio" | "base100";
  className?: string;
  title: string;
}) {
  return (
    <TableCell
      className={cn("celda-datos celda-numero px-1 py-1 tabular-nums", className)}
      title={title}
    >
      {fmtParEscenariosMargenContribucion(conIva, sinIva, escala)}
    </TableCell>
  );
}

function SubtituloMc({ children }: { children: string }) {
  return <span className={LINEA_CABEZAL_SECUNDARIA_MC}>{children}</span>;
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
  participacionPctPorColumna,
  onParticipacionColumnaChange,
  porcUtilidadPct,
  pxLista,
  formulaParams,
  participacionConIvaPct,
  participacionSinIvaPct,
  ordenIds = null,
}: Props) {
  const [ayuda, setAyuda] = useState<AyudaColumnaMc | null>(null);
  const ayudaAbierta = ayuda == null ? null : AYUDA_COLUMNA_MC[ayuda];
  const calculo = useMemo(() => {
    function filasDe(lista: ColumnaMargenContribucion[]) {
      return lista
        .map((columna) => {
          const descuentoPct = descuentoPctPorColumna[columna.id] ?? 0;
          const participacionPct = participacionPctPorColumna[columna.id] ?? 0;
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
          return { columna, descuentoPct, participacionPct, conIva, sinIva, ponderado };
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
      promPonderado: mcPonderadoPromedioPorParticipacion(
        todas.map((fila) => ({ valor: fila.ponderado, participacionPct: fila.participacionPct }))
      ),
    };
  }, [
    columnas,
    columnasParaPromedio,
    descuentoPctPorColumna,
    participacionPctPorColumna,
    porcUtilidadPct,
    pxLista,
    formulaParams,
    participacionConIvaPct,
    participacionSinIvaPct,
    ordenIds,
  ]);

  const { filas, promPonderado } = calculo;
  const promTexto = `PROM. ${fmtPctHastaUnDecimalMargenContribucion(promPonderado)}`;

  function cambiarDescuento(id: string, actual: number, delta: number) {
    const siguiente = Math.min(
      FIN_ANA_MC_DESCUENTO_MAX,
      Math.max(FIN_ANA_MC_DESCUENTO_MIN, actual + delta)
    );
    if (siguiente === actual) return;
    onDescuentoColumnaChange(id, siguiente);
  }

  return (
    <div className={CONTENEDOR_TABLA_MIN_W_0_W_FULL_CLASS}>
      <Table variant="compact" scrollX={false} className="tabla-fin-ana-mc-resumen">
        <colgroup>
          <col className="w-[4.75rem]" />
          <col />
          <col className="w-[7.5rem]" />
          <col className={ANCHO_COL_PAR_MC} />
          <col className={ANCHO_COL_PAR_MC} />
          <col className="w-[6.5rem]" />
          <col className={ANCHO_COL_PAR_MC} />
          <col className={ANCHO_COL_PAR_MC} />
          <col className={ANCHO_COL_PAR_MC} />
        </colgroup>
        <TableHeader>
          <TableRow>
            <TableHead rowSpan={3} className="font-bold">
              %
            </TableHead>
            <TableHead rowSpan={3} className="font-bold">
              FORMA DE PAGO
            </TableHead>
            <TableHead rowSpan={3} className="font-bold">
              DESC.
            </TableHead>
            <TableHead colSpan={3} className="tabla-bloque-secundario-head-divider">
              MARGEN DE CONTRIBUCIÓN
            </TableHead>
            <TableHead colSpan={3} className="tabla-bloque-secundario-head-divider">
              COSTOS
            </TableHead>
          </TableRow>
          <TableRow className="tabla-thead-segunda-fila">
            <TableHead className="tabla-bloque-secundario-head-divider">
              <TituloConInfo
                titulo="M.C BRUTO"
                ayuda="Cómo se calcula M.C BRUTO"
                onInfo={() => setAyuda("bruto")}
              />
            </TableHead>
            <TableHead>
              <TituloConInfo
                titulo="M.C NETO"
                ayuda="Cómo se calcula M.C NETO"
                onInfo={() => setAyuda("neto")}
              />
            </TableHead>
            <TableHead className="font-bold">
              <TituloConInfo
                titulo="M.C POND."
                ayuda="Cómo se calcula M.C POND."
                onInfo={() => setAyuda("ponderado")}
              />
            </TableHead>
            <TableHead className="tabla-bloque-secundario-head-divider">
              <TituloConInfo
                titulo="IMP."
                ayuda="Cómo se calcula IMP."
                onInfo={() => setAyuda("impuestos")}
              />
            </TableHead>
            <TableHead>
              <TituloConInfo
                titulo="CX. MERC."
                ayuda="Cómo se calcula CX. MERC."
                onInfo={() => setAyuda("cxMerc")}
              />
            </TableHead>
            <TableHead>
              <TituloConInfo
                titulo="CX. FINAN."
                ayuda="Cómo se calcula CX. FINAN."
                onInfo={() => setAyuda("cxFin")}
              />
            </TableHead>
          </TableRow>
          <TableRow className="tabla-mc-resumen-subtitulos">
            <TableHead className="tabla-bloque-secundario-head-divider" title={SUBTITULO_PAR_MC}>
              <SubtituloMc>{SUBTITULO_PAR_MC}</SubtituloMc>
            </TableHead>
            <TableHead title={SUBTITULO_PAR_MC}>
              <SubtituloMc>{SUBTITULO_PAR_MC}</SubtituloMc>
            </TableHead>
            <TableHead title={promTexto}>
              <SubtituloMc>{promTexto}</SubtituloMc>
            </TableHead>
            <TableHead className="tabla-bloque-secundario-head-divider" title={SUBTITULO_PAR_MC}>
              <SubtituloMc>{SUBTITULO_PAR_MC}</SubtituloMc>
            </TableHead>
            <TableHead title={SUBTITULO_PAR_MC}>
              <SubtituloMc>{SUBTITULO_PAR_MC}</SubtituloMc>
            </TableHead>
            <TableHead title={SUBTITULO_PAR_MC}>
              <SubtituloMc>{SUBTITULO_PAR_MC}</SubtituloMc>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {filas.length === 0 ? (
            <EmptyTableRow colSpan={9} message="Sin formas de pago habilitadas" />
          ) : (
            filas.map(({ columna, descuentoPct, participacionPct, conIva, sinIva, ponderado }) => (
              <TableRow key={columna.id} className="tabla-fila-altura-auto">
                <TableCell className="celda-datos tabla-mc-celda-participacion">
                  <PorcentajeEnteroMaskInput
                    value={participacionPct}
                    min={0}
                    max={100}
                    onValueChange={(siguiente) =>
                      onParticipacionColumnaChange(columna.id, siguiente)
                    }
                    inputClassName={TEXT_CENTER_SM_FONT_SEMIBOLD_CLASS}
                    aria-label={`Participación de ${columna.etiqueta}`}
                    title="Peso de esta forma en el PROM. de M.C POND. Entero de 0 a 100."
                  />
                </TableCell>
                <TableCell className={CELDA_PX2_PY1_LEADING_TIGHT_CLASS} title={columna.etiqueta}>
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
                <CeldaPar
                  conIva={conIva.mc}
                  sinIva={sinIva.mc}
                  title="M.C BRUTO C/ IVA | S/ IVA"
                  className="tabla-bloque-secundario-cell-divider"
                />
                <CeldaPar
                  conIva={conIva.mcNeto}
                  sinIva={sinIva.mcNeto}
                  escala="base100"
                  title="M.C NETO C/ IVA | S/ IVA"
                />
                <TableCell className="celda-datos celda-numero px-1 py-1 font-bold tabular-nums">
                  {fmtPctHastaUnDecimalMargenContribucion(ponderado)}
                </TableCell>
                <CeldaPar
                  conIva={conIva.impuestos}
                  sinIva={sinIva.impuestos}
                  title="IMP. C/ IVA | S/ IVA"
                  className="tabla-bloque-secundario-cell-divider"
                />
                <CeldaPar
                  conIva={conIva.cxMercaderia}
                  sinIva={sinIva.cxMercaderia}
                  title="CX. MERC. C/ IVA | S/ IVA"
                />
                <CeldaPar
                  conIva={conIva.cxFin}
                  sinIva={sinIva.cxFin}
                  title="CX. FINAN. C/ IVA | S/ IVA"
                />
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
      {ayudaAbierta ? (
        <Dialog open onOpenChange={(abierto) => (!abierto ? setAyuda(null) : null)}>
          <AppModal
            title={ayudaAbierta.titulo}
            size="sm"
            actions={
              <Button type="button" variant="outline" onClick={() => setAyuda(null)}>
                Cerrar
              </Button>
            }
          >
            <div className={FLEX_COL_GAP_2_CLASS}>
              {ayudaAbierta.lineas.map((linea) => (
                <p key={linea} className={TEXT_SM_LEADING_RELAXED_FOREGROUND_CLASS}>
                  {linea}
                </p>
              ))}
            </div>
          </AppModal>
        </Dialog>
      ) : null}
    </div>
  );
}
