"use client";

import { useState } from "react";
import { ChartNoAxesColumn, Eye } from "lucide-react";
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
import {
  claveImpuestoBalance,
  LEYENDA_CREDITO_IVA_LIBRO_NO_ES_COSTO,
  LEYENDA_REPARTO_IMPUESTOS_BALANCE,
  LEYENDA_SALDO_ACUMULADO_NO_ES_COSTO_BALANCE,
  type ComposicionImpuestosBalanceMensual,
} from "@/lib/balanceMensualLibros";

const TH_DERECHA = "text-right whitespace-nowrap";
const TD_DERECHA = "celda-datos text-right tabular-nums font-normal";
const CELL_MIN = "min-w-0";

function fmtMonto(n: number) {
  if (n === 0) return "—";
  const texto = `$${fmtPrecio(Math.abs(n))}`;
  return n < 0 ? `-${texto}` : texto;
}

/** En la composición el 0 es el costo del mes: se lee `$0`, no un vacío. */
function fmtMontoComposicion(n: number) {
  const redondeado = Math.round(n);
  if (redondeado === 0) return "$0";
  const texto = `$${fmtPrecio(Math.abs(redondeado))}`;
  return redondeado < 0 ? `-${texto}` : texto;
}

function filasComposicionImpuesto(
  impuesto: "iva" | "iibb",
  composicion: ComposicionImpuestosBalanceMensual,
): { concepto: string; monto: number }[] {
  if (impuesto === "iibb") {
    return [{ concepto: "Débito del mes", monto: composicion.iibb.debito }];
  }
  const iva = composicion.iva;
  return [
    { concepto: "Costo del mes (débito de ventas)", monto: iva.costoGrilla },
    { concepto: "Crédito del mes (libro)", monto: iva.credito },
    { concepto: "Saldo acumulado", monto: iva.saldoAcumulado },
  ];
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
  /** Composición del mes (IVA e IIBB). No se suma al resultado. */
  composicion: ComposicionImpuestosBalanceMensual;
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
  composicion,
  onAbrirHistorico,
  onVolver,
}: Props) {
  const [impuesto, setImpuesto] = useState<"iva" | "iibb" | null>(null);
  const vistaKey = open ? subtitulo : "";
  const [vistaAnterior, setVistaAnterior] = useState(vistaKey);
  if (vistaKey !== vistaAnterior) {
    setVistaAnterior(vistaKey);
    setImpuesto(null);
  }
  const sobreVentas = tipo === "variables";
  const totalCostosFijos = gastos.reduce((acc, g) => acc + g.monto, 0);
  const etiquetaPct = sobreVentas ? "% SOBRE VENTAS" : "% SOBRE C.F.";
  const tituloPct = sobreVentas
    ? "Participación del gasto sobre las ventas de esta columna."
    : "Participación del gasto sobre los costos fijos de esta columna.";
  const tituloModal =
    impuesto === "iva" ? "IVA" : impuesto === "iibb" ? "IIBB" : fmtTituloPalabras(titulo);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <AppModal
        title={tituloModal}
        size="xl"
        className="max-w-4xl"
        bodyClassName="flex flex-col min-h-0 max-h-[min(32rem,62vh)]"
        scrollBody={false}
        actions={
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              if (impuesto) {
                setImpuesto(null);
                return;
              }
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
          {impuesto ? (
            <div className="shrink-0 space-y-1 text-xs text-muted-foreground">
              {(impuesto === "iva"
                ? [
                    LEYENDA_CREDITO_IVA_LIBRO_NO_ES_COSTO,
                    LEYENDA_SALDO_ACUMULADO_NO_ES_COSTO_BALANCE,
                    LEYENDA_REPARTO_IMPUESTOS_BALANCE,
                  ]
                : [LEYENDA_REPARTO_IMPUESTOS_BALANCE]
              ).map((texto) => (
                <p key={texto}>{texto}</p>
              ))}
            </div>
          ) : null}
          <div className="contenedor-tabla-gestion flex min-h-0 flex-1 flex-col overflow-hidden rounded-md border border-border bg-card">
            <div className="min-h-0 min-w-0 flex-1 overflow-x-auto overflow-y-auto [scrollbar-gutter:stable]">
              {impuesto ? (
                <Table
                  variant="compact"
                  scrollX={false}
                  className="tabla-gestion-compacta table-fixed w-full min-w-[28rem]"
                >
                  <colgroup>
                    <col className="w-[62%]" />
                    <col className="w-[38%]" />
                  </colgroup>
                  <TableHeader>
                    <TableRow className="hover:bg-transparent">
                      <TableHead className={cn(CELL_MIN, "!text-left")}>CONCEPTO</TableHead>
                      <TableHead className={cn(TH_DERECHA, CELL_MIN)}>MONTO</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filasComposicionImpuesto(impuesto, composicion).map((f) => (
                      <TableRow key={f.concepto}>
                        <TableCell className={cn(CELL_MIN, "celda-datos align-middle !text-left")}>
                          <span className="font-medium text-foreground">{f.concepto}</span>
                        </TableCell>
                        <TableCell className={cn(TD_DERECHA, "align-middle px-2")}>
                          {fmtMontoComposicion(f.monto)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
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
                      const claveImpuesto =
                        tipo === "variables" ? claveImpuestoBalance(g.gastoNombre) : null;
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
                              {claveImpuesto ? (
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon"
                                  className={BALANCE_MODAL_BOTON_HISTORIAL_CLASS}
                                  aria-label={`Ver composición de ${g.gastoNombre}`}
                                  title="Ver composición del mes"
                                  onClick={() => setImpuesto(claveImpuesto)}
                                >
                                  <Eye aria-hidden />
                                </Button>
                              ) : g.tieneHistorialDisponible && g.gastoFinalId ? (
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
              )}
            </div>
          </div>
        </div>
      </AppModal>
    </Dialog>
  );
}
