"use client";

import { useState } from "react";
import { toast } from "sonner";
import { guardarRelacionObjetivoBalIvaAction } from "@/actions/balIva";
import AppModal from "@/components/shared/AppModal";
import ModalMicroLabel from "@/components/shared/ModalMicroLabel";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import type { RangoRelacionObjetivoIva } from "@/lib/balIva";
import {
  FLEX_COL_GAP_1_CLASS,
  FLEX_COL_GAP_3_CLASS,
} from "@/lib/ui-classes";

function enteroPct(raw: string): number | null {
  const texto = raw.trim();
  if (!/^-?\d+$/.test(texto)) return null;
  return Number(texto);
}

interface Props {
  open: boolean;
  objetivo: RangoRelacionObjetivoIva | null;
  onOpenChange: (open: boolean) => void;
  onGuardado: () => void;
}

export default function RelacionObjetivoBalIvaModal({
  open,
  objetivo,
  onOpenChange,
  onGuardado,
}: Props) {
  const [minimo, setMinimo] = useState(objetivo ? String(objetivo.minimoPct) : "");
  const [maximo, setMaximo] = useState(objetivo ? String(objetivo.maximoPct) : "");
  const [guardando, setGuardando] = useState(false);

  async function guardar() {
    const minimoPct = enteroPct(minimo);
    const maximoPct = enteroPct(maximo);
    if (minimoPct == null || maximoPct == null) {
      toast.error("Ingresá el mínimo y el máximo en porcentaje entero.");
      return;
    }
    setGuardando(true);
    try {
      const res = await guardarRelacionObjetivoBalIvaAction({ minimoPct, maximoPct });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success("Relación objetivo guardada.");
      onGuardado();
      onOpenChange(false);
    } finally {
      setGuardando(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(next) => (!guardando ? onOpenChange(next) : null)}>
      <AppModal
        title="RELACIÓN OBJETIVO"
        size="sm"
        actions={
          <>
            <Button type="button" variant="outline" disabled={guardando} onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="button" disabled={guardando} onClick={() => void guardar()}>
              {guardando ? "Guardando..." : "Guardar"}
            </Button>
          </>
        }
      >
        <div className={FLEX_COL_GAP_3_CLASS}>
          <div className={FLEX_COL_GAP_1_CLASS}>
            <ModalMicroLabel>MÍNIMO</ModalMicroLabel>
            <Input
              value={minimo}
              onChange={(event) => setMinimo(event.target.value)}
              inputMode="numeric"
              aria-label="Mínimo"
              placeholder="-100 a 100"
              disabled={guardando}
            />
          </div>
          <div className={FLEX_COL_GAP_1_CLASS}>
            <ModalMicroLabel>MÁXIMO</ModalMicroLabel>
            <Input
              value={maximo}
              onChange={(event) => setMaximo(event.target.value)}
              inputMode="numeric"
              aria-label="Máximo"
              placeholder="-100 a 100"
              disabled={guardando}
            />
          </div>
        </div>
      </AppModal>
    </Dialog>
  );
}
