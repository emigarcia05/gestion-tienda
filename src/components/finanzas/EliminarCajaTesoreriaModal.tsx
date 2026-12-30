"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Dialog } from "@/components/ui/dialog";
import AppModal from "@/components/shared/AppModal";
import { Button } from "@/components/ui/button";
import { eliminarCajaTesoreriaAction } from "@/actions/cajasTesoreria";
import type { TesoreriaCajaFila } from "@/components/finanzas/TablaTesoreriaCajas";
import { etiquetaTipoCajaEnPantalla } from "@/lib/cajasTesoreriaTipos";
import type { TipoCajaTesoreria } from "@prisma/client";
import {
  FLEX_COL_GAP_2_CLASS,
  FONT_SEMIBOLD_FOREGROUND_CLASS,
  MODAL_FOOTER_ACTIONS_CLASS,
  TEXT_SM_MUTED_CLASS,
} from "@/lib/ui-classes";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  caja: TesoreriaCajaFila | null;
  onDeleted?: () => void;
}

export default function EliminarCajaTesoreriaModal({
  open,
  onOpenChange,
  caja,
  onDeleted,
}: Props) {
  const [pending, setPending] = useState(false);
  const esCheque = caja?.tipoCaja === "CHEQUE";

  async function handleDelete() {
    if (!caja) return;
    setPending(true);
    try {
      const res = await eliminarCajaTesoreriaAction({ id: caja.id });
      if (!res.ok) {
        toast.error(res.error ?? "No se pudo eliminar la caja.");
        return;
      }
      toast.success("Caja eliminada correctamente.");
      onOpenChange(false);
      onDeleted?.();
    } finally {
      setPending(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(next) => (!pending ? onOpenChange(next) : undefined)}>
      <AppModal
        title="ELIMINAR CAJA"
        size="sm"
        actions={
          <div className={MODAL_FOOTER_ACTIONS_CLASS}>
            <Button type="button" variant="outline" disabled={pending} onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="button" variant="destructive" disabled={pending || !caja} onClick={() => void handleDelete()}>
              Eliminar
            </Button>
          </div>
        }
      >
        {caja ? (
          <div className={FLEX_COL_GAP_2_CLASS}>
            <p className={TEXT_SM_MUTED_CLASS}>
              ¿Eliminar la caja{" "}
              <span className={FONT_SEMIBOLD_FOREGROUND_CLASS}>{caja.entidadNombre}</span>
              {caja.titular ? (
                <>
                  {" "}
                  (<span className={FONT_SEMIBOLD_FOREGROUND_CLASS}>{caja.titular}</span>)
                </>
              ) : null}
              {caja.tipoCaja ? (
                <>
                  {" "}
                  · {etiquetaTipoCajaEnPantalla(caja.tipoCaja as TipoCajaTesoreria)}
                </>
              ) : null}
              ? Esta acción no se puede deshacer.
            </p>
            {esCheque ? (
              <p className={TEXT_SM_MUTED_CLASS}>
                Si la caja tiene cheques asociados, primero hay que transferirlos o eliminarlos.
              </p>
            ) : null}
          </div>
        ) : (
          <p className={TEXT_SM_MUTED_CLASS}>Seleccioná una caja para eliminar.</p>
        )}
      </AppModal>
    </Dialog>
  );
}
