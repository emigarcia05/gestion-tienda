"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Pencil, Plus, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Dialog } from "@/components/ui/dialog";
import AppModal from "@/components/shared/AppModal";
import ModalMicroLabel from "@/components/shared/ModalMicroLabel";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  crearEstVtasMontoCatAction,
  editarEstVtasMontoCatAction,
  eliminarEstVtasMontoCatAction,
  listarEstVtasMontoCatAction,
} from "@/actions/estVtasMontoCat";
import { matchByMultiTerm } from "@/lib/busqueda";
import { fmtPrecio } from "@/lib/format";
import {
  etiquetaRangoMontoVenta,
  type EstVtasMontoCatItem,
} from "@/lib/estVtasMontoCat";
import type { ActionResult } from "@/lib/types";
import { TABLE_ROW_ICON_BUTTON_FILLED_BRAND_CLASS } from "@/lib/ui-classes";
import { cn } from "@/lib/utils";

const LIST_ROW_ICON_BTN_CLASS = cn(
  TABLE_ROW_ICON_BUTTON_FILLED_BRAND_CLASS,
  "h-9 w-9 min-h-9 max-h-9"
);

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  itemsIniciales: EstVtasMontoCatItem[];
  esEditor: boolean;
  onCatalogoChanged?: (items: EstVtasMontoCatItem[]) => void;
}

function parsePesos(texto: string): number | null {
  const limpio = texto.replace(/\./g, "").replace(/\s/g, "");
  if (!/^\d+$/.test(limpio)) return null;
  const n = Number(limpio);
  if (!Number.isSafeInteger(n) || n > 2_000_000_000) return null;
  return n;
}

export default function GestionarCatMontoVtasModal({
  open,
  onOpenChange,
  itemsIniciales,
  esEditor,
  onCatalogoChanged,
}: Props) {
  const [items, setItems] = useState<EstVtasMontoCatItem[]>(itemsIniciales);
  const [loading, setLoading] = useState(false);
  const [busqueda, setBusqueda] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<EstVtasMontoCatItem | null>(null);
  const [formNombre, setFormNombre] = useState("");
  const [formDesde, setFormDesde] = useState("");
  const [formHasta, setFormHasta] = useState("");
  const [pending, setPending] = useState(false);
  const [borrarTarget, setBorrarTarget] = useState<EstVtasMontoCatItem | null>(null);
  const [borrando, setBorrando] = useState(false);

  const publicar = useCallback(
    (siguiente: EstVtasMontoCatItem[]) => {
      setItems(siguiente);
      onCatalogoChanged?.(siguiente);
    },
    [onCatalogoChanged]
  );

  const cargar = useCallback(async () => {
    setLoading(true);
    try {
      const res: ActionResult<EstVtasMontoCatItem[]> = await listarEstVtasMontoCatAction();
      if (!res.ok) {
        toast.error(res.error ?? "No se pudieron cargar las categorías.");
        return;
      }
      publicar(res.data);
    } finally {
      setLoading(false);
    }
  }, [publicar]);

  useEffect(() => {
    if (!open) return;
    setEditingItem(null);
    setFormNombre("");
    setFormDesde("");
    setFormHasta("");
    setBorrarTarget(null);
    setItems(itemsIniciales);
    setBusqueda("");
    setFormOpen(false);
    void cargar();
  }, [open, cargar, itemsIniciales]);

  const listaFiltrada = useMemo(() => {
    const q = busqueda.trim();
    if (!q) return items;
    return items.filter((item) =>
      matchByMultiTerm([item.nombre, etiquetaRangoMontoVenta(item.desde, item.hasta)], q)
    );
  }, [items, busqueda]);

  function cerrarForm() {
    setFormOpen(false);
    setEditingItem(null);
    setFormNombre("");
    setFormDesde("");
    setFormHasta("");
  }

  function abrirCrear() {
    if (!esEditor || pending) return;
    setEditingItem(null);
    setFormNombre("");
    setFormDesde("");
    setFormHasta("");
    setFormOpen(true);
  }

  function abrirEditar(item: EstVtasMontoCatItem) {
    if (!esEditor || pending) return;
    setEditingItem(item);
    setFormNombre(item.nombre);
    setFormDesde(fmtPrecio(item.desde));
    setFormHasta(fmtPrecio(item.hasta));
    setFormOpen(true);
  }

  async function handleGuardarForm() {
    if (!esEditor || pending) return;
    const desde = parsePesos(formDesde);
    const hasta = parsePesos(formHasta);
    if (!formNombre.trim() || desde == null || hasta == null) {
      toast.error("Completá el nombre y los dos montos.");
      return;
    }
    if (hasta <= desde) {
      toast.error("HASTA tiene que ser mayor que DESDE.");
      return;
    }
    setPending(true);
    try {
      const payload = { nombre: formNombre, desde, hasta };
      const res = editingItem
        ? await editarEstVtasMontoCatAction({ id: editingItem.id, ...payload })
        : await crearEstVtasMontoCatAction(payload);
      if (!res.ok) {
        toast.error(res.error ?? "No se pudo guardar.");
        return;
      }
      toast.success(editingItem ? "Categoría actualizada." : "Categoría creada.");
      cerrarForm();
      await cargar();
    } finally {
      setPending(false);
    }
  }

  async function confirmarBorrar() {
    if (!borrarTarget || borrando) return;
    setBorrando(true);
    try {
      const res = await eliminarEstVtasMontoCatAction({ id: borrarTarget.id });
      if (!res.ok) {
        toast.error(res.error ?? "No se pudo eliminar.");
        return;
      }
      toast.success("Categoría eliminada.");
      setBorrarTarget(null);
      await cargar();
    } finally {
      setBorrando(false);
    }
  }

  const hijoAbierto = formOpen || borrarTarget != null;

  return (
    <>
      <Dialog
        open={open}
        onOpenChange={(next) => {
          if (pending || borrando) return;
          if (!next && hijoAbierto) return;
          onOpenChange(next);
        }}
      >
        <AppModal
          title="Gestionar Cat. Monto Vtas"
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
            <div className="flex items-center gap-2">
              <div className="relative min-w-0 flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-primary" />
                <Input
                  value={busqueda}
                  onChange={(e) => setBusqueda(e.target.value)}
                  placeholder="BUSCAR CATEGORÍA..."
                  className="h-10 pl-9"
                  aria-label="Buscar categoría por nombre"
                />
              </div>
              {esEditor ? (
                <Button
                  type="button"
                  variant="default"
                  size="icon"
                  className="h-10 w-10 shrink-0"
                  aria-label="Nueva categoría"
                  disabled={pending}
                  onClick={abrirCrear}
                >
                  <Plus className="h-5 w-5" />
                </Button>
              ) : null}
            </div>

            <div className="min-h-[12rem]">
              {loading ? (
                <p className="text-sm text-muted-foreground">Cargando...</p>
              ) : items.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No hay categorías. Usá el botón + para agregar la primera.
                </p>
              ) : listaFiltrada.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  Ninguna categoría coincide con la búsqueda.
                </p>
              ) : (
                <ul className="flex max-h-[50vh] flex-col gap-2 overflow-y-auto pr-1">
                  {listaFiltrada.map((item) => (
                    <li
                      key={item.id}
                      className="flex items-center gap-2 rounded-md border border-border bg-card px-3 py-2"
                    >
                      <p className="min-w-0 flex-1 truncate text-left font-medium text-foreground">
                        {item.nombre}
                      </p>
                      <p className="ml-auto shrink-0 text-sm tabular-nums text-muted-foreground">
                        {etiquetaRangoMontoVenta(item.desde, item.hasta)}
                      </p>
                      {esEditor ? (
                        <div className="flex shrink-0 items-center justify-end gap-1.5">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className={LIST_ROW_ICON_BTN_CLASS}
                            aria-label={`Editar ${item.nombre}`}
                            disabled={pending}
                            onClick={() => abrirEditar(item)}
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className={LIST_ROW_ICON_BTN_CLASS}
                            aria-label={`Eliminar ${item.nombre}`}
                            disabled={pending}
                            onClick={() => setBorrarTarget(item)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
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
          if (!next) cerrarForm();
          else setFormOpen(true);
        }}
      >
        <AppModal
          title={editingItem ? "Editar Categoría" : "Nueva Categoría"}
          size="sm"
          actions={
            <div className="flex w-full justify-end gap-2">
              <Button type="button" variant="outline" disabled={pending} onClick={cerrarForm}>
                Cancelar
              </Button>
              <Button type="button" disabled={pending || !formNombre.trim()} onClick={() => void handleGuardarForm()}>
                Guardar
              </Button>
            </div>
          }
        >
          <div className="flex flex-col gap-3">
            <div className="flex flex-col gap-1">
              <ModalMicroLabel>Nombre</ModalMicroLabel>
              <Input
                value={formNombre}
                onChange={(e) => setFormNombre(e.target.value)}
                placeholder="MUY CHICA"
                disabled={pending}
                autoFocus
                aria-label="Nombre de la categoría"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1">
                <ModalMicroLabel>Desde</ModalMicroLabel>
                <Input
                  value={formDesde}
                  onChange={(e) => setFormDesde(e.target.value.replace(/[^\d.\s]/g, ""))}
                  inputMode="numeric"
                  placeholder="1"
                  disabled={pending}
                  aria-label="Monto desde"
                />
              </div>
              <div className="flex flex-col gap-1">
                <ModalMicroLabel>Hasta</ModalMicroLabel>
                <Input
                  value={formHasta}
                  onChange={(e) => setFormHasta(e.target.value.replace(/[^\d.\s]/g, ""))}
                  inputMode="numeric"
                  placeholder="10.000"
                  disabled={pending}
                  aria-label="Monto hasta"
                />
              </div>
            </div>
            <p className="text-sm text-muted-foreground">
              El monto igual a HASTA entra en la categoría que empieza en ese valor.
            </p>
          </div>
        </AppModal>
      </Dialog>

      <Dialog open={Boolean(borrarTarget)} onOpenChange={(o) => !o && !borrando && setBorrarTarget(null)}>
        <AppModal
          title="Eliminar Categoría"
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
            ¿Eliminar la categoría{" "}
            <span className="font-semibold text-foreground">{borrarTarget?.nombre}</span>? Esta acción no se
            puede deshacer.
          </p>
        </AppModal>
      </Dialog>
    </>
  );
}
