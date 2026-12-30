"use client";

import { Dialog } from "@/components/ui/dialog";
import AppModal from "@/components/shared/AppModal";
import ModalMicroLabel from "@/components/shared/ModalMicroLabel";
import { Button } from "@/components/ui/button";
import {
  FIN_ANA_COS_FINA_IMP_CHEQUE_FACTOR,
  FIN_ANA_COS_FINA_IVA_FACTOR,
} from "@/lib/finAnaCosFina";
import { cn } from "@/lib/utils";
import {
  FLEX_COL_GAP_2_BORDER_T_PT_4_CLASS,
  FLEX_COL_GAP_2_CLASS,
  FLEX_COL_GAP_5_CLASS,
  MODAL_MAX_W_XL_CLASS,
  TEXT_SM_LEADING_RELAXED_FOREGROUND_CLASS,
} from "@/lib/ui-classes";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

function FormulaLinea({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <p className={cn(TEXT_SM_LEADING_RELAXED_FOREGROUND_CLASS, className)}>
      {children}
    </p>
  );
}

function FormulaDestacada({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <p
      className={cn(
        "rounded-md border border-border bg-muted/30 px-3 py-2 font-mono text-xs leading-relaxed text-foreground",
        className
      )}
    >
      {children}
    </p>
  );
}

export default function CalculoCxTotalFinAnaCosFinaModal({ open, onOpenChange }: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <AppModal
        title="Cálculo Cx. Total"
        size="lg"
        className={MODAL_MAX_W_XL_CLASS}
        scrollBody
        actions={
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cerrar
          </Button>
        }
      >
        <div className={FLEX_COL_GAP_5_CLASS}>
          <div className={FLEX_COL_GAP_2_CLASS}>
            <ModalMicroLabel>COMPONENTES</ModalMicroLabel>
            <FormulaLinea>
              <strong>CX TERMINAL</strong> = ARANCEL + CX FINANCIERO
            </FormulaLinea>
            <FormulaLinea>
              <strong>IVA</strong> = (CX TERMINAL × {FIN_ANA_COS_FINA_IVA_FACTOR.toLocaleString("es-AR")}) −
              CX TERMINAL
            </FormulaLinea>
            <FormulaLinea>
              <strong>IMP. CHEQUE</strong>
            </FormulaLinea>
            <div className="ml-4 flex flex-col gap-2 border-l-2 border-border pl-3">
              <FormulaLinea>
                <strong>IMP. CHEQUE</strong> = FALSE → 0
              </FormulaLinea>
              <FormulaLinea>
                <strong>IMP. CHEQUE</strong> = TRUE →
              </FormulaLinea>
              <FormulaDestacada>
                (1 − (CX TERMINAL + IVA) / 100) ×{" "}
                {FIN_ANA_COS_FINA_IMP_CHEQUE_FACTOR.toLocaleString("es-AR")} × 100
              </FormulaDestacada>
            </div>
          </div>

          <div className={FLEX_COL_GAP_2_BORDER_T_PT_4_CLASS}>
            <ModalMicroLabel>CX TOTAL</ModalMicroLabel>
            <FormulaLinea>
              <strong>S/ IVA</strong> = CX TERMINAL + IMP. CHEQUE
            </FormulaLinea>
            <FormulaLinea>
              <strong>C/ IVA</strong> = CX TERMINAL + IVA + IMP. CHEQUE
            </FormulaLinea>
          </div>
        </div>
      </AppModal>
    </Dialog>
  );
}
