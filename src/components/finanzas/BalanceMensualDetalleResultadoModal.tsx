"use client";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  EmptyTableRow,
} from "@/components/ui/table";
import BalanceMensualDetalleModalCascaron from "@/components/finanzas/BalanceMensualDetalleModalCascaron";
import { fmtMontoBalanceMensual } from "@/lib/balanceMensual";
import { fmtTituloPalabras } from "@/lib/format";
import {
  BALANCE_MODAL_CELL_MIN_CLASS,
  BALANCE_MODAL_TABLA_SCROLL_CLASS,
  BALANCE_MODAL_TABLA_WRAP_CLASS,
  BALANCE_MODAL_TD_DERECHA_CLASS,
  BALANCE_MODAL_TH_DERECHA_CLASS,
  BALANCE_MODAL_ALIGN_MIDDLE_PX_2_CLASS,
  BALANCE_MODAL_CELDA_ALIGN_LEFT_CLASS,
  BALANCE_MODAL_TABLA_MIN_28_CLASS,
} from "@/lib/ui-classes";
import { cn } from "@/lib/utils";

export type FilaComposicionResultadoBalance = {
  concepto: string;
  monto: number;
  esTotal?: boolean;
};

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  titulo: string;
  subtitulo: string;
  filas: FilaComposicionResultadoBalance[];
  onVolver?: () => void;
}

export default function BalanceMensualDetalleResultadoModal({
  open,
  onOpenChange,
  titulo,
  subtitulo,
  filas,
  onVolver,
}: Props) {
  return (
    <BalanceMensualDetalleModalCascaron
      open={open}
      onOpenChange={onOpenChange}
      title={fmtTituloPalabras(titulo)}
      subtitulo={subtitulo}
      onVolver={onVolver}
    >
      <div className={BALANCE_MODAL_TABLA_WRAP_CLASS}>
        <div className={BALANCE_MODAL_TABLA_SCROLL_CLASS}>
          <Table
            variant="compact"
            scrollX={false}
            className={BALANCE_MODAL_TABLA_MIN_28_CLASS}
          >
            <colgroup>
              <col className="w-[62%]" />
              <col className="w-[38%]" />
            </colgroup>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className={cn(BALANCE_MODAL_CELL_MIN_CLASS, "!text-left")}>CONCEPTO</TableHead>
                <TableHead className={cn(BALANCE_MODAL_TH_DERECHA_CLASS, BALANCE_MODAL_CELL_MIN_CLASS)}>
                  MONTO
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filas.length === 0 ? (
                <EmptyTableRow colSpan={2} message="No hay datos para este periodo." />
              ) : (
                filas.map((f) => (
                  <TableRow key={f.concepto}>
                    <TableCell className={cn(BALANCE_MODAL_CELL_MIN_CLASS, BALANCE_MODAL_CELDA_ALIGN_LEFT_CLASS)}>
                      <span className={cn("text-foreground", f.esTotal ? "font-bold" : "font-medium")}>
                        {f.concepto}
                      </span>
                    </TableCell>
                    <TableCell
                      className={cn(BALANCE_MODAL_TD_DERECHA_CLASS, BALANCE_MODAL_ALIGN_MIDDLE_PX_2_CLASS, f.esTotal && "font-bold")}
                    >
                      {fmtMontoBalanceMensual(f.monto)}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </div>
    </BalanceMensualDetalleModalCascaron>
  );
}
