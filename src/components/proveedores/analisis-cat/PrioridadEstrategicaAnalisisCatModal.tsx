"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import AppModal from "@/components/shared/AppModal";
import ModalMicroLabel from "@/components/shared/ModalMicroLabel";

import {
  FLEX_COL_GAP_1_CLASS,
  FLEX_COL_GAP_2_CLASS,
  TEXT_CENTER_SM_FONT_SEMIBOLD_FOREGROUND_CLASS,
} from "@/lib/ui-classes";

interface Props {
  open: boolean;
  familiaNombre: string;
  valorInicial: number | null;
  pending: boolean;
  onOpenChange: (open: boolean) => void;
  onGuardar: (prioridad: number | null) => void;
}

/** Fija el puesto de una familia sin depender de M.C. PONDERADO. */
export default function PrioridadEstrategicaAnalisisCatModal({
  open,
  familiaNombre,
  valorInicial,
  pending,
  onOpenChange,
  onGuardar,
}: Props) {
  const clave = `${open ? "1" : "0"}:${valorInicial ?? ""}:${familiaNombre}`;
  const [aplicada, setAplicada] = useState(clave);
  const [texto, setTexto] = useState(valorInicial == null ? "" : String(valorInicial));
  if (clave !== aplicada) {
    setAplicada(clave);
    setTexto(valorInicial == null ? "" : String(valorInicial));
  }

  function guardar() {
    const limpio = texto.trim();
    onGuardar(limpio === "" ? null : Number(limpio));
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <AppModal
        size="sm"
        padding="sm"
        title="PRIORIDAD ESTRATÉGICA"
        actions={
          <Button type="button" disabled={pending} onClick={guardar}>
            Guardar
          </Button>
        }
      >
        <div className={FLEX_COL_GAP_2_CLASS}>
          <p className={TEXT_CENTER_SM_FONT_SEMIBOLD_FOREGROUND_CLASS}>{familiaNombre}</p>
          <p className="text-center text-xs text-foreground">
            Vacío: el puesto sale de M.C. PONDERADO. Un número fija esta familia en esa posición.
          </p>
          <label className={FLEX_COL_GAP_1_CLASS}>
            <ModalMicroLabel>PRIORIDAD</ModalMicroLabel>
            <Input
              inputMode="numeric"
              value={texto}
              disabled={pending}
              autoFocus
              placeholder="AUTOMÁTICA"
              onChange={(event) => setTexto(event.target.value.replace(/\D/g, "").slice(0, 3))}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  guardar();
                }
              }}
            />
          </label>
        </div>
      </AppModal>
    </Dialog>
  );
}
