"use client";

import { ChartNoAxesColumn } from "lucide-react";
import { Dialog } from "@/components/ui/dialog";
import AppModal from "@/components/shared/AppModal";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  EmptyTableRow,
} from "@/components/ui/table";
import { fmtPrecio, fmtTituloPalabras } from "@/lib/format";
import {
  BALANCE_MODAL_BOTON_HISTORIAL_CLASS,
  BALANCE_MODAL_TD_HISTORIAL_CLASS,
  BALANCE_MODAL_TH_HISTORIAL_CLASS,
} from "@/lib/ui-classes";
import { cn } from "@/lib/utils";
import type { BalanceMensualGastoDescripcion } from "@/lib/balanceMensualDetalle";

const TH_DERECHA = "text-right whitespace-nowrap";
const TD_DERECHA = "celda-datos text-right tabular-nums font-normal";
const CELL_MIN = "min-w-0";

function fmtMonto(n: number) {
  if (n === 0) return "—";
  return `$${fmtPrecio(n)}`;
}

function fmtPct(parte: number, denominador: number) {
  if (denominador <= 0) return "—";
  return `${Math.round((parte / denominador) * 100)}%`;
}

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  titulo: string;
  subtitulo: string;
  tipo: "variables" | "fijos";
  /** Ventas de la misma columna y mes. Denominador del % en gastos variables. */
  ventasCelda: number;
  gastos: BalanceMensualGastoDescripcion[];
  onAbrirHistorico: (payload: { gastoFinalId: string; etiqueta: string }) => void;
  onVolver?: () => void;
}

export default function BalanceMensualDetallePorRubroModal({
  open,
  onOpenChange,
  titulo,
  subtitulo,
  tipo,
  ventasCelda,
  gastos,
  onAbrirHistorico,
  onVolver,
}: Props) {
  const sobreVentas = tipo === "variables";
  const totalCostosFijos = gastos.reduce((acc, g) => acc + g.monto, 0);
  const etiquetaPct = sobreVentas ? "% SOBRE VENTAS" : "% SOBRE C.F.";
  const tituloPct = sobreVentas
    ? "Participación del gasto sobre las ventas de esta columna."
    : "Participación del gasto sobre los costos fijos de esta columna.";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <AppModal
        title={fmtTituloPalabras(titulo)}
        size="xl"
        className="max-w-4xl"
        bodyClassName="flex flex-col min-h-0 max-h-[min(32rem,62vh)]"
        scrollBody={false}
        actions={
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              if (onVolver) onVolver();
              else onOpenChange(false);
            }}
          >
            Volver
          </Button>
        }
      >
        <div className="flex min-h-0 flex-1 flex-col gap-3 text-sm">
          {subtitulo ? (
            <p className="shrink-0 text-center text-xs font-medium uppercase tracking-wide text-black">
              {subtitulo}
            </p>
          ) : null}
          <div className="contenedor-tabla-gestion flex min-h-0 flex-1 flex-col overflow-hidden rounded-md border border-border bg-card">
            <div className="min-h-0 min-w-0 flex-1 overflow-x-auto overflow-y-auto [scrollbar-gutter:stable]">
              <Table
                variant="compact"
                scrollX={false}
                className="tabla-gestion-compacta table-fixed w-full min-w-[32rem]"
              >
                <colgroup>
                  <col className="w-[46%]" />
                  <col className="w-[24%]" />
                  <col className="w-[18%]" />
                  <col className="w-11" />
                </colgroup>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead className={cn(CELL_MIN, "!text-left")}>GASTO</TableHead>
                    <TableHead className={cn(TH_DERECHA, CELL_MIN)}>MONTO</TableHead>
                    <TableHead className={cn(TH_DERECHA, CELL_MIN)} title={tituloPct}>
                      {etiquetaPct}
                    </TableHead>
                    <TableHead className={BALANCE_MODAL_TH_HISTORIAL_CLASS} scope="col" title="Evolución mensual">
                      <span className="inline-block px-0.5">ACC.</span>
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {gastos.length === 0 ? (
                    <EmptyTableRow colSpan={4} message="No hay gastos para este periodo." />
                  ) : (
                    gastos.map((g) => {
                      const pct = fmtPct(g.monto, sobreVentas ? ventasCelda : totalCostosFijos);
                      return (
                        <TableRow key={g.clave}>
                          <TableCell className={cn(CELL_MIN, "celda-datos align-middle !text-left")}>
                            <span className="block font-medium text-foreground">{g.gastoNombre}</span>
                            <span className="block text-[10px] leading-tight text-muted-foreground">
                              {g.rubroNombre}
                            </span>
                          </TableCell>
                          <TableCell className={cn(TD_DERECHA, "align-middle px-2")}>
                            {fmtMonto(g.monto)}
                          </TableCell>
                          <TableCell className={cn(TD_DERECHA, "align-middle px-2")}>{pct}</TableCell>
                          <TableCell className={BALANCE_MODAL_TD_HISTORIAL_CLASS}>
                            <div className="flex justify-center py-0.5">
                              {g.tieneHistorialDisponible && g.gastoFinalId ? (
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon"
                                  className={BALANCE_MODAL_BOTON_HISTORIAL_CLASS}
                                  aria-label={`Ver historial por mes — ${g.gastoNombre}`}
                                  title="Ver historial por mes"
                                  onClick={() =>
                                    onAbrirHistorico({
                                      gastoFinalId: g.gastoFinalId,
                                      etiqueta: g.gastoNombre,
                                    })
                                  }
                                >
                                  <ChartNoAxesColumn aria-hidden />
                                </Button>
                              ) : null}
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </div>
          </div>
        </div>
      </AppModal>
    </Dialog>
  );
}
