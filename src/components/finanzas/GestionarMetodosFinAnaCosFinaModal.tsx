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
import {
  crearCobrosMetodoAction,
  editarCobrosMetodoAction,
  eliminarCobrosMetodoAction,
  listarCobrosMetodosAction,
} from "@/actions/finAnaCosFina";
import { matchByMultiTerm } from "@/lib/busqueda";
import type { CobrosMetodoItem } from "@/lib/finAnaCosFinaPagos";
import { useIgnorarCierrePadreGestionar } from "@/lib/hooks/useIgnorarCierrePadreGestionar";
import {
  GESTIONAR_LIST_ROW_CLASS,
  GESTIONAR_LIST_UL_CLASS,
  FLEX_COL_GAP_1_CLASS,
  FLEX_COL_GAP_4_CLASS,
  FONT_SEMIBOLD_FOREGROUND_CLASS,
  GESTIONAR_FILA_TEXTO_CLASS,
  MIN_H_12REM_CLASS,
  MODAL_FOOTER_ACTIONS_CLASS,
  TEXT_SM_MUTED_CLASS,
} from "@/lib/ui-classes";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  esEditor: boolean;
  onCatalogoChanged?: () => void;
}

export default function GestionarMetodosFinAnaCosFinaModal({
  open,
  onOpenChange,
  esEditor,
  onCatalogoChanged,
}: Props) {
  const [items, setItems] = useState<CobrosMetodoItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [busqueda, setBusqueda] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<CobrosMetodoItem | null>(null);
  const [formNombre, setFormNombre] = useState("");
  const [pending, setPending] = useState(false);
  const [borrarTarget, setBorrarTarget] = useState<CobrosMetodoItem | null>(null);
  const [borrando, setBorrando] = useState(false);
  const { ignoreParentCloseRef, markNestedDialogClosing } = useIgnorarCierrePadreGestionar();

  const bloqueado = pending || borrando;

  const cargar = useCallback(async () => {
    setLoading(true);
    try {
      const resMetodos = await listarCobrosMetodosAction();
      if (!resMetodos.ok) {
        toast.error(resMetodos.error ?? "No se pudieron cargar los métodos.");
        setItems([]);
      } else {
        setItems(resMetodos.data);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    setBusqueda("");
    setFormOpen(false);
    setEditingItem(null);
    setFormNombre("");
    setBorrarTarget(null);
    void cargar();
    // Solo al abrir: no resetear en refresh de props.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- open
  }, [open]);

  const listaFiltrada = useMemo(() => {
    const q = busqueda.trim();
    if (!q) return items;
    return items.filter((item) => matchByMultiTerm([item.nombre], q));
  }, [items, busqueda]);

  function resetForm() {
    setEditingItem(null);
    setFormNombre("");
  }

  function abrirCrear() {
    if (!esEditor || pending) return;
    resetForm();
    setFormOpen(true);
  }

  function abrirEditar(item: CobrosMetodoItem) {
    if (!esEditor || pending) return;
    setEditingItem(item);
    setFormNombre(item.nombre);
    setFormOpen(true);
  }

  const formValido = formNombre.trim().length > 0;

  async function handleGuardarForm() {
    if (!esEditor || !formValido || pending) return;
    setPending(true);
    try {
      const payload = { nombre: formNombre };
      const res = editingItem
        ? await editarCobrosMetodoAction({ id: editingItem.id, ...payload })
        : await crearCobrosMetodoAction(payload);
      if (!res.ok) {
        toast.error(res.error ?? "No se pudo guardar el método.");
        return;
      }
      toast.success(editingItem ? "Método actualizado." : "Método creado.");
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
      const res = await eliminarCobrosMetodoAction({ id: borrarTarget.id });
      if (!res.ok) {
        toast.error(res.error ?? "No se pudo eliminar el método.");
        return;
      }
      toast.success("Método eliminado.");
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
          title="GESTIONAR MÉTODOS"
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
              placeholder="BUSCAR MÉTODO..."
              searchAriaLabel="Buscar método"
              mostrarAgregar={esEditor}
              addAriaLabel="Agregar método"
              addDisabled={bloqueado}
              onAgregar={abrirCrear}
            />
            <div className={MIN_H_12REM_CLASS}>
              {loading ? (
                <p className={TEXT_SM_MUTED_CLASS}>Cargando...</p>
              ) : items.length === 0 ? (
                <p className={TEXT_SM_MUTED_CLASS}>
                  No hay métodos. Usá el botón + para agregar el primero.
                </p>
              ) : listaFiltrada.length === 0 ? (
                <p className={TEXT_SM_MUTED_CLASS}>Ningún método coincide con la búsqueda.</p>
              ) : (
                <ul className={GESTIONAR_LIST_UL_CLASS}>
                  {listaFiltrada.map((item) => (
                    <li
                      key={item.id}
                      className={GESTIONAR_LIST_ROW_CLASS}
                    >
                      <p className={GESTIONAR_FILA_TEXTO_CLASS}>
                        {item.nombre}
                      </p>
                      {esEditor ? (
                        <GestionarListaFilaAcciones
                          etiqueta={item.nombre}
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
          title={editingItem ? "EDITAR MÉTODO" : "NUEVO MÉTODO"}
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
          title="ELIMINAR MÉTODO"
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
            ¿Eliminar el método{" "}
            <span className={FONT_SEMIBOLD_FOREGROUND_CLASS}>{borrarTarget?.nombre}</span>?
          </p>
        </AppModal>
      </Dialog>
    </>
  );
}
