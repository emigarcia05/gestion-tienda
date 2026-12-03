"use client";

import { useState } from "react";
import { Check, Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import EditarFinAnaCosFinaModal from "@/components/finanzas/EditarFinAnaCosFinaModal";
import {
  cxTotalConIvaFinAnaCosFina,
  cxTotalSinIvaFinAnaCosFina,
  fmtPorcentajeDosDecimalesFinAnaCosFina,
} from "@/lib/finAnaCosFina";
import { cn } from "@/lib/utils";
import { fmtCelda } from "@/lib/format";
import {
  TABLE_ROW_ACTION_ICON_CLASS,
  TABLE_ROW_ICON_BUTTON_FILLED_BRAND_CLASS,
} from "@/lib/ui-classes";
import type { FinAnaCosFinaItem } from "@/services/finAnaCosFina.service";

export type FinAnaCosFinaFila = FinAnaCosFinaItem;

interface Props {
  filas: FinAnaCosFinaFila[];
  esEditor: boolean;
  onFilaActualizada: (fila: FinAnaCosFinaFila) => void;
}

const TH_COLUMNA_CLASS = "text-center leading-tight";

function CeldaPorcentajeLectura({ valor, etiqueta }: { valor: number; etiqueta: string }) {
  return (
    <span className="block w-full text-center text-xs tabular-nums" aria-label={etiqueta}>
      {fmtPorcentajeDosDecimalesFinAnaCosFina(valor)}%
    </span>
  );
}

export default function TablaFinAnaCosFina({ filas, esEditor, onFilaActualizada }: Props) {
  const [filaEditar, setFilaEditar] = useState<FinAnaCosFinaFila | null>(null);

  return (
    <>
      <div className="contenedor-tabla-gestion flex min-h-0 flex-1 flex-col overflow-hidden">
        <div className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto">
          <Table variant="compact">
            <TableHeader>
              <TableRow>
                <TableHead className={cn("w-[14%]", TH_COLUMNA_CLASS)}>FORMA PAGO</TableHead>
                <TableHead className={cn("w-[11%]", TH_COLUMNA_CLASS)}>ENTIDAD</TableHead>
                <TableHead className={cn("w-[10%]", TH_COLUMNA_CLASS)}>CUOTAS</TableHead>
                <TableHead className={cn("w-[13%]", TH_COLUMNA_CLASS)}>MÉTODO</TableHead>
                <TableHead className={cn("w-[7%]", TH_COLUMNA_CLASS)}>IMP. CHEQUE</TableHead>
                <TableHead className={cn("w-[8%]", TH_COLUMNA_CLASS)}>DÍAS ACRED.</TableHead>
                <TableHead className={cn("w-[8%]", TH_COLUMNA_CLASS)}>ARANCEL</TableHead>
                <TableHead className={cn("w-[8%]", TH_COLUMNA_CLASS)}>CX FIN.</TableHead>
                <TableHead className={cn("w-[8%]", TH_COLUMNA_CLASS)}>
                  CX TOTAL
                  <br />
                  S/ IVA
                </TableHead>
                <TableHead className={cn("w-[8%]", TH_COLUMNA_CLASS)}>
                  CX TOTAL
                  <br />
                  C/ IVA
                </TableHead>
                {esEditor ? (
                  <TableHead className={cn("w-[5%]", TH_COLUMNA_CLASS)}>ACC</TableHead>
                ) : null}
              </TableRow>
            </TableHeader>
            <TableBody>
              {filas.map((fila) => (
                <TableRow key={fila.id}>
                  <TableCell className="celda-datos text-center text-xs">
                    {fila.pagoNombre}
                  </TableCell>
                  <TableCell className="celda-datos text-center text-xs font-medium">
                    {fmtCelda(fila.terminalNombre)}
                  </TableCell>
                  <TableCell className="celda-datos text-center text-xs">
                    {fmtCelda(fila.cuotas)}
                  </TableCell>
                  <TableCell className="celda-datos text-center text-xs">
                    {fmtCelda(fila.metodoNombres.join(", "))}
                  </TableCell>
                  <TableCell className="celda-datos celda-datos--accion-relleno-fila">
                    <div className="flex h-full w-full items-center justify-center">
                      {fila.impCheque ? (
                        <Check
                          className={cn(TABLE_ROW_ACTION_ICON_CLASS, "text-[#0072bb]")}
                          aria-label="Imp. cheque: sí"
                        />
                      ) : null}
                    </div>
                  </TableCell>
                  <TableCell className="celda-datos text-center text-xs tabular-nums">
                    {fmtCelda(fila.diasAcreditacion)}
                  </TableCell>
                  <TableCell className="celda-datos">
                    <CeldaPorcentajeLectura
                      valor={fila.arancel}
                      etiqueta={`Arancel ${fila.terminalNombre} ${fila.pagoNombre}`}
                    />
                  </TableCell>
                  <TableCell className="celda-datos">
                    <CeldaPorcentajeLectura
                      valor={fila.costoFinanciero}
                      etiqueta={`Cx. financiero ${fila.terminalNombre} ${fila.pagoNombre}`}
                    />
                  </TableCell>
                  <TableCell className="celda-datos">
                    <CeldaPorcentajeLectura
                      valor={cxTotalSinIvaFinAnaCosFina(
                        fila.impCheque,
                        fila.arancel,
                        fila.costoFinanciero
                      )}
                      etiqueta={`Cx. total sin IVA ${fila.terminalNombre} ${fila.pagoNombre}`}
                    />
                  </TableCell>
                  <TableCell className="celda-datos">
                    <CeldaPorcentajeLectura
                      valor={cxTotalConIvaFinAnaCosFina(
                        fila.impCheque,
                        fila.arancel,
                        fila.costoFinanciero
                      )}
                      etiqueta={`Cx. total con IVA ${fila.terminalNombre} ${fila.pagoNombre}`}
                    />
                  </TableCell>
                  {esEditor ? (
                    <TableCell className="celda-datos">
                      <div className="flex items-center justify-center">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className={TABLE_ROW_ICON_BUTTON_FILLED_BRAND_CLASS}
                          aria-label={`Editar ${fila.pagoNombre} ${fila.terminalNombre}`}
                          onClick={() => setFilaEditar(fila)}
                        >
                          <Pencil className={TABLE_ROW_ACTION_ICON_CLASS} aria-hidden />
                        </Button>
                      </div>
                    </TableCell>
                  ) : null}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>
      <EditarFinAnaCosFinaModal
        open={filaEditar != null}
        onOpenChange={(next) => {
          if (!next) setFilaEditar(null);
        }}
        fila={filaEditar}
        onFilaActualizada={(actualizada) => {
          onFilaActualizada(actualizada);
          setFilaEditar(actualizada);
        }}
      />
    </>
  );
}
