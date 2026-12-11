"use client";

import { useMemo, useState } from "react";
import { Info } from "lucide-react";
import AppModal from "@/components/shared/AppModal";
import { BotoneraStepperVertical } from "@/components/shared/EnteroStepperInput";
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
  fmtCeldaMontoMargenContribucion,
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
const ANCHO_COL_PAR_MC = "w-[4.5rem]";

type AyudaColumnaMc = "ponderado" | "neto" | "bruto" | "impuestos" | "cxMerc" | "cxFin";

const AYUDA_COLUMNA_MC: Record<AyudaColumnaMc, { titulo: string; lineas: readonly string[] }> = {
  ponderado: {
    titulo: "M.C POND.",
    lineas: [
      "Toma el M.C BRUTO de CON IVA y el de SIN IVA, cada uno al entero hacia abajo.",
      "M.C POND. = (% C/ IVA × M.C CON IVA + % S/ IVA × M.C SIN IVA) / 100.",
      "% C/ IVA es el filtro. % S/ IVA es 100 − % C/ IVA.",
      "PROM. es el promedio de los M.C POND. de las formas de pago habilitadas, aunque el filtro de la grilla oculte alguna.",
    ],
  },
  neto: {
    titulo: "M.C NETO",
    lineas: [
      "PX VENTA C/ IVA = PX LISTA × (1 + DESC. / 100). Un DESC. negativo baja el precio y uno positivo lo sube.",
      "M.C NETO = M.C BRUTO × PX VENTA C/ IVA.",
      "C/ IVA y S/ IVA van en columnas distintas.",
    ],
  },
  bruto: {
    titulo: "M.C BRUTO",
    lineas: [
      "M.C BRUTO = 1 − (IMP. + CX. MERC. + CX. FINAN.).",
      "C/ IVA y S/ IVA van en columnas distintas.",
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
      "C/ IVA y S/ IVA van en columnas distintas.",
    ],
  },
  cxMerc: {
    titulo: "CX. MERC.",
    lineas: [
      "PX LISTA S/ IVA = PX LISTA / (1 + alícuota de IVA).",
      "PX VENTA C/ IVA = PX LISTA × (1 + DESC. / 100).",
      "CX. MERC. = (PX LISTA S/ IVA / (1 + MARCACION (SIN IVA) / 100)) / PX VENTA C/ IVA.",
      "C/ IVA y S/ IVA van en columnas distintas.",
    ],
  },
  cxFin: {
    titulo: "CX. FINAN.",
    lineas: [
      "Sale de Cobros & Cx Financiero, de las filas habilitadas de esa forma de pago. Si hay varias, se promedia.",
      "C/ IVA usa CX TOTAL S/ IVA. S/ IVA usa CX TOTAL C/ IVA.",
      "Si la forma no está en costos financieros, el valor es 0.",
      "C/ IVA y S/ IVA van en columnas distintas.",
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

function CeldaPct({
  valor,
  escala = "ratio",
  className,
  title,
}: {
  valor: number | null;
  escala?: "ratio" | "base100";
  className?: string;
  title: string;
}) {
  return (
    <TableCell
      className={cn("celda-datos celda-numero px-1 py-1 tabular-nums", className)}
      title={title}
    >
      {fmtCeldaMontoMargenContribucion(valor, escala)}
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
    <div className="contenedor-tabla-gestion min-w-0 w-full">
      <Table variant="compact" scrollX={false} className="tabla-fin-ana-mc-resumen">
        <colgroup>
          <col />
          <col className="w-[7.5rem]" />
          <col className={ANCHO_COL_PAR_MC} />
          <col className={ANCHO_COL_PAR_MC} />
          <col className={ANCHO_COL_PAR_MC} />
          <col className={ANCHO_COL_PAR_MC} />
          <col className="w-[6.5rem]" />
          <col className={ANCHO_COL_PAR_MC} />
          <col className={ANCHO_COL_PAR_MC} />
          <col className={ANCHO_COL_PAR_MC} />
          <col className={ANCHO_COL_PAR_MC} />
          <col className={ANCHO_COL_PAR_MC} />
          <col className={ANCHO_COL_PAR_MC} />
        </colgroup>
        <TableHeader>
          <TableRow>
            <TableHead rowSpan={3} className="font-bold">
              FORMA DE PAGO
            </TableHead>
            <TableHead rowSpan={3} className="font-bold">
              DESC.
            </TableHead>
            <TableHead colSpan={5} className="tabla-bloque-secundario-head-divider">
              MARGEN DE CONTRIBUCIÓN
            </TableHead>
            <TableHead colSpan={6} className="tabla-bloque-secundario-head-divider">
              COSTOS
            </TableHead>
          </TableRow>
          <TableRow className="tabla-thead-segunda-fila">
            <TableHead colSpan={2} className="tabla-bloque-secundario-head-divider">
              <TituloConInfo
                titulo="M.C BRUTO"
                ayuda="Cómo se calcula M.C BRUTO"
                onInfo={() => setAyuda("bruto")}
              />
            </TableHead>
            <TableHead colSpan={2}>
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
            <TableHead colSpan={2} className="tabla-bloque-secundario-head-divider">
              <TituloConInfo
                titulo="IMP."
                ayuda="Cómo se calcula IMP."
                onInfo={() => setAyuda("impuestos")}
              />
            </TableHead>
            <TableHead colSpan={2}>
              <TituloConInfo
                titulo="CX. MERC."
                ayuda="Cómo se calcula CX. MERC."
                onInfo={() => setAyuda("cxMerc")}
              />
            </TableHead>
            <TableHead colSpan={2}>
              <TituloConInfo
                titulo="CX. FINAN."
                ayuda="Cómo se calcula CX. FINAN."
                onInfo={() => setAyuda("cxFin")}
              />
            </TableHead>
          </TableRow>
          <TableRow className="tabla-mc-resumen-subtitulos">
            <TableHead className="tabla-bloque-secundario-head-divider" title="C/ IVA">
              <SubtituloMc>C/ IVA</SubtituloMc>
            </TableHead>
            <TableHead title="S/ IVA">
              <SubtituloMc>S/ IVA</SubtituloMc>
            </TableHead>
            <TableHead title="C/ IVA">
              <SubtituloMc>C/ IVA</SubtituloMc>
            </TableHead>
            <TableHead title="S/ IVA">
              <SubtituloMc>S/ IVA</SubtituloMc>
            </TableHead>
            <TableHead title={promTexto}>
              <SubtituloMc>{promTexto}</SubtituloMc>
            </TableHead>
            <TableHead className="tabla-bloque-secundario-head-divider" title="C/ IVA">
              <SubtituloMc>C/ IVA</SubtituloMc>
            </TableHead>
            <TableHead title="S/ IVA">
              <SubtituloMc>S/ IVA</SubtituloMc>
            </TableHead>
            <TableHead title="C/ IVA">
              <SubtituloMc>C/ IVA</SubtituloMc>
            </TableHead>
            <TableHead title="S/ IVA">
              <SubtituloMc>S/ IVA</SubtituloMc>
            </TableHead>
            <TableHead title="C/ IVA">
              <SubtituloMc>C/ IVA</SubtituloMc>
            </TableHead>
            <TableHead title="S/ IVA">
              <SubtituloMc>S/ IVA</SubtituloMc>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {filas.length === 0 ? (
            <EmptyTableRow colSpan={13} message="Sin formas de pago habilitadas" />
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
                <CeldaPct
                  valor={conIva.mc}
                  title="M.C BRUTO C/ IVA"
                  className="tabla-bloque-secundario-cell-divider"
                />
                <CeldaPct valor={sinIva.mc} title="M.C BRUTO S/ IVA" />
                <CeldaPct
                  valor={conIva.mcNeto}
                  escala="base100"
                  title="M.C NETO C/ IVA"
                />
                <CeldaPct
                  valor={sinIva.mcNeto}
                  escala="base100"
                  title="M.C NETO S/ IVA"
                />
                <TableCell className="celda-datos celda-numero px-1 py-1 font-bold tabular-nums">
                  {fmtPctHastaUnDecimalMargenContribucion(ponderado)}
                </TableCell>
                <CeldaPct
                  valor={conIva.impuestos}
                  title="IMP. C/ IVA"
                  className="tabla-bloque-secundario-cell-divider"
                />
                <CeldaPct valor={sinIva.impuestos} title="IMP. S/ IVA" />
                <CeldaPct valor={conIva.cxMercaderia} title="CX. MERC. C/ IVA" />
                <CeldaPct valor={sinIva.cxMercaderia} title="CX. MERC. S/ IVA" />
                <CeldaPct valor={conIva.cxFin} title="CX. FINAN. C/ IVA" />
                <CeldaPct valor={sinIva.cxFin} title="CX. FINAN. S/ IVA" />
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
            <div className="flex flex-col gap-2">
              {ayudaAbierta.lineas.map((linea) => (
                <p key={linea} className="text-sm leading-relaxed text-foreground">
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
