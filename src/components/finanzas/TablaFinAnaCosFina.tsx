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
  CELDA_ACCION_RELLENO_CLASS,
  CELDA_CENTRO_TEXT_XS_CLASS,
  CELDA_CENTRO_TEXT_XS_FONT_MEDIUM_CLASS,
  CONTENEDOR_TABLA_FLEX_OVERFLOW_HIDDEN_CLASS,
  FLEX_H_FULL_W_FULL_CENTER_CLASS,
  FLEX_ITEMS_CENTER_JUSTIFY_CENTER_CLASS,
  MIN_H_0_FLEX_1_OVERFLOW_X_HIDDEN_Y_AUTO_CLASS,
  TABLE_ROW_ACTION_ICON_CLASS,
  TABLE_ROW_ICON_BUTTON_FILLED_BRAND_CLASS,
  TEXT_CENTER_LEADING_TIGHT_CLASS,
} from "@/lib/ui-classes";
import type { FinAnaCosFinaItem } from "@/services/finAnaCosFina.service";

export type FinAnaCosFinaFila = FinAnaCosFinaItem;

interface Props {
  filas: FinAnaCosFinaFila[];
  esEditor: boolean;
  onFilaActualizada: (fila: FinAnaCosFinaFila) => void;
}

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
      <div className={CONTENEDOR_TABLA_FLEX_OVERFLOW_HIDDEN_CLASS}>
        <div className={MIN_H_0_FLEX_1_OVERFLOW_X_HIDDEN_Y_AUTO_CLASS}>
          <Table variant="compact">
            <TableHeader>
              <TableRow>
                <TableHead className={cn("w-[14%]", TEXT_CENTER_LEADING_TIGHT_CLASS)}>FORMA PAGO</TableHead>
                <TableHead className={cn("w-[11%]", TEXT_CENTER_LEADING_TIGHT_CLASS)}>ENTIDAD</TableHead>
                <TableHead className={cn("w-[10%]", TEXT_CENTER_LEADING_TIGHT_CLASS)}>CUOTAS</TableHead>
                <TableHead className={cn("w-[13%]", TEXT_CENTER_LEADING_TIGHT_CLASS)}>MÉTODO</TableHead>
                <TableHead className={cn("w-[7%]", TEXT_CENTER_LEADING_TIGHT_CLASS)}>IMP. CHEQUE</TableHead>
                <TableHead className={cn("w-[8%]", TEXT_CENTER_LEADING_TIGHT_CLASS)}>DÍAS ACRED.</TableHead>
                <TableHead className={cn("w-[8%]", TEXT_CENTER_LEADING_TIGHT_CLASS)}>ARANCEL</TableHead>
                <TableHead className={cn("w-[8%]", TEXT_CENTER_LEADING_TIGHT_CLASS)}>CX FIN.</TableHead>
                <TableHead className={cn("w-[8%]", TEXT_CENTER_LEADING_TIGHT_CLASS)}>
                  CX TOTAL
                  <br />
                  S/ IVA
                </TableHead>
                <TableHead className={cn("w-[8%]", TEXT_CENTER_LEADING_TIGHT_CLASS)}>
                  CX TOTAL
                  <br />
                  C/ IVA
                </TableHead>
                {esEditor ? (
                  <TableHead className={cn("w-[5%]", TEXT_CENTER_LEADING_TIGHT_CLASS)}>ACC</TableHead>
                ) : null}
              </TableRow>
            </TableHeader>
            <TableBody>
              {filas.map((fila) => (
                <TableRow key={fila.id}>
                  <TableCell className={CELDA_CENTRO_TEXT_XS_CLASS}>
                    {fila.pagoNombre}
                  </TableCell>
                  <TableCell className={CELDA_CENTRO_TEXT_XS_FONT_MEDIUM_CLASS}>
                    {fmtCelda(fila.terminalNombre)}
                  </TableCell>
                  <TableCell className={CELDA_CENTRO_TEXT_XS_CLASS}>
                    {fmtCelda(fila.cuotas)}
                  </TableCell>
                  <TableCell className={CELDA_CENTRO_TEXT_XS_CLASS}>
                    {fmtCelda(fila.metodoNombres.join(", "))}
                  </TableCell>
                  <TableCell className={CELDA_ACCION_RELLENO_CLASS}>
                    <div className={FLEX_H_FULL_W_FULL_CENTER_CLASS}>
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
                      <div className={FLEX_ITEMS_CENTER_JUSTIFY_CENTER_CLASS}>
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
