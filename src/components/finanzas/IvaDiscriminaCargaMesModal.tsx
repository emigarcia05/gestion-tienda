"use client";

import { useEffect, useMemo, useState } from "react";
import { Dialog } from "@/components/ui/dialog";
import AppModal from "@/components/shared/AppModal";
import { Button } from "@/components/ui/button";
import ModalMicroLabel from "@/components/shared/ModalMicroLabel";
import SelectDiscriminaIva, {
  type DiscriminaIvaRespuesta,
} from "@/components/finanzas/SelectDiscriminaIva";
import type { PendienteDiscriminaIvaCargaMesItem } from "@/services/finBalGastoMensualBalance.service";
import {
  FLEX_W_FULL_FLEX_WRAP_JUSTIFY_END_GAP_2_CLASS,
  GRID_GAP_3_CLASS,
  RECUADRO_MUTED_30_CLASS,
} from "@/lib/ui-classes";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  items: PendienteDiscriminaIvaCargaMesItem[];
  onConfirm: (ivaPorGastoFinalId: Record<string, boolean>) => void;
}

/** Modal previo a «Gasto fijo» / cargar mes: política `PREGUNTA` en `bal_gasto.iva`. */
export default function IvaDiscriminaCargaMesModal({ open, onOpenChange, items, onConfirm }: Props) {
  const [decisiones, setDecisiones] = useState<Record<string, DiscriminaIvaRespuesta>>({});

  useEffect(() => {
    if (!open) return;
    const init: Record<string, DiscriminaIvaRespuesta> = {};
    for (const it of items) init[it.gastoFinalId] = "none";
    queueMicrotask(() => {
      setDecisiones(init);
    });
  }, [open, items]);

  const completo = useMemo(() => {
    if (items.length === 0) return true;
    return items.every((it) => decisiones[it.gastoFinalId] === "si" || decisiones[it.gastoFinalId] === "no");
  }, [items, decisiones]);

  function handleConfirm() {
    const out: Record<string, boolean> = {};
    for (const it of items) {
      const v = decisiones[it.gastoFinalId];
      if (v !== "si" && v !== "no") return;
      out[it.gastoFinalId] = v === "si";
    }
    onConfirm(out);
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <AppModal
        title="Discriminación de IVA"
        size="lg"
        className="max-w-lg"
        padding="sm"
        actions={
          <div className={FLEX_W_FULL_FLEX_WRAP_JUSTIFY_END_GAP_2_CLASS}>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="button" disabled={!completo} onClick={handleConfirm}>
              Continuar y cargar mes
            </Button>
          </div>
        }
      >
        <div className="grid max-h-[min(55vh,22rem)] gap-3 overflow-y-auto text-sm">
          <p className="text-muted-foreground">
            Algunos gastos del catálogo tienen política de IVA «pregunta». Indicá si discrimina IVA (SI / NO) por
            cada uno antes de crear las filas del mes.
          </p>
          <ul className={GRID_GAP_3_CLASS}>
            {items.map((it) => (
              <li
                key={it.gastoFinalId}
                className={RECUADRO_MUTED_30_CLASS}
              >
                <div className="mb-2 font-medium text-foreground leading-snug">{it.etiqueta}</div>
                <ModalMicroLabel className="mb-1 block">
                  ¿El gasto discrimina IVA? <span className="text-destructive">*</span>
                </ModalMicroLabel>
                <SelectDiscriminaIva
                  value={decisiones[it.gastoFinalId] ?? "none"}
                  onValueChange={(valor) =>
                    setDecisiones((prev) => ({
                      ...prev,
                      [it.gastoFinalId]: valor,
                    }))
                  }
                  ariaLabel={`¿El gasto discrimina IVA? ${it.etiqueta}`}
                />
              </li>
            ))}
          </ul>
        </div>
      </AppModal>
    </Dialog>
  );
}
