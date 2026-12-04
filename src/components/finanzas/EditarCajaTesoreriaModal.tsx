"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Dialog } from "@/components/ui/dialog";
import AppModal from "@/components/shared/AppModal";
import { Button } from "@/components/ui/button";
import { SELECT_TRIGGER_FILTER_CLASS } from "@/components/FilterBar";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { editarCajaTesoreriaAction, listarEntidadesFinTesoreriaAction, listarSucursalesTesoreriaAction } from "@/actions/cajasTesoreria";
import { cn } from "@/lib/utils";
import ModalMicroLabel from "@/components/shared/ModalMicroLabel";
import ModalSiNoChoice from "@/components/shared/ModalSiNoChoice";
import type { TesoreriaCajaFila } from "@/components/finanzas/TablaTesoreriaCajas";
import {
  OPCIONES_TIPO_CAJA_TESORERIA_UI,
  OPCIONES_TIPO_VALOR_CAJA_MODAL_UI,
  cajaTesoreriaUsaSucursal,
  etiquetaCajaTesoreria,
  siguienteTipoValorAlCambiarTipoCaja,
} from "@/lib/cajasTesoreriaTipos";
import type { FinTesoreriaEntidadItem } from "@/lib/cajasTesoreriaEntidades";
import type { SucursalTesoreriaOption } from "@/services/cajasTesoreria.service";
import { useTitularesFinancierosTesoreria } from "@/lib/hooks/useTitularesFinancierosTesoreria";
import type {
  TipoCajaTesoreria,
  TipoValorTesoreria,
} from "@prisma/client";
import EliminarCajaTesoreriaModal from "@/components/finanzas/EliminarCajaTesoreriaModal";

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
  const [entidades, setEntidades] = useState<FinTesoreriaEntidadItem[]>([]);
  const [sucursales, setSucursales] = useState<SucursalTesoreriaOption[]>([]);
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
  const muestraTipoValor = cajaTesoreriaUsaSucursal(tipoCaja);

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

  const cargarCatalogos = useCallback(async () => {
    const [resEntidades, resSucursales] = await Promise.all([
      listarEntidadesFinTesoreriaAction(),
      listarSucursalesTesoreriaAction(),
    ]);
    if (!resEntidades.ok) {
      toast.error(resEntidades.error ?? "No se pudieron cargar las entidades.");
      setEntidades([]);
    } else {
      setEntidades(resEntidades.data);
    }
    if (!resSucursales.ok) {
      toast.error(resSucursales.error ?? "No se pudieron cargar las sucursales.");
      setSucursales([]);
    } else {
      setSucursales(resSucursales.data);
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    void cargarCatalogos();
  }, [open, cargarCatalogos]);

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
          className="max-w-xl"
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
          <div className="grid min-h-0 grid-cols-1 gap-3">
            <p className="text-center text-sm font-semibold uppercase leading-snug text-foreground">
              {tituloCaja}
            </p>
            <label className="flex flex-col gap-1">
              <ModalMicroLabel>TIPO DE CAJA</ModalMicroLabel>
              <Select
                value={tipoCaja}
                onValueChange={(value) => {
                  const next = value as TipoCajaTesoreria;
                  setTipoCaja(next);
                  if (!cajaTesoreriaUsaSucursal(next)) setSucursalId("");
                  setTipoValor((actual) => siguienteTipoValorAlCambiarTipoCaja(next, actual));
                }}
                disabled={saving}
              >
                <SelectTrigger className={cn(SELECT_TRIGGER_FILTER_CLASS, "w-full")}>
                  <SelectValue placeholder="SELECCIONAR TIPO DE CAJA" />
                </SelectTrigger>
                <SelectContent position="popper" side="bottom" align="start" className="select-content-filtro">
                  {OPCIONES_TIPO_CAJA_TESORERIA_UI.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </label>

            <label className="flex flex-col gap-1">
              <ModalMicroLabel>ENTIDAD</ModalMicroLabel>
              <Select
                value={entidadId || "none"}
                onValueChange={(value) => setEntidadId(value === "none" ? "" : value)}
                disabled={saving}
              >
                <SelectTrigger className={cn(SELECT_TRIGGER_FILTER_CLASS, "w-full")}>
                  <SelectValue placeholder="SELECCIONAR ENTIDAD" />
                </SelectTrigger>
                <SelectContent position="popper" side="bottom" align="start" className="select-content-filtro">
                  <SelectItem value="none">SELECCIONAR ENTIDAD</SelectItem>
                  {entidades.map((e) => (
                    <SelectItem key={e.id} value={e.id}>
                      {e.nombre}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </label>

            {cajaTesoreriaUsaSucursal(tipoCaja) ? (
            <label className="flex flex-col gap-1">
              <ModalMicroLabel>SUCURSAL</ModalMicroLabel>
              <Select
                value={sucursalId || "none"}
                onValueChange={(value) => setSucursalId(value === "none" ? "" : value)}
                disabled={saving}
              >
                <SelectTrigger className={cn(SELECT_TRIGGER_FILTER_CLASS, "w-full")}>
                  <SelectValue placeholder="SELECCIONAR SUCURSAL" />
                </SelectTrigger>
                <SelectContent position="popper" side="bottom" align="start" className="select-content-filtro">
                  <SelectItem value="none">SELECCIONAR SUCURSAL</SelectItem>
                  {sucursales.map((s) => (
                    <SelectItem key={s.id} value={s.id}>
                      {s.nombre}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </label>
            ) : null}

            <label className="flex flex-col gap-1">
              <ModalMicroLabel>TITULAR</ModalMicroLabel>
              <Select
                value={titular || "none"}
                onValueChange={(value) => setTitular(value === "none" ? "" : value)}
                disabled={saving}
              >
                <SelectTrigger className={cn(SELECT_TRIGGER_FILTER_CLASS, "w-full")}>
                  <SelectValue placeholder="SELECCIONAR TITULAR" />
                </SelectTrigger>
                <SelectContent position="popper" side="bottom" align="start" className="select-content-filtro">
                  <SelectItem value="none">SELECCIONAR TITULAR</SelectItem>
                  {titulares.map((titularOption) => (
                    <SelectItem key={titularOption} value={titularOption}>
                      {titularOption}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </label>

            {muestraTipoValor ? (
            <label className="flex flex-col gap-1">
              <ModalMicroLabel>TIPO DE VALOR</ModalMicroLabel>
              <Select
                value={tipoValor}
                onValueChange={(value) => setTipoValor(value as TipoValorTesoreria)}
                disabled={saving}
              >
                <SelectTrigger className={cn(SELECT_TRIGGER_FILTER_CLASS, "w-full")}>
                  <SelectValue placeholder="SELECCIONAR TIPO DE VALOR" />
                </SelectTrigger>
                <SelectContent position="popper" side="bottom" align="start" className="select-content-filtro">
                  {OPCIONES_TIPO_VALOR_CAJA_MODAL_UI.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </label>
            ) : null}

            <section className="modal-seccion-formulario">
              <p className="text-center text-sm font-semibold uppercase tracking-wide text-foreground">
                CHEQUES
              </p>
              <ModalSiNoChoice
                label="RECIBE CHEQUE"
                value={recibeCheque}
                onChange={setRecibeCheque}
                disabled={saving}
              />
              <ModalSiNoChoice
                label="DEPOSITA CHEQUE"
                value={depositaCheque}
                onChange={setDepositaCheque}
                disabled={saving}
              />
              <ModalSiNoChoice
                label="EMITE CHEQUE"
                value={emiteCheque}
                onChange={setEmiteCheque}
                disabled={saving}
              />
            </section>
          </div>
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
