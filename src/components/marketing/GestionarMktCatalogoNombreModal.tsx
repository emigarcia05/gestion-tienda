"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Dialog } from "@/components/ui/dialog";
import AppModal from "@/components/shared/AppModal";
import GestionarListaBusquedaBar from "@/components/shared/GestionarListaBusquedaBar";
import GestionarListaFilaAcciones from "@/components/shared/GestionarListaFilaAcciones";
import ModalMicroLabel from "@/components/shared/ModalMicroLabel";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { matchByMultiTerm } from "@/lib/busqueda";
import type { ActionResult } from "@/lib/types";
import type {
  MktCatalogoNombreItem,
  MktCatalogoNombreKind,
} from "@/lib/mktPublicacionesCatalogo";
import {
  GESTIONAR_LIST_ROW_CLASS,
  GESTIONAR_LIST_UL_CLASS,
  FLEX_COL_GAP_1_CLASS,
  FLEX_COL_GAP_4_CLASS,
  FONT_SEMIBOLD_FOREGROUND_CLASS,
  GESTIONAR_FILA_TEXTO_CLASS,
  MIN_H_12REM_CLASS,
  MODAL_FOOTER_ACTIONS_CLASS,
  MODAL_MAX_W_XL_CLASS,
  TEXT_SM_MUTED_CLASS,
} from "@/lib/ui-classes";

import {
  crearMktPublicacionContenidoAction,
  crearMktPublicacionRedAction,
  editarMktPublicacionContenidoAction,
  editarMktPublicacionRedAction,
  eliminarMktPublicacionContenidoAction,
  eliminarMktPublicacionRedAction,
  listarMktPublicacionContenidosAction,
  listarMktPublicacionRedesAction,
} from "@/actions/mktPublicacionesCatalogo";

type CatalogoCopy = {
  title: string;
  searchPlaceholder: string;
  searchAria: string;
  addAria: string;
  emptyMessage: string;
  emptyFilterMessage: string;
  formCreateTitle: string;
  formEditTitle: string;
  formLabel: string;
  deleteTitle: string;
  deleteNoun: string;
  toastCreado: string;
  toastActualizado: string;
  toastEliminado: string;
};

const COPY_BY_KIND: Record<MktCatalogoNombreKind, CatalogoCopy> = {
  red: {
    title: "Gestionar Redes",
    searchPlaceholder: "Buscar red por nombre...",
    searchAria: "Buscar red por nombre",
    addAria: "Agregar red",
    emptyMessage: "No hay redes. Usá el botón + para agregar la primera.",
    emptyFilterMessage: "Ninguna red coincide con la búsqueda.",
    formCreateTitle: "Nueva Red",
    formEditTitle: "Editar Red",
    formLabel: "Nombre",
    deleteTitle: "Eliminar Red",
    deleteNoun: "la red",
    toastCreado: "Red creada.",
    toastActualizado: "Red actualizada.",
    toastEliminado: "Red eliminada.",
  },
  contenido: {
    title: "Gestionar Tipo Contenido",
    searchPlaceholder: "Buscar tipo de contenido por nombre...",
    searchAria: "Buscar tipo de contenido por nombre",
    addAria: "Agregar tipo de contenido",
    emptyMessage: "No hay tipos de contenido. Usá el botón + para agregar el primero.",
    emptyFilterMessage: "Ningún tipo de contenido coincide con la búsqueda.",
    formCreateTitle: "Nuevo Tipo De Contenido",
    formEditTitle: "Editar Tipo De Contenido",
    formLabel: "Nombre",
    deleteTitle: "Eliminar Tipo De Contenido",
    deleteNoun: "el tipo de contenido",
    toastCreado: "Tipo de contenido creado.",
    toastActualizado: "Tipo de contenido actualizado.",
    toastEliminado: "Tipo de contenido eliminado.",
  },
};

function actionsForKind(kind: MktCatalogoNombreKind) {
  if (kind === "red") {
    return {
      listar: listarMktPublicacionRedesAction,
      crear: crearMktPublicacionRedAction,
      editar: editarMktPublicacionRedAction,
      eliminar: eliminarMktPublicacionRedAction,
    };
  }
  return {
    listar: listarMktPublicacionContenidosAction,
    crear: crearMktPublicacionContenidoAction,
    editar: editarMktPublicacionContenidoAction,
    eliminar: eliminarMktPublicacionContenidoAction,
  };
}

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  kind: MktCatalogoNombreKind;
  itemsIniciales: MktCatalogoNombreItem[];
  esEditor: boolean;
  onCatalogoChanged?: () => void;
}

export default function GestionarMktCatalogoNombreModal({
  open,
  onOpenChange,
  kind,
  itemsIniciales,
  esEditor,
  onCatalogoChanged,
}: Props) {
  const copy = COPY_BY_KIND[kind];

  const [items, setItems] = useState<MktCatalogoNombreItem[]>(itemsIniciales);
  const [loading, setLoading] = useState(false);
  const [busqueda, setBusqueda] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<MktCatalogoNombreItem | null>(null);
  const [formNombre, setFormNombre] = useState("");
  const [pending, setPending] = useState(false);
  const [borrarTarget, setBorrarTarget] = useState<MktCatalogoNombreItem | null>(null);
  const [borrando, setBorrando] = useState(false);

  const cargar = useCallback(async () => {
    const api = actionsForKind(kind);
    setLoading(true);
    try {
      const res: ActionResult<MktCatalogoNombreItem[]> = await api.listar();
      if (!res.ok) {
        toast.error(res.error ?? "No se pudieron cargar los datos.");
        setItems([]);
        return;
      }
      setItems(res.data);
    } finally {
      setLoading(false);
    }
  }, [kind]);

  useEffect(() => {
    if (!open) return;
    setItems(itemsIniciales);
    setBusqueda("");
    setFormOpen(false);
    setEditingItem(null);
    setFormNombre("");
    setBorrarTarget(null);
    void cargar();
  }, [open, cargar, itemsIniciales]);

  const listaFiltrada = useMemo(() => {
    const q = busqueda.trim();
    if (!q) return items;
    return items.filter((item) => matchByMultiTerm([item.nombre], q));
  }, [items, busqueda]);

  function abrirCrear() {
    if (!esEditor || pending) return;
    setEditingItem(null);
    setFormNombre("");
    setFormOpen(true);
  }

  function abrirEditar(item: MktCatalogoNombreItem) {
    if (!esEditor || pending) return;
    setEditingItem(item);
    setFormNombre(item.nombre);
    setFormOpen(true);
  }

  async function handleGuardarForm() {
    if (!esEditor || !formNombre.trim() || pending) return;
    const api = actionsForKind(kind);
    setPending(true);
    try {
      if (editingItem) {
        const res = await api.editar({ id: editingItem.id, nombre: formNombre });
        if (!res.ok) {
          toast.error(res.error ?? "No se pudo guardar.");
          return;
        }
        toast.success(copy.toastActualizado);
      } else {
        const res = await api.crear({ nombre: formNombre });
        if (!res.ok) {
          toast.error(res.error ?? "No se pudo crear.");
          return;
        }
        toast.success(copy.toastCreado);
      }
      setFormOpen(false);
      setEditingItem(null);
      setFormNombre("");
      await cargar();
      onCatalogoChanged?.();
    } finally {
      setPending(false);
    }
  }

  async function confirmarBorrar() {
    if (!borrarTarget || borrando) return;
    const api = actionsForKind(kind);
    setBorrando(true);
    try {
      const res = await api.eliminar({ id: borrarTarget.id });
      if (!res.ok) {
        toast.error(res.error ?? "No se pudo eliminar.");
        return;
      }
      toast.success(copy.toastEliminado);
      setBorrarTarget(null);
      await cargar();
      onCatalogoChanged?.();
    } finally {
      setBorrando(false);
    }
  }

  return (
    <>
      <Dialog open={open} onOpenChange={(next) => !pending && !borrando && onOpenChange(next)}>
        <AppModal
          title={copy.title}
          size="lg"
          className={MODAL_MAX_W_XL_CLASS}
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
              placeholder={copy.searchPlaceholder}
              searchAriaLabel={copy.searchAria}
              mostrarAgregar={esEditor}
              addAriaLabel={copy.addAria}
              addDisabled={pending}
              onAgregar={abrirCrear}
            />

            <div className={MIN_H_12REM_CLASS}>
              {loading ? (
                <p className={TEXT_SM_MUTED_CLASS}>Cargando...</p>
              ) : items.length === 0 ? (
                <p className={TEXT_SM_MUTED_CLASS}>{copy.emptyMessage}</p>
              ) : listaFiltrada.length === 0 ? (
                <p className={TEXT_SM_MUTED_CLASS}>{copy.emptyFilterMessage}</p>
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
          setFormOpen(next);
          if (!next) {
            setEditingItem(null);
            setFormNombre("");
          }
        }}
      >
        <AppModal
          title={editingItem ? copy.formEditTitle : copy.formCreateTitle}
          size="sm"
          actions={
            <div className={MODAL_FOOTER_ACTIONS_CLASS}>
              <Button
                type="button"
                variant="outline"
                disabled={pending}
                onClick={() => {
                  setFormOpen(false);
                  setEditingItem(null);
                  setFormNombre("");
                }}
              >
                Cancelar
              </Button>
              <Button
                type="button"
                disabled={pending || !formNombre.trim()}
                onClick={() => void handleGuardarForm()}
              >
                Guardar
              </Button>
            </div>
          }
        >
          <div className={FLEX_COL_GAP_1_CLASS}>
            <ModalMicroLabel>{copy.formLabel}</ModalMicroLabel>
            <Input
              value={formNombre}
              onChange={(e) => setFormNombre(e.target.value)}
              placeholder="Nombre (se guardará en mayúsculas)"
              disabled={pending}
              autoFocus
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  void handleGuardarForm();
                }
              }}
            />
          </div>
        </AppModal>
      </Dialog>

      <Dialog open={Boolean(borrarTarget)} onOpenChange={(o) => !o && !borrando && setBorrarTarget(null)}>
        <AppModal
          title={copy.deleteTitle}
          size="sm"
          actions={
            <div className={MODAL_FOOTER_ACTIONS_CLASS}>
              <Button type="button" variant="outline" disabled={borrando} onClick={() => setBorrarTarget(null)}>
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
            ¿Eliminar {copy.deleteNoun}{" "}
            <span className={FONT_SEMIBOLD_FOREGROUND_CLASS}>{borrarTarget?.nombre}</span>? Esta acción no se
            puede deshacer.
          </p>
        </AppModal>
      </Dialog>
    </>
  );
}
