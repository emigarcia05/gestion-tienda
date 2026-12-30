"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import {
  crearTesoreriaTipoCajaAction,
  editarTesoreriaTipoCajaAction,
  eliminarTesoreriaTipoCajaAction,
  listarTesoreriaTipoCajaAction,
} from "@/actions/tesoreriaTipoCaja";
import AppModal from "@/components/shared/AppModal";
import GestionarListaBusquedaBar from "@/components/shared/GestionarListaBusquedaBar";
import GestionarListaFilaAcciones from "@/components/shared/GestionarListaFilaAcciones";
import InputNombreMayusculas from "@/components/shared/InputNombreMayusculas";
import ModalMicroLabel from "@/components/shared/ModalMicroLabel";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { TesoreriaTipoCajaItem } from "@/lib/cajasTesoreriaTipoCaja";
import { OPCIONES_TIPO_CAJA_TESORERIA_UI } from "@/lib/cajasTesoreriaTipos";
import { matchByMultiTerm } from "@/lib/busqueda";
import { useIgnorarCierrePadreGestionar } from "@/lib/hooks/useIgnorarCierrePadreGestionar";
import {
  GESTIONAR_LIST_ROW_CLASS,
  GESTIONAR_LIST_UL_CLASS,
  FLEX_COL_GAP_1_CLASS,
  FLEX_COL_GAP_3_CLASS,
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

export default function GestionarTesoreriaTipoCajaModal({
  open,
  onOpenChange,
  esEditor,
  onCatalogoChanged,
}: Props) {
  const [items, setItems] = useState<TesoreriaTipoCajaItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [busqueda, setBusqueda] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<TesoreriaTipoCajaItem | null>(null);
  const [formCodigo, setFormCodigo] = useState("");
  const [formNombre, setFormNombre] = useState("");
  const [pending, setPending] = useState(false);
  const [borrarTarget, setBorrarTarget] = useState<TesoreriaTipoCajaItem | null>(null);
  const [borrando, setBorrando] = useState(false);
  const { ignoreParentCloseRef, markNestedDialogClosing } = useIgnorarCierrePadreGestionar();

  const bloqueado = pending || borrando;
  const codigosUsados = useMemo(() => new Set(items.map((i) => i.codigo)), [items]);
  const codigosDisponibles = useMemo(
    () => OPCIONES_TIPO_CAJA_TESORERIA_UI.filter((o) => !codigosUsados.has(o.value)),
    [codigosUsados]
  );
  const puedeCrear = esEditor && codigosDisponibles.length > 0;

  const cargar = useCallback(async () => {
    setLoading(true);
    try {
      const res = await listarTesoreriaTipoCajaAction();
      if (!res.ok) {
        toast.error(res.error ?? "No se pudieron cargar los tipos de caja.");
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
    setBusqueda("");
    setFormOpen(false);
    setEditingItem(null);
    setFormCodigo("");
    setFormNombre("");
    setBorrarTarget(null);
    void cargar();
    // Solo al abrir: no resetear en refresh de props.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- open
  }, [open]);

  const listaFiltrada = useMemo(() => {
    const q = busqueda.trim();
    if (!q) return items;
    return items.filter((item) => matchByMultiTerm([item.nombre, item.codigo], q));
  }, [items, busqueda]);

  function resetForm() {
    setEditingItem(null);
    setFormCodigo("");
    setFormNombre("");
  }

  function abrirCrear() {
    if (!puedeCrear || pending) return;
    resetForm();
    setFormOpen(true);
  }

  function abrirEditar(item: TesoreriaTipoCajaItem) {
    if (!esEditor || pending) return;
    setEditingItem(item);
    setFormCodigo(item.codigo);
    setFormNombre(item.nombre);
    setFormOpen(true);
  }

  const formValido = editingItem
    ? formNombre.trim().length > 0
    : formCodigo.length > 0 && formNombre.trim().length > 0;

  async function handleGuardarForm() {
    if (!esEditor || !formValido || pending) return;
    setPending(true);
    try {
      if (editingItem) {
        const res = await editarTesoreriaTipoCajaAction({
          id: editingItem.id,
          nombre: formNombre,
        });
        if (!res.ok) {
          toast.error(res.error ?? "No se pudo guardar.");
          return;
        }
        toast.success("Tipo de caja actualizado.");
      } else {
        const res = await crearTesoreriaTipoCajaAction({
          codigo: formCodigo,
          nombre: formNombre,
        });
        if (!res.ok) {
          toast.error(res.error ?? "No se pudo crear el tipo de caja.");
          return;
        }
        toast.success("Tipo de caja creado.");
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
      const res = await eliminarTesoreriaTipoCajaAction({ id: borrarTarget.id });
      if (!res.ok) {
        toast.error(res.error ?? "No se pudo eliminar.");
        return;
      }
      toast.success("Tipo de caja eliminado.");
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
          title="GESTIONAR TIPO DE CAJA"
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
              placeholder="BUSCAR TIPO DE CAJA..."
              searchAriaLabel="Buscar tipo de caja"
              mostrarAgregar={esEditor}
              addAriaLabel="Agregar tipo de caja"
              addDisabled={bloqueado || !puedeCrear}
              onAgregar={abrirCrear}
            />

            <div className={MIN_H_12REM_CLASS}>
              {loading ? (
                <p className={TEXT_SM_MUTED_CLASS}>Cargando...</p>
              ) : items.length === 0 ? (
                <p className={TEXT_SM_MUTED_CLASS}>
                  No hay tipos de caja. Usá el botón + para agregar el primero.
                </p>
              ) : listaFiltrada.length === 0 ? (
                <p className={TEXT_SM_MUTED_CLASS}>
                  Ningún tipo de caja coincide con la búsqueda.
                </p>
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
          title={editingItem ? "EDITAR TIPO DE CAJA" : "NUEVO TIPO DE CAJA"}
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
          <div className={FLEX_COL_GAP_3_CLASS}>
            {editingItem ? (
              <p className={TEXT_SM_MUTED_CLASS}>Código: {editingItem.codigo}</p>
            ) : (
              <div className={FLEX_COL_GAP_1_CLASS}>
                <ModalMicroLabel>Código</ModalMicroLabel>
                <Select
                  value={formCodigo || undefined}
                  onValueChange={(value) => {
                    setFormCodigo(value);
                    const etiqueta = OPCIONES_TIPO_CAJA_TESORERIA_UI.find((o) => o.value === value)?.label;
                    if (etiqueta && formNombre.trim().length === 0) {
                      setFormNombre(etiqueta);
                    }
                  }}
                  disabled={pending}
                >
                  <SelectTrigger className="w-full" aria-label="Código">
                    <SelectValue placeholder="ELEGIR CÓDIGO" />
                  </SelectTrigger>
                  <SelectContent position="popper" side="bottom" align="start">
                    {codigosDisponibles.map((o) => (
                      <SelectItem key={o.value} value={o.value}>
                        {o.value}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
            <div className={FLEX_COL_GAP_1_CLASS}>
              <ModalMicroLabel>Nombre</ModalMicroLabel>
              <InputNombreMayusculas
                value={formNombre}
                onValueChange={setFormNombre}
                disabled={pending}
                autoFocus={Boolean(editingItem)}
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
          title="ELIMINAR TIPO DE CAJA"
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
            ¿Eliminar el tipo{" "}
            <span className={FONT_SEMIBOLD_FOREGROUND_CLASS}>{borrarTarget?.nombre}</span>
            {borrarTarget?.codigo ? ` (${borrarTarget.codigo})` : ""}? No se puede deshacer. Si hay
            cajas con ese tipo, la baja fallará.
          </p>
        </AppModal>
      </Dialog>
    </>
  );
}
