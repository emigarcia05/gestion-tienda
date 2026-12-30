"use client";

import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Dialog } from "@/components/ui/dialog";
import AppModal from "@/components/shared/AppModal";
import { Button } from "@/components/ui/button";
import { editarCajaTesoreriaAction } from "@/actions/cajasTesoreria";
import type { TesoreriaCajaFila } from "@/components/finanzas/TablaTesoreriaCajas";
import {
  cajaTesoreriaUsaSucursal,
  etiquetaCajaTesoreria,
} from "@/lib/cajasTesoreriaTipos";
import { useCatalogosCajaTesoreria } from "@/lib/hooks/useCatalogosCajaTesoreria";
import { useTitularesFinancierosTesoreria } from "@/lib/hooks/useTitularesFinancierosTesoreria";
import type {
  TipoCajaTesoreria,
  TipoValorTesoreria,
} from "@prisma/client";
import CajaTesoreriaCamposForm from "@/components/finanzas/CajaTesoreriaCamposForm";
import EliminarCajaTesoreriaModal from "@/components/finanzas/EliminarCajaTesoreriaModal";
import { MODAL_MAX_W_XL_CLASS } from "@/lib/ui-classes";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  caja: TesoreriaCajaFila | null;
  onUpdated?: () => void;
}

export default function EditarCajaTesoreriaModal({
  open,
  onOpenChange,
  caja,
  onUpdated,
}: Props) {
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
  const [openEliminar, setOpenEliminar] = useState(false);
  const titulares = useTitularesFinancierosTesoreria(open, caja?.titular);

  const tituloCaja = useMemo(() => {
    const entidadNombre =
      entidades.find((entidad) => entidad.id === entidadId)?.nombre ??
      (caja && entidadId !== "" && entidadId === (caja.entidadId ?? "")
        ? caja.entidadNombre
        : "");
    const sucursalNombre = cajaTesoreriaUsaSucursal(tipoCaja)
      ? (sucursales.find((sucursal) => sucursal.id === sucursalId)?.nombre ??
        (caja && sucursalId !== "" && sucursalId === (caja.sucursalId ?? "")
          ? caja.sucursalNombre
          : ""))
      : "";
    return etiquetaCajaTesoreria({
      tipoCaja,
      titular,
      entidad: entidadNombre.trim() ? { nombre: entidadNombre } : null,
      sucursal: sucursalNombre.trim() ? { nombre: sucursalNombre } : null,
      tipoValor,
    });
  }, [caja, entidadId, entidades, sucursalId, sucursales, tipoCaja, tipoValor, titular]);

  useEffect(() => {
    if (!open || !caja) return;
    setTitular(caja.titular);
    setSucursalId(caja.sucursalId ?? "");
    setEntidadId(caja.entidadId ?? "");
    setTipoCaja(caja.tipoCaja as TipoCajaTesoreria);
    setTipoValor(caja.tipoValor as TipoValorTesoreria);
    setRecibeCheque(caja.recibeCheque);
    setDepositaCheque(caja.depositaCheque);
    setEmiteCheque(caja.emiteCheque);
  }, [open, caja]);

  function resetForm() {
    setEntidadId("");
    setTitular("");
    setSucursalId("");
    setTipoCaja("EFECTIVO");
    setTipoValor("EFECTIVO");
    setRecibeCheque(false);
    setDepositaCheque(false);
    setEmiteCheque(false);
    setOpenEliminar(false);
  }

  const hasChanges = useMemo(() => {
    if (!caja) return false;
    return (
      entidadId !== (caja.entidadId ?? "") ||
      sucursalId !== (caja.sucursalId ?? "") ||
      titular.trim() !== caja.titular ||
      tipoCaja !== caja.tipoCaja ||
      tipoValor !== caja.tipoValor ||
      recibeCheque !== caja.recibeCheque ||
      depositaCheque !== caja.depositaCheque ||
      emiteCheque !== caja.emiteCheque
    );
  }, [caja, entidadId, sucursalId, titular, tipoCaja, tipoValor, recibeCheque, depositaCheque, emiteCheque]);

  const disabledSubmit = useMemo(
    () =>
      saving ||
      !caja ||
      titular.trim().length === 0 ||
      !hasChanges,
    [saving, caja, titular, hasChanges]
  );

  async function handleSubmit() {
    if (!caja || disabledSubmit) return;
    setSaving(true);
    try {
      const res = await editarCajaTesoreriaAction({
        id: caja.id,
        entidadId,
        titular,
        sucursalId: cajaTesoreriaUsaSucursal(tipoCaja) ? sucursalId : null,
        tipoCaja,
        tipoValor,
        monto: caja.monto,
        recibeCheque,
        depositaCheque,
        emiteCheque,
      });

      if (!res.ok) {
        toast.error(res.error ?? "No se pudo editar la caja.");
        return;
      }

      toast.success("Caja actualizada correctamente.");
      onOpenChange(false);
      onUpdated?.();
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <Dialog
        open={open}
        onOpenChange={(next) => {
          if (!saving) {
            if (!next) resetForm();
            onOpenChange(next);
          }
        }}
      >
        <AppModal
          title="EDITAR CAJA"
          size="md"
          className={MODAL_MAX_W_XL_CLASS}
          actions={
            <div className="flex w-full flex-wrap items-center justify-between gap-2">
              <Button
                type="button"
                variant="outline"
                className="border-destructive text-destructive hover:bg-destructive/10"
                disabled={saving || !caja}
                onClick={() => setOpenEliminar(true)}
              >
                Eliminar caja
              </Button>
              <div className="flex shrink-0 flex-wrap justify-end gap-2">
                <Button type="button" variant="outline" disabled={saving} onClick={() => onOpenChange(false)}>
                  Cancelar
                </Button>
                <Button type="button" disabled={disabledSubmit} onClick={handleSubmit}>
                  Guardar Cambios
                </Button>
              </div>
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
            encabezado={
              <p className="text-center text-sm font-semibold uppercase leading-snug text-foreground">
                {tituloCaja}
              </p>
            }
          />
        </AppModal>
      </Dialog>

      <EliminarCajaTesoreriaModal
        open={openEliminar}
        onOpenChange={setOpenEliminar}
        caja={caja}
        onDeleted={() => {
          setOpenEliminar(false);
          onOpenChange(false);
          resetForm();
          onUpdated?.();
        }}
      />
    </>
  );
}
