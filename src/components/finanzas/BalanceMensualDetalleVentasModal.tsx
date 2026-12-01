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
import type { DetalleVentaRubroBalance } from "@/services/ventasMensuales.service";

const TH_DERECHA = "text-right whitespace-nowrap";
const TD_DERECHA = "celda-datos text-right tabular-nums font-normal";
const CELL_MIN = "min-w-0";

function fmtMonto(n: number) {
  if (n === 0) return "—";
  const texto = `$${fmtPrecio(Math.abs(n))}`;
  return n < 0 ? `-${texto}` : texto;
}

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
                  <col className="w-[46%]" />
                  <col className="w-[28%]" />
                  <col className="w-[26%]" />
                </colgroup>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead className={cn(CELL_MIN, "!text-left")}>RUBRO</TableHead>
                    <TableHead className={cn(TH_DERECHA, CELL_MIN)}>MONTO</TableHead>
                    <TableHead
                      className={cn(TH_DERECHA, CELL_MIN)}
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
                        <TableCell className={cn(CELL_MIN, "celda-datos align-middle !text-left")}>
                          <span className="font-medium text-foreground">{f.rubroNombre}</span>
                        </TableCell>
                        <TableCell className={cn(TD_DERECHA, "align-middle px-2")}>
                          {fmtMonto(f.monto)}
                        </TableCell>
                        <TableCell className={cn(TD_DERECHA, "align-middle px-2")}>
                          {fmtPct(f.monto, total)}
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
