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
  FONT_MEDIUM_FOREGROUND_CLASS,
} from "@/lib/ui-classes";
import { cn } from "@/lib/utils";
import type { DetalleVentaRubroBalance } from "@/services/ventasMensuales.service";

function fmtPct(parte: number, total: number) {
  if (total === 0) return "—";
  return `${Math.round((parte / total) * 100)}%`;
}

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  titulo: string;
  subtitulo: string;
  filas: DetalleVentaRubroBalance[];
  onVolver?: () => void;
}

export default function BalanceMensualDetalleVentasModal({
  open,
  onOpenChange,
  titulo,
  subtitulo,
  filas,
  onVolver,
}: Props) {
  const total = filas.reduce((acc, f) => acc + f.monto, 0);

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
              <col className="w-[46%]" />
              <col className="w-[28%]" />
              <col className="w-[26%]" />
            </colgroup>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className={cn(BALANCE_MODAL_CELL_MIN_CLASS, "!text-left")}>RUBRO</TableHead>
                <TableHead className={cn(BALANCE_MODAL_TH_DERECHA_CLASS, BALANCE_MODAL_CELL_MIN_CLASS)}>
                  MONTO
                </TableHead>
                <TableHead
                  className={cn(BALANCE_MODAL_TH_DERECHA_CLASS, BALANCE_MODAL_CELL_MIN_CLASS)}
                  title="Participación del rubro sobre las ventas de esta columna."
                >
                  % SOBRE VENTAS
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filas.length === 0 ? (
                <EmptyTableRow colSpan={3} message="No hay ventas para este periodo." />
              ) : (
                filas.map((f) => (
                  <TableRow key={f.rubroNombre}>
                    <TableCell className={cn(BALANCE_MODAL_CELL_MIN_CLASS, BALANCE_MODAL_CELDA_ALIGN_LEFT_CLASS)}>
                      <span className={FONT_MEDIUM_FOREGROUND_CLASS}>{f.rubroNombre}</span>
                    </TableCell>
                    <TableCell className={cn(BALANCE_MODAL_TD_DERECHA_CLASS, BALANCE_MODAL_ALIGN_MIDDLE_PX_2_CLASS)}>
                      {fmtMontoBalanceMensual(f.monto)}
                    </TableCell>
                    <TableCell className={cn(BALANCE_MODAL_TD_DERECHA_CLASS, BALANCE_MODAL_ALIGN_MIDDLE_PX_2_CLASS)}>
                      {fmtPct(f.monto, total)}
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
