"use client";

import { Dialog } from "@/components/ui/dialog";
import AppModal from "@/components/shared/AppModal";
import { Button } from "@/components/ui/button";

import {
  FLEX_COL_GAP_3_CLASS,
} from "@/lib/ui-classes";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  puedeComparar: boolean;
  onElegirReferencia: () => void;
  onElegirComparar: () => void;
}

/** Elige si el alta de Comp. Para Compra es un precio de referencia o un ítem a comparar. */
export default function NuevoItemCompraAnalisisCatModal({
  open,
  onOpenChange,
  puedeComparar,
  onElegirReferencia,
  onElegirComparar,
}: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <AppModal
        title="NUEVO ÍTEM"
        size="sm"
        actions={
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Volver
          </Button>
        }
      >
        <div className={FLEX_COL_GAP_3_CLASS}>
          <Button type="button" variant="outline" className="h-12 w-full border-primary" onClick={onElegirReferencia}>
            Px Referencia
          </Button>
          <span className="block" title={puedeComparar ? undefined : "Elegí una presentación"}>
            <Button
              type="button"
              variant="outline"
              className="h-12 w-full border-primary"
              disabled={!puedeComparar}
              onClick={onElegirComparar}
            >
              Item a Comparar
            </Button>
          </span>
        </div>
      </AppModal>
    </Dialog>
  );
}
