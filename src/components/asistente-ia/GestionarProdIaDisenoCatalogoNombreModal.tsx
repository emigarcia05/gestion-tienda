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
import {
  crearProdIaDisenoCatalogoNombreAction,
  editarProdIaDisenoCatalogoNombreAction,
  eliminarProdIaDisenoCatalogoNombreAction,
  listarProdIaDisenoCatalogoNombreAction,
} from "@/actions/prodIaDisenoCatalogos";
import { matchByMultiTerm } from "@/lib/busqueda";
import type {
  ProdIaDisenoCatalogoKind,
  ProdIaDisenoCatalogoNombreItem,
} from "@/lib/prodIaDisenoCatalogos";
import type { ActionResult } from "@/lib/types";
import {
  GESTIONAR_LIST_ROW_CLASS,
  GESTIONAR_LIST_UL_CLASS,
  TEXT_SM_MUTED_CLASS,
  MODAL_FOOTER_ACTIONS_CLASS,
  FLEX_COL_GAP_1_CLASS,
  FLEX_COL_GAP_3_CLASS,
  FLEX_COL_GAP_4_CLASS,
  MIN_H_12REM_CLASS,
  MIN_W_0_FLEX_1_CLASS,
} from "@/lib/ui-classes";

type CatalogoCopy = {
  title: string;
  searchPlaceholder: string;
  searchAria: string;
  addAria: string;
  emptyMessage: string;
  emptyFilterMessage: string;
  formCreateTitle: string;
  formEditTitle: string;
  formLabelNombre: string;
  formLabelTexto: string;
  deleteTitle: string;
  deleteNoun: string;
  toastCreado: string;
  toastActualizado: string;
  toastEliminado: string;
};

const COPY_BY_KIND: Record<ProdIaDisenoCatalogoKind, CatalogoCopy> = {
  sup_pintar: {
    title: "Superficie A Pintar",
    searchPlaceholder: "Buscar superficie...",
    searchAria: "Buscar superficie a pintar",
    addAria: "Agregar superficie",
    emptyMessage: "No hay superficies. Usá el botón + para agregar la primera.",
    emptyFilterMessage: "Ninguna superficie coincide con la búsqueda.",
    formCreateTitle: "Nueva Superficie",
    formEditTitle: "Editar Superficie",
    formLabelNombre: "Nombre",
    formLabelTexto: "Texto (prompt)",
    deleteTitle: "Eliminar Superficie",
    deleteNoun: "la superficie",
    toastCreado: "Superficie creada.",
    toastActualizado: "Superficie actualizada.",
    toastEliminado: "Superficie eliminada.",
  },
  estilos: {
    title: "Estilo De Diseño",
    searchPlaceholder: "Buscar estilo...",
    searchAria: "Buscar estilo de diseño",
    addAria: "Agregar estilo",
    emptyMessage: "No hay estilos. Usá el botón + para agregar el primero.",
    emptyFilterMessage: "Ningún estilo coincide con la búsqueda.",
    formCreateTitle: "Nuevo Estilo",
    formEditTitle: "Editar Estilo",
    formLabelNombre: "Nombre",
    formLabelTexto: "Texto (prompt)",
    deleteTitle: "Eliminar Estilo",
    deleteNoun: "el estilo",
    toastCreado: "Estilo creado.",
    toastActualizado: "Estilo actualizado.",
    toastEliminado: "Estilo eliminado.",
  },
  combinar: {
    title: "Combinar",
    searchPlaceholder: "Buscar opción...",
    searchAria: "Buscar opción de combinar",
    addAria: "Agregar opción",
    emptyMessage: "No hay opciones. Usá el botón + para agregar la primera.",
    emptyFilterMessage: "Ninguna opción coincide con la búsqueda.",
    formCreateTitle: "Nueva Opción",
    formEditTitle: "Editar Opción",
    formLabelNombre: "Nombre",
    formLabelTexto: "Texto (prompt)",
    deleteTitle: "Eliminar Opción",
    deleteNoun: "la opción",
    toastCreado: "Opción creada.",
    toastActualizado: "Opción actualizada.",
    toastEliminado: "Opción eliminada.",
  },
  objetivo: {
    title: "Objetivo De Diseño",
    searchPlaceholder: "Buscar objetivo...",
    searchAria: "Buscar objetivo de diseño",
    addAria: "Agregar objetivo",
    emptyMessage: "No hay objetivos. Usá el botón + para agregar el primero.",
    emptyFilterMessage: "Ningún objetivo coincide con la búsqueda.",
    formCreateTitle: "Nuevo Objetivo",
    formEditTitle: "Editar Objetivo",
    formLabelNombre: "Nombre",
    formLabelTexto: "Texto (prompt)",
    deleteTitle: "Eliminar Objetivo",
    deleteNoun: "el objetivo",
    toastCreado: "Objetivo creado.",
    toastActualizado: "Objetivo actualizado.",
    toastEliminado: "Objetivo eliminado.",
  },
  luz_natural: {
    title: "Luz Natural",
    searchPlaceholder: "Buscar opción...",
    searchAria: "Buscar iluminación natural",
    addAria: "Agregar iluminación natural",
    emptyMessage: "No hay opciones. Usá el botón + para agregar la primera.",
    emptyFilterMessage: "Ninguna opción coincide con la búsqueda.",
    formCreateTitle: "Nueva Opción",
    formEditTitle: "Editar Opción",
    formLabelNombre: "Nombre",
    formLabelTexto: "Texto (prompt)",
    deleteTitle: "Eliminar Opción",
    deleteNoun: "la opción",
    toastCreado: "Opción creada.",
    toastActualizado: "Opción actualizada.",
    toastEliminado: "Opción eliminada.",
  },
  luz_artificial: {
    title: "Luz Artificial",
    searchPlaceholder: "Buscar opción...",
    searchAria: "Buscar iluminación artificial",
    addAria: "Agregar iluminación artificial",
    emptyMessage: "No hay opciones. Usá el botón + para agregar la primera.",
    emptyFilterMessage: "Ninguna opción coincide con la búsqueda.",
    formCreateTitle: "Nueva Opción",
    formEditTitle: "Editar Opción",
    formLabelNombre: "Nombre",
    formLabelTexto: "Texto (prompt)",
    deleteTitle: "Eliminar Opción",
    deleteNoun: "la opción",
    toastCreado: "Opción creada.",
    toastActualizado: "Opción actualizada.",
    toastEliminado: "Opción eliminada.",
  },
  modo_diseno: {
    title: "Modo De Diseño",
    searchPlaceholder: "Buscar modo...",
    searchAria: "Buscar modo de diseño",
    addAria: "Agregar modo de diseño",
    emptyMessage: "No hay modos. Usá el botón + para agregar el primero.",
    emptyFilterMessage: "Ningún modo coincide con la búsqueda.",
    formCreateTitle: "Nuevo Modo",
    formEditTitle: "Editar Modo",
    formLabelNombre: "Nombre",
    formLabelTexto: "Texto (prompt)",
    deleteTitle: "Eliminar Modo",
    deleteNoun: "el modo",
    toastCreado: "Modo creado.",
    toastActualizado: "Modo actualizado.",
    toastEliminado: "Modo eliminado.",
  },
};

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  kind: ProdIaDisenoCatalogoKind;
  esEditor: boolean;
  onCatalogoChanged?: () => void;
}

export default function GestionarProdIaDisenoCatalogoNombreModal({
  open,
  onOpenChange,
  kind,
  esEditor,
  onCatalogoChanged,
}: Props) {
  const copy = COPY_BY_KIND[kind];

  const [items, setItems] = useState<ProdIaDisenoCatalogoNombreItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [busqueda, setBusqueda] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<ProdIaDisenoCatalogoNombreItem | null>(null);
  const [formNombre, setFormNombre] = useState("");
  const [formTexto, setFormTexto] = useState("");
  const [pending, setPending] = useState(false);
  const [borrarTarget, setBorrarTarget] = useState<ProdIaDisenoCatalogoNombreItem | null>(null);
  const [borrando, setBorrando] = useState(false);

  const cargar = useCallback(async () => {
    setLoading(true);
    try {
      const res: ActionResult<ProdIaDisenoCatalogoNombreItem[]> =
        await listarProdIaDisenoCatalogoNombreAction(kind);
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
    setBusqueda("");
    setFormOpen(false);
    setEditingItem(null);
    setFormNombre("");
    setFormTexto("");
    setBorrarTarget(null);
    void cargar();
  }, [open, cargar]);

  const listaFiltrada = useMemo(() => {
    const q = busqueda.trim();
    if (!q) return items;
    return items.filter((item) =>
      matchByMultiTerm([item.nombre, item.texto], q),
    );
  }, [items, busqueda]);

  function abrirCrear() {
    if (!esEditor || pending) return;
    setEditingItem(null);
    setFormNombre("");
    setFormTexto("");
    setFormOpen(true);
  }

  function abrirEditar(item: ProdIaDisenoCatalogoNombreItem) {
    if (!esEditor || pending) return;
    setEditingItem(item);
    setFormNombre(item.nombre);
    setFormTexto(item.texto);
    setFormOpen(true);
  }

  async function handleGuardarForm() {
    if (!esEditor || !formNombre.trim() || !formTexto.trim() || pending) {
      return;
    }
    setPending(true);
    try {
      if (editingItem) {
        const res = await editarProdIaDisenoCatalogoNombreAction(kind, {
          id: editingItem.id,
          nombre: formNombre,
          texto: formTexto,
        });
        if (!res.ok) {
          toast.error(res.error ?? "No se pudo guardar.");
          return;
        }
        toast.success(copy.toastActualizado);
      } else {
        const res = await crearProdIaDisenoCatalogoNombreAction(kind, {
          nombre: formNombre,
          texto: formTexto,
        });
        if (!res.ok) {
          toast.error(res.error ?? "No se pudo crear.");
          return;
        }
        toast.success(copy.toastCreado);
      }
      setFormOpen(false);
      setEditingItem(null);
      setFormNombre("");
      setFormTexto("");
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
      const res = await eliminarProdIaDisenoCatalogoNombreAction(kind, {
        id: borrarTarget.id,
      });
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
          className="max-w-xl"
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
                      <div className={MIN_W_0_FLEX_1_CLASS}>
                        <p className="truncate text-left font-medium text-foreground">
                          {item.nombre}
                        </p>
                        <p className="truncate text-xs text-muted-foreground">
                          Texto: {item.texto}
                        </p>
                      </div>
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
            setFormTexto("");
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
                  setFormTexto("");
                }}
              >
                Cancelar
              </Button>
              <Button
                type="button"
                disabled={
                  pending || !formNombre.trim() || !formTexto.trim()
                }
                onClick={() => void handleGuardarForm()}
              >
                Guardar
              </Button>
            </div>
          }
        >
          <div className={FLEX_COL_GAP_3_CLASS}>
            <div className={FLEX_COL_GAP_1_CLASS}>
              <ModalMicroLabel>{copy.formLabelNombre}</ModalMicroLabel>
              <Input
                value={formNombre}
                onChange={(e) => setFormNombre(e.target.value)}
                placeholder="Se guarda en mayúsculas"
                disabled={pending}
                autoFocus
              />
            </div>
            <div className={FLEX_COL_GAP_1_CLASS}>
              <ModalMicroLabel>{copy.formLabelTexto}</ModalMicroLabel>
              <Input
                value={formTexto}
                onChange={(e) => setFormTexto(e.target.value)}
                placeholder="Se inyecta en el prompt (mayúsculas)"
                disabled={pending}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    void handleGuardarForm();
                  }
                }}
              />
            </div>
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
            <span className="font-semibold text-foreground">{borrarTarget?.nombre}</span>? Esta acción no se
            puede deshacer.
          </p>
        </AppModal>
      </Dialog>
    </>
  );
}
