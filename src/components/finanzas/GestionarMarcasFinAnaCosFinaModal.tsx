"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Dialog } from "@/components/ui/dialog";
import AppModal from "@/components/shared/AppModal";
import GestionarListaBusquedaBar from "@/components/shared/GestionarListaBusquedaBar";
import GestionarListaFilaAcciones from "@/components/shared/GestionarListaFilaAcciones";
import InputNombreMayusculas from "@/components/shared/InputNombreMayusculas";
import ModalMicroLabel from "@/components/shared/ModalMicroLabel";
import ModalSiNoChoice from "@/components/shared/ModalSiNoChoice";
import { Button } from "@/components/ui/button";
import {
  crearFinAnaCosFinaTerminalMarcaAction,
  editarFinAnaCosFinaTerminalMarcaAction,
  eliminarFinAnaCosFinaTerminalMarcaAction,
  listarFinAnaCosFinaTerminalesMarcasAction,
} from "@/actions/finAnaCosFina";
import { matchByMultiTerm } from "@/lib/busqueda";
import type { FinAnaCosFinaTerminalMarcaItem } from "@/lib/finAnaCosFinaTerminalesMarcas";
import { useIgnorarCierrePadreGestionar } from "@/lib/hooks/useIgnorarCierrePadreGestionar";
import {
  GESTIONAR_LIST_ROW_CLASS,
  GESTIONAR_LIST_UL_CLASS,
  FLEX_COL_GAP_1_CLASS,
  FLEX_COL_GAP_4_CLASS,
  FONT_SEMIBOLD_FOREGROUND_CLASS,
  GESTIONAR_FILA_TEXTO_CLASS,
  MIN_H_12REM_CLASS,
  ML_2_TEXT_XS_FONT_SEMIBOLD_MUTED_CLASS,
  MODAL_FOOTER_ACTIONS_CLASS,
  TEXT_SM_MUTED_CLASS,
} from "@/lib/ui-classes";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  marcasIniciales: FinAnaCosFinaTerminalMarcaItem[];
  esEditor: boolean;
  onCatalogoChanged?: () => void;
}

export default function GestionarMarcasFinAnaCosFinaModal({
  open,
  onOpenChange,
  marcasIniciales,
  esEditor,
  onCatalogoChanged,
}: Props) {
  const [items, setItems] = useState<FinAnaCosFinaTerminalMarcaItem[]>(marcasIniciales);
  const [loading, setLoading] = useState(false);
  const [busqueda, setBusqueda] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<FinAnaCosFinaTerminalMarcaItem | null>(null);
  const [formNombre, setFormNombre] = useState("");
  const [formHabilitada, setFormHabilitada] = useState(true);
  const [pending, setPending] = useState(false);
  const [borrarTarget, setBorrarTarget] = useState<FinAnaCosFinaTerminalMarcaItem | null>(null);
  const [borrando, setBorrando] = useState(false);
  const { ignoreParentCloseRef, markNestedDialogClosing } = useIgnorarCierrePadreGestionar();

  const cargar = useCallback(async () => {
    setLoading(true);
    try {
      const res = await listarFinAnaCosFinaTerminalesMarcasAction();
      if (!res.ok) {
        toast.error(res.error ?? "No se pudieron cargar las entidades.");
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
    setItems(marcasIniciales);
    setBusqueda("");
    setFormOpen(false);
    setEditingItem(null);
    setFormNombre("");
    setFormHabilitada(true);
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
    setFormHabilitada(true);
  }

  function abrirCrear() {
    if (!esEditor || pending) return;
    resetForm();
    setFormOpen(true);
  }

  function abrirEditar(item: FinAnaCosFinaTerminalMarcaItem) {
    if (!esEditor || pending) return;
    setEditingItem(item);
    setFormNombre(item.nombre);
    setFormHabilitada(item.habilitada);
    setFormOpen(true);
  }

  const formValido = formNombre.trim().length > 0;

  async function handleGuardarForm() {
    if (!esEditor || !formValido || pending) return;
    setPending(true);
    try {
      if (editingItem) {
        const res = await editarFinAnaCosFinaTerminalMarcaAction({
          id: editingItem.id,
          nombre: formNombre,
          habilitada: formHabilitada,
        });
        if (!res.ok) {
          toast.error(res.error ?? "No se pudo guardar.");
          return;
        }
        toast.success("Entidad actualizada.");
      } else {
        const res = await crearFinAnaCosFinaTerminalMarcaAction({
          nombre: formNombre,
          habilitada: formHabilitada,
        });
        if (!res.ok) {
          toast.error(res.error ?? "No se pudo crear la entidad.");
          return;
        }
        toast.success("Entidad creada.");
      }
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
      const res = await eliminarFinAnaCosFinaTerminalMarcaAction({ id: borrarTarget.id });
      if (!res.ok) {
        toast.error(res.error ?? "No se pudo eliminar.");
        return;
      }
      toast.success("Entidad eliminada.");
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
            (pending || borrando || formOpen || Boolean(borrarTarget) || ignoreParentCloseRef.current)
          ) {
            return;
          }
          onOpenChange(next);
        }}
      >
        <AppModal
          title="GESTIONAR ENTIDADES"
          size="lg"
          scrollBody
          hideBodyScrollbars
          actions={
            <Button type="button" variant="outline" disabled={pending} onClick={() => onOpenChange(false)}>
              Cerrar
            </Button>
          }
        >
          <div className={FLEX_COL_GAP_4_CLASS}>
            <GestionarListaBusquedaBar
              value={busqueda}
              onValueChange={setBusqueda}
              placeholder="BUSCAR ENTIDAD..."
              searchAriaLabel="Buscar entidad"
              mostrarAgregar={esEditor}
              addAriaLabel="Agregar entidad"
              addDisabled={pending}
              onAgregar={abrirCrear}
            />

            <div className={MIN_H_12REM_CLASS}>
              {loading ? (
                <p className={TEXT_SM_MUTED_CLASS}>Cargando...</p>
              ) : items.length === 0 ? (
                <p className={TEXT_SM_MUTED_CLASS}>
                  No hay entidades. Usá el botón + para agregar la primera.
                </p>
              ) : listaFiltrada.length === 0 ? (
                <p className={TEXT_SM_MUTED_CLASS}>Ninguna entidad coincide con la búsqueda.</p>
              ) : (
                <ul className={GESTIONAR_LIST_UL_CLASS}>
                  {listaFiltrada.map((item) => (
                    <li
                      key={item.id}
                      className={GESTIONAR_LIST_ROW_CLASS}
                    >
                      <p className={GESTIONAR_FILA_TEXTO_CLASS}>
                        {item.nombre}
                        <span className={ML_2_TEXT_XS_FONT_SEMIBOLD_MUTED_CLASS}>
                          {item.habilitada ? "HABILITADA" : "DESHABILITADO"}
                        </span>
                      </p>
                      {esEditor ? (
                        <GestionarListaFilaAcciones
                          etiqueta={item.nombre}
                          disabled={pending}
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
          title={editingItem ? "EDITAR ENTIDAD" : "NUEVA ENTIDAD"}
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
              <Button
                type="button"
                disabled={pending || !formValido}
                onClick={() => void handleGuardarForm()}
              >
                Guardar
              </Button>
            </div>
          }
        >
          <div className={FLEX_COL_GAP_1_CLASS}>
            <ModalMicroLabel>Nombre</ModalMicroLabel>
            <InputNombreMayusculas
              value={formNombre}
              onValueChange={setFormNombre}
              disabled={pending}
              autoFocus
            />
            <ModalSiNoChoice
              label="HABILITADA"
              value={formHabilitada}
              onChange={setFormHabilitada}
              disabled={pending}
              className="mt-3"
            />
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
          title="ELIMINAR ENTIDAD"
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
              <Button
                type="button"
                variant="destructive"
                disabled={borrando}
                onClick={() => void confirmarBorrar()}
              >
                Eliminar
              </Button>
            </div>
          }
        >
          <p className={TEXT_SM_MUTED_CLASS}>
            ¿Eliminar la entidad{" "}
            <span className={FONT_SEMIBOLD_FOREGROUND_CLASS}>{borrarTarget?.nombre}</span>? Se borrarán también
            sus filas de costos financieros.
          </p>
        </AppModal>
      </Dialog>
    </>
  );
}
