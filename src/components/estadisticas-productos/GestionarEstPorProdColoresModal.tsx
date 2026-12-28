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
  crearEstPorProdColorAction,
  editarEstPorProdColorAction,
  eliminarEstPorProdColorAction,
  listarEstPorProdColoresAction,
} from "@/actions/estPorProdColores";
import { matchByMultiTerm } from "@/lib/busqueda";
import type { EstPorProdColorItem } from "@/lib/estPorProdColores";
import type { ActionResult } from "@/lib/types";
import {
  GESTIONAR_LIST_ROW_CLASS,
  GESTIONAR_LIST_UL_CLASS,
} from "@/lib/ui-classes";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  itemsIniciales: EstPorProdColorItem[];
  esEditor: boolean;
  /** Tras crear/editar/eliminar: p. ej. `router.refresh()` para recalcular colores en la tabla. */
  onCatalogoChanged?: () => void;
  /** Desde el «+» de COLOR del producto: abre solo Nuevo Color, sin el listado. */
  soloCrear?: boolean;
  /** Color recién creado, para dejarlo elegido en el producto. */
  onColorCreado?: (color: EstPorProdColorItem) => void;
}

export default function GestionarEstPorProdColoresModal({
  open,
  onOpenChange,
  itemsIniciales,
  esEditor,
  onCatalogoChanged,
  soloCrear = false,
  onColorCreado,
}: Props) {
  const [items, setItems] = useState<EstPorProdColorItem[]>(itemsIniciales);
  const [loading, setLoading] = useState(false);
  const [busqueda, setBusqueda] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<EstPorProdColorItem | null>(null);
  const [formNombre, setFormNombre] = useState("");
  const [pending, setPending] = useState(false);
  const [borrarTarget, setBorrarTarget] = useState<EstPorProdColorItem | null>(null);
  const [borrando, setBorrando] = useState(false);

  const cargar = useCallback(async () => {
    setLoading(true);
    try {
      const res: ActionResult<EstPorProdColorItem[]> = await listarEstPorProdColoresAction();
      if (!res.ok) {
        toast.error(res.error ?? "No se pudieron cargar los colores.");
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
    setEditingItem(null);
    setFormNombre("");
    setBorrarTarget(null);
    if (soloCrear) return;
    setItems(itemsIniciales);
    setBusqueda("");
    setFormOpen(false);
    void cargar();
  }, [open, cargar, itemsIniciales, soloCrear]);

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

  function abrirEditar(item: EstPorProdColorItem) {
    if (!esEditor || pending) return;
    setEditingItem(item);
    setFormNombre(item.nombre);
    setFormOpen(true);
  }

  async function handleGuardarForm() {
    if (!esEditor || !formNombre.trim() || pending) return;
    setPending(true);
    try {
      if (editingItem) {
        const res = await editarEstPorProdColorAction({
          id: editingItem.id,
          nombre: formNombre,
        });
        if (!res.ok) {
          toast.error(res.error ?? "No se pudo guardar.");
          return;
        }
        toast.success("Color actualizado.");
      } else {
        const res = await crearEstPorProdColorAction({ nombre: formNombre });
        if (!res.ok) {
          toast.error(res.error ?? "No se pudo crear.");
          return;
        }
        toast.success("Color creado.");
        if (soloCrear) onColorCreado?.(res.data);
      }
      setFormOpen(false);
      setEditingItem(null);
      setFormNombre("");
      if (soloCrear) {
        onOpenChange(false);
        return;
      }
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
      const res = await eliminarEstPorProdColorAction({ id: borrarTarget.id });
      if (!res.ok) {
        toast.error(res.error ?? "No se pudo eliminar.");
        return;
      }
      toast.success("Color eliminado.");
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
        open={soloCrear ? false : open}
        onOpenChange={(next) => !pending && !borrando && onOpenChange(next)}
      >
        <AppModal
          title="Gestion Colores"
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
          <div className="flex flex-col gap-4">
            <GestionarListaBusquedaBar
              value={busqueda}
              onValueChange={setBusqueda}
              placeholder="BUSCAR COLOR POR NOMBRE..."
              searchAriaLabel="Buscar color por nombre"
              mostrarAgregar={esEditor}
              addAriaLabel="Agregar color"
              addDisabled={pending}
              onAgregar={abrirCrear}
            />

            <div className="min-h-[12rem]">
              {loading ? (
                <p className="text-sm text-muted-foreground">Cargando...</p>
              ) : items.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No hay colores. Usá el botón + para agregar el primero.
                </p>
              ) : listaFiltrada.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  Ningún color coincide con la búsqueda.
                </p>
              ) : (
                <ul className={GESTIONAR_LIST_UL_CLASS}>
                  {listaFiltrada.map((item) => (
                    <li
                      key={item.id}
                      className={GESTIONAR_LIST_ROW_CLASS}
                    >
                      <p className="min-w-0 flex-1 truncate text-left font-medium text-foreground">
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
        open={soloCrear ? open : formOpen}
        onOpenChange={(next) => {
          if (pending) return;
          setFormOpen(next);
          if (!next) {
            setEditingItem(null);
            setFormNombre("");
            if (soloCrear) onOpenChange(false);
          }
        }}
      >
        <AppModal
          title={editingItem ? "Editar Color" : "Nuevo Color"}
          size="sm"
          actions={
            <div className="flex w-full justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={pending}
                onClick={() => {
                  setFormOpen(false);
                  setEditingItem(null);
                  setFormNombre("");
                  if (soloCrear) onOpenChange(false);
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
          <div className="flex flex-col gap-1">
            <ModalMicroLabel>Nombre</ModalMicroLabel>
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
          title="Eliminar Color"
          size="sm"
          actions={
            <div className="flex w-full justify-end gap-2">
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
          <p className="text-sm text-muted-foreground">
            ¿Eliminar el color{" "}
            <span className="font-semibold text-foreground">{borrarTarget?.nombre}</span>? Esta acción no se
            puede deshacer.
          </p>
        </AppModal>
      </Dialog>
    </>
  );
}
