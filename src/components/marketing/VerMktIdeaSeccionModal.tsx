"use client";

import { Dialog } from "@/components/ui/dialog";
import AppModal from "@/components/shared/AppModal";
import ModalMicroLabel from "@/components/shared/ModalMicroLabel";
import { Button } from "@/components/ui/button";
import {
  FLEX_COL_GAP_1_CLASS,
  FLEX_COL_GAP_4_CLASS,
  FLEX_W_FULL_JUSTIFY_END_CLASS,
  TEXT_SM_FONT_MEDIUM_FOREGROUND_CLASS,
  WHITESPACE_PRE_WRAP_TEXT_SM_FOREGROUND_CLASS,
} from "@/lib/ui-classes";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  nombre: string;
  resumen: string;
}

export default function VerMktIdeaSeccionModal({
  open,
  onOpenChange,
  nombre,
  resumen,
}: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <AppModal
        title="Ver Sección"
        size="sm"
        scrollBody
        hideBodyScrollbars
        actions={
          <div className={FLEX_W_FULL_JUSTIFY_END_CLASS}>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cerrar
            </Button>
          </div>
        }
      >
        <div className={FLEX_COL_GAP_4_CLASS}>
          <div className={FLEX_COL_GAP_1_CLASS}>
            <ModalMicroLabel>Nombre</ModalMicroLabel>
            <p className={TEXT_SM_FONT_MEDIUM_FOREGROUND_CLASS}>{nombre || "—"}</p>
          </div>
          <div className={FLEX_COL_GAP_1_CLASS}>
            <ModalMicroLabel>Resumen</ModalMicroLabel>
            <p className={WHITESPACE_PRE_WRAP_TEXT_SM_FOREGROUND_CLASS}>
              {resumen.trim() ? resumen : "—"}
            </p>
          </div>
        </div>
      </AppModal>
    </Dialog>
  );
}
