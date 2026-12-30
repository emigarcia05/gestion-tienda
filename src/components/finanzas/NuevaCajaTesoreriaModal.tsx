"use client";

import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Dialog } from "@/components/ui/dialog";
import AppModal from "@/components/shared/AppModal";
import { Button } from "@/components/ui/button";
import { crearCajaTesoreriaAction } from "@/actions/cajasTesoreria";
import CajaTesoreriaCamposForm from "@/components/finanzas/CajaTesoreriaCamposForm";
import {
  tipoValorDesdeTipoCaja,
  cajaTesoreriaUsaSucursal,
} from "@/lib/cajasTesoreriaTipos";
import { useCatalogosCajaTesoreria } from "@/lib/hooks/useCatalogosCajaTesoreria";
import { useTitularesFinancierosTesoreria } from "@/lib/hooks/useTitularesFinancierosTesoreria";
import type { TipoCajaTesoreria, TipoValorTesoreria } from "@prisma/client";
import {
  MODAL_FOOTER_ACTIONS_CLASS,
  MODAL_MAX_W_XL_CLASS,
} from "@/lib/ui-classes";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated?: () => void;
}

export default function NuevaCajaTesoreriaModal({ open, onOpenChange, onCreated }: Props) {
  const { entidades, sucursales } = useCatalogosCajaTesoreria(open);
  const [entidadId, setEntidadId] = useState("");
  const [titular, setTitular] = useState("");
  const [sucursalId, setSucursalId] = useState("");
  const [tipoCaja, setTipoCaja] = useState<TipoCajaTesoreria>("EFECTIVO");
  const [tipoValor, setTipoValor] = useState<TipoValorTesoreria>("EFECTIVO");
  const [recibeCheque, setRecibeCheque] = useState(false);
  const [depositaCheque, setDepositaCheque] = useState(false);
  const [emiteCheque, setEmiteCheque] = useState(false);
  const [saving, setSaving] = useState(false);
  const titulares = useTitularesFinancierosTesoreria(open);

  const disabledSubmit = useMemo(
    () =>
      saving ||
      titular.trim().length === 0 ||
      tipoCaja.trim().length === 0,
    [saving, titular, tipoCaja]
  );

  function resetForm() {
    setEntidadId("");
    setTitular("");
    setSucursalId("");
    setTipoCaja("EFECTIVO");
    setTipoValor(tipoValorDesdeTipoCaja("EFECTIVO"));
    setRecibeCheque(false);
    setDepositaCheque(false);
    setEmiteCheque(false);
  }

  async function handleSubmit() {
    if (disabledSubmit) return;
    setSaving(true);
    try {
      const res = await crearCajaTesoreriaAction({
        entidadId,
        titular,
        sucursalId: cajaTesoreriaUsaSucursal(tipoCaja) ? sucursalId : null,
        tipoCaja,
        tipoValor,
        recibeCheque,
        depositaCheque,
        emiteCheque,
      });
      if (!res.ok) {
        toast.error(res.error ?? "No se pudo crear la caja.");
        return;
      }

      toast.success("Caja creada correctamente.");
      onOpenChange(false);
      resetForm();
      onCreated?.();
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next && !saving) resetForm();
        onOpenChange(next);
      }}
    >
      <AppModal
        title="CREAR CAJA"
        size="md"
        className={MODAL_MAX_W_XL_CLASS}
        actions={
          <div className={MODAL_FOOTER_ACTIONS_CLASS}>
            <Button
              type="button"
              variant="outline"
              disabled={saving}
              onClick={() => {
                if (saving) return;
                resetForm();
                onOpenChange(false);
              }}
            >
              Cancelar
            </Button>
            <Button type="button" disabled={disabledSubmit} onClick={handleSubmit}>
              Guardar
            </Button>
          </div>
        }
      >
        <CajaTesoreriaCamposForm
          saving={saving}
          tipoCaja={tipoCaja}
          onTipoCajaChange={setTipoCaja}
          entidadId={entidadId}
          onEntidadIdChange={setEntidadId}
          entidades={entidades}
          sucursalId={sucursalId}
          onSucursalIdChange={setSucursalId}
          sucursales={sucursales}
          titular={titular}
          onTitularChange={setTitular}
          titulares={titulares}
          tipoValor={tipoValor}
          onTipoValorChange={setTipoValor}
          recibeCheque={recibeCheque}
          onRecibeChequeChange={setRecibeCheque}
          depositaCheque={depositaCheque}
          onDepositaChequeChange={setDepositaCheque}
          emiteCheque={emiteCheque}
          onEmiteChequeChange={setEmiteCheque}
        />
      </AppModal>
    </Dialog>
  );
}
