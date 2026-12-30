"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Dialog } from "@/components/ui/dialog";
import AppModal from "@/components/shared/AppModal";
import GestionarListaBusquedaBar from "@/components/shared/GestionarListaBusquedaBar";
import GestionarListaFilaAcciones from "@/components/shared/GestionarListaFilaAcciones";
import InputNombreMayusculas from "@/components/shared/InputNombreMayusculas";
import ModalMicroLabel from "@/components/shared/ModalMicroLabel";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  crearCobrosCuotaAction,
  editarCobrosCuotaAction,
  eliminarCobrosCuotaAction,
  listarCobrosCuotasAction,
} from "@/actions/finAnaCosFina";
import { matchByMultiTerm } from "@/lib/busqueda";
import type { CobrosCuotaItem } from "@/lib/cobrosCuotas";
import { useIgnorarCierrePadreGestionar } from "@/lib/hooks/useIgnorarCierrePadreGestionar";
import {
  GESTIONAR_LIST_ROW_CLASS,
  GESTIONAR_LIST_UL_CLASS,
  FLEX_COL_GAP_1_CLASS,
  FLEX_COL_GAP_4_CLASS,
  FONT_SEMIBOLD_FOREGROUND_CLASS,
  MIN_H_12REM_CLASS,
  MIN_W_0_FLEX_1_CLASS,
  MODAL_FOOTER_ACTIONS_CLASS,
  TEXT_SM_MUTED_CLASS,
  TRUNCATE_TEXT_LEFT_FONT_MEDIUM_FOREGROUND_CLASS,
  TRUNCATE_TEXT_XS_MUTED_CLASS,
} from "@/lib/ui-classes";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  cuotasIniciales: CobrosCuotaItem[];
  esEditor: boolean;
  onCatalogoChanged?: () => void;
}

function cantCuotasValida(texto: string): number | null {
  if (!/^\d+$/.test(texto)) return null;
  const cant = Number.parseInt(texto, 10);
  return Number.isFinite(cant) && cant >= 0 ? cant : null;
}

export default function GestionarCuotasFinAnaCosFinaModal({
  open,
  onOpenChange,
  cuotasIniciales,
  esEditor,
  onCatalogoChanged,
}: Props) {
  const [items, setItems] = useState<CobrosCuotaItem[]>(cuotasIniciales);
  const [loading, setLoading] = useState(false);
  const [busqueda, setBusqueda] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<CobrosCuotaItem | null>(null);
  const [formNombre, setFormNombre] = useState("");
  const [formCant, setFormCant] = useState("");
  const [pending, setPending] = useState(false);
  const [borrarTarget, setBorrarTarget] = useState<CobrosCuotaItem | null>(null);
  const [borrando, setBorrando] = useState(false);
  const { ignoreParentCloseRef, markNestedDialogClosing } = useIgnorarCierrePadreGestionar();

  const bloqueado = pending || borrando;

  const cargar = useCallback(async () => {
    setLoading(true);
    try {
      const res = await listarCobrosCuotasAction();
      if (!res.ok) {
        toast.error(res.error ?? "No se pudieron cargar las cuotas.");
        setItems([]);
        return;
      }
      setItems(res.data);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    setItems(cuotasIniciales);
    setBusqueda("");
    setFormOpen(false);
    setEditingItem(null);
    setFormNombre("");
    setFormCant("");
    setBorrarTarget(null);
    void cargar();
    // Solo al abrir: no resetear en refresh de props.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- open
  }, [open]);

  const listaFiltrada = useMemo(() => {
    const q = busqueda.trim();
    if (!q) return items;
    return items.filter((item) =>
      matchByMultiTerm([item.cuotas, item.numero == null ? "" : String(item.numero)], q)
    );
  }, [items, busqueda]);

  function resetForm() {
    setEditingItem(null);
    setFormNombre("");
    setFormCant("");
  }

  function abrirCrear() {
    if (!esEditor || pending) return;
    resetForm();
    setFormOpen(true);
  }

  function abrirEditar(item: CobrosCuotaItem) {
    if (!esEditor || pending) return;
    setEditingItem(item);
    setFormNombre(item.cuotas);
    setFormCant(item.numero != null && item.numero >= 0 ? String(item.numero) : "");
    setFormOpen(true);
  }

  const cant = cantCuotasValida(formCant);
  const formValido = formNombre.trim().length > 0 && cant != null;

  async function handleGuardarForm() {
    if (!esEditor || !formValido || cant == null || pending) return;
    setPending(true);
    const payload = { nombre: formNombre, cantCuotas: cant };
    try {
      const res = editingItem
        ? await editarCobrosCuotaAction({ id: editingItem.id, ...payload })
        : await crearCobrosCuotaAction(payload);
      if (!res.ok) {
        toast.error(res.error ?? "No se pudo guardar la cuota.");
        return;
      }
      toast.success(editingItem ? "Cuota actualizada." : "Cuota creada.");
      markNestedDialogClosing();
      setFormOpen(false);
      resetForm();
      await cargar();
      onCatalogoChanged?.();
    } finally {
      setPending(false);
    }
  }

  async function confirmarBorrar() {
    if (!borrarTarget || borrando) return;
    setBorrando(true);
    try {
      const res = await eliminarCobrosCuotaAction({ id: borrarTarget.id });
      if (!res.ok) {
        toast.error(res.error ?? "No se pudo eliminar.");
        return;
      }
      toast.success("Cuota eliminada.");
      markNestedDialogClosing();
      setBorrarTarget(null);
      await cargar();
      onCatalogoChanged?.();
    } finally {
      setBorrando(false);
    }
  }

  return (
    <>
      <Dialog
        open={open}
        onOpenChange={(next) => {
          if (
            !next &&
            (bloqueado || formOpen || Boolean(borrarTarget) || ignoreParentCloseRef.current)
          ) {
            return;
          }
          onOpenChange(next);
        }}
      >
        <AppModal
          title="GESTIONAR CUOTAS"
          size="lg"
          scrollBody
          hideBodyScrollbars
          actions={
            <Button type="button" variant="outline" disabled={bloqueado} onClick={() => onOpenChange(false)}>
              Cerrar
            </Button>
          }
        >
          <div className={FLEX_COL_GAP_4_CLASS}>
            <GestionarListaBusquedaBar
              value={busqueda}
              onValueChange={setBusqueda}
              placeholder="BUSCAR CUOTA..."
              searchAriaLabel="Buscar cuota"
              mostrarAgregar={esEditor}
              addAriaLabel="Agregar cuota"
              addDisabled={bloqueado}
              onAgregar={abrirCrear}
            />
            <div className={MIN_H_12REM_CLASS}>
              {loading ? (
                <p className={TEXT_SM_MUTED_CLASS}>Cargando...</p>
              ) : items.length === 0 ? (
                <p className={TEXT_SM_MUTED_CLASS}>
                  No hay cuotas. Usá el botón + para agregar la primera.
                </p>
              ) : listaFiltrada.length === 0 ? (
                <p className={TEXT_SM_MUTED_CLASS}>Ninguna cuota coincide con la búsqueda.</p>
              ) : (
                <ul className={GESTIONAR_LIST_UL_CLASS}>
                  {listaFiltrada.map((item) => (
                    <li
                      key={item.id}
                      className={GESTIONAR_LIST_ROW_CLASS}
                    >
                      <div className={MIN_W_0_FLEX_1_CLASS}>
                        <p className={TRUNCATE_TEXT_LEFT_FONT_MEDIUM_FOREGROUND_CLASS}>{item.cuotas}</p>
                        <p className={TRUNCATE_TEXT_XS_MUTED_CLASS}>
                          {item.numero == null ? "" : `${item.numero} CUOTAS`}
                        </p>
                      </div>
                      {esEditor ? (
                        <GestionarListaFilaAcciones
                          etiqueta={item.cuotas}
                          disabled={bloqueado}
                          onEditar={() => abrirEditar(item)}
                          onEliminar={() => setBorrarTarget(item)}
                        />
                      ) : null}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </AppModal>
      </Dialog>

      <Dialog
        open={formOpen}
        onOpenChange={(next) => {
          if (pending) return;
          if (!next) markNestedDialogClosing();
          setFormOpen(next);
          if (!next) resetForm();
        }}
      >
        <AppModal
          title={editingItem ? "EDITAR CUOTA" : "NUEVA CUOTA"}
          size="sm"
          actions={
            <div className={MODAL_FOOTER_ACTIONS_CLASS}>
              <Button
                type="button"
                variant="outline"
                disabled={pending}
                onClick={() => {
                  markNestedDialogClosing();
                  setFormOpen(false);
                  resetForm();
                }}
              >
                Cancelar
              </Button>
              <Button type="button" disabled={pending || !formValido} onClick={() => void handleGuardarForm()}>
                Guardar
              </Button>
            </div>
          }
        >
          <div className={FLEX_COL_GAP_4_CLASS}>
            <div className={FLEX_COL_GAP_1_CLASS}>
              <ModalMicroLabel>Nombre</ModalMicroLabel>
              <InputNombreMayusculas
                value={formNombre}
                onValueChange={setFormNombre}
                disabled={pending}
                autoFocus
              />
            </div>
            <div className={FLEX_COL_GAP_1_CLASS}>
              <ModalMicroLabel>Cant. cuotas</ModalMicroLabel>
              <Input
                value={formCant}
                onChange={(e) => setFormCant(e.target.value.replace(/\D/g, "").slice(0, 4))}
                inputMode="numeric"
                placeholder="0"
                disabled={pending}
                aria-label="Cantidad de cuotas"
              />
            </div>
          </div>
        </AppModal>
      </Dialog>

      <Dialog
        open={Boolean(borrarTarget)}
        onOpenChange={(o) => {
          if (!o && !borrando) {
            markNestedDialogClosing();
            setBorrarTarget(null);
          }
        }}
      >
        <AppModal
          title="ELIMINAR CUOTA"
          size="sm"
          actions={
            <div className={MODAL_FOOTER_ACTIONS_CLASS}>
              <Button
                type="button"
                variant="outline"
                disabled={borrando}
                onClick={() => {
                  markNestedDialogClosing();
                  setBorrarTarget(null);
                }}
              >
                Cancelar
              </Button>
              <Button type="button" variant="destructive" disabled={borrando} onClick={() => void confirmarBorrar()}>
                Eliminar
              </Button>
            </div>
          }
        >
          <p className={TEXT_SM_MUTED_CLASS}>
            ¿Eliminar <span className={FONT_SEMIBOLD_FOREGROUND_CLASS}>{borrarTarget?.cuotas}</span>?
          </p>
        </AppModal>
      </Dialog>
    </>
  );
}
