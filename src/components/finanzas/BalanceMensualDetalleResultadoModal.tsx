"use client";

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
import { cn } from "@/lib/utils";

const TH_DERECHA = "text-right whitespace-nowrap";
const TD_DERECHA = "celda-datos text-right tabular-nums font-normal";
const CELL_MIN = "min-w-0";

export type FilaComposicionResultadoBalance = {
  concepto: string;
  monto: number;
  esTotal?: boolean;
};

function fmtMonto(n: number) {
  if (n === 0) return "—";
  const texto = `$${fmtPrecio(Math.abs(n))}`;
  return n < 0 ? `-${texto}` : texto;
}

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
                  {filas.length === 0 ? (
                    <EmptyTableRow colSpan={2} message="No hay datos para este periodo." />
                  ) : (
                    filas.map((f) => (
                      <TableRow key={f.concepto}>
                        <TableCell className={cn(CELL_MIN, "celda-datos align-middle !text-left")}>
                          <span className={cn("text-foreground", f.esTotal ? "font-bold" : "font-medium")}>
                            {f.concepto}
                          </span>
                        </TableCell>
                        <TableCell
                          className={cn(TD_DERECHA, "align-middle px-2", f.esTotal && "font-bold")}
                        >
                          {fmtMonto(f.monto)}
                        </TableCell>
                      </TableRow>
                    ))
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
