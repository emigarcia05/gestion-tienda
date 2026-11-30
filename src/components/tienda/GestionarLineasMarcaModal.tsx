"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { ChevronDown, ChevronRight, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import AppModal from "@/components/shared/AppModal";
import ModalMicroLabel from "@/components/shared/ModalMicroLabel";
import {
  crearLineaMarcaAction,
  editarLineaMarcaAction,
  eliminarLineaMarcaAction,
  listarMarcasConLineasAction,
} from "@/actions/listaProductos";
import { matchByMultiTerm } from "@/lib/busqueda";
import type { LineaMarcaCatalogoItem, MarcaConLineasCatalogoItem } from "@/lib/listaProductos";
import { TABLE_ROW_ICON_BUTTON_FILLED_BRAND_CLASS } from "@/lib/ui-classes";
import { cn } from "@/lib/utils";

const LIST_ROW_ICON_BTN_CLASS = cn(TABLE_ROW_ICON_BUTTON_FILLED_BRAND_CLASS, "h-8 w-8 min-h-8 max-h-8");

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  esEditor: boolean;
  onCatalogoChanged?: () => void;
  /** Desde el «+» del producto: abre solo NUEVA LÍNEA de la marca elegida. */
  soloCrear?: boolean;
  marcaId?: string | null;
  marcaNombre?: string | null;
  onCreado?: (id: string) => void;
}

type FormLinea = {
  id: string | null;
  idMarca: string;
  marcaNombre: string;
  nombre: string;
};

export default function GestionarLineasMarcaModal({
  open,
  onOpenChange,
  esEditor,
  onCatalogoChanged,
  soloCrear = false,
  marcaId = null,
  marcaNombre = null,
  onCreado,
}: Props) {
  const [items, setItems] = useState<MarcaConLineasCatalogoItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [busqueda, setBusqueda] = useState("");
  const [expandidos, setExpandidos] = useState<Set<string>>(new Set());
  const [form, setForm] = useState<FormLinea | null>(null);
  const [pending, setPending] = useState(false);
  const [borrarTarget, setBorrarTarget] = useState<LineaMarcaCatalogoItem | null>(null);
  const [borrando, setBorrando] = useState(false);

  const cargar = useCallback(async () => {
    setLoading(true);
    try {
      const res = await listarMarcasConLineasAction();
      if (!res.ok) {
        toast.error(res.error);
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
    setExpandidos(new Set());
    setBorrarTarget(null);
    if (soloCrear) {
      setForm(
        marcaId
          ? { id: null, idMarca: marcaId, marcaNombre: marcaNombre ?? "", nombre: "" }
          : null
      );
      return;
    }
    setForm(null);
    void cargar();
  }, [open, cargar, soloCrear, marcaId, marcaNombre]);

  const q = busqueda.trim();
  const listaFiltrada = useMemo(() => {
    if (!q) return items;
    return items.filter(
      (marca) =>
        matchByMultiTerm([marca.nombre], q) ||
        marca.lineas.some((linea) => matchByMultiTerm([linea.nombre], q))
    );
  }, [items, q]);

  function alternarExpandido(id: string) {
    setExpandidos((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function abrirForm(marca: MarcaConLineasCatalogoItem, linea: LineaMarcaCatalogoItem | null) {
    if (!esEditor || pending) return;
    setForm({
      id: linea?.id ?? null,
      idMarca: marca.id,
      marcaNombre: marca.nombre,
      nombre: linea?.nombre ?? "",
    });
  }

  async function guardar() {
    if (!form || pending || !form.nombre.trim()) return;
    setPending(true);
    try {
      const res = form.id
        ? await editarLineaMarcaAction({ id: form.id, nombre: form.nombre })
        : await crearLineaMarcaAction({ idMarca: form.idMarca, nombre: form.nombre });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success(form.id ? "Línea actualizada." : "Línea creada.");
      if (soloCrear && !form.id) {
        onCreado?.(res.data.id);
        onOpenChange(false);
        return;
      }
      setForm(null);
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
      const res = await eliminarLineaMarcaAction({ id: borrarTarget.id });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success("Línea eliminada.");
      setBorrarTarget(null);
      await cargar();
      onCatalogoChanged?.();
    } finally {
      setBorrando(false);
    }
  }

  const listaAbierta = !soloCrear && open && form == null && borrarTarget == null;

  return (
    <>
      <Dialog open={listaAbierta} onOpenChange={(next) => !pending && !borrando && onOpenChange(next)}>
        <AppModal
          title="GESTIONAR LINEAS"
          size="lg"
          scrollBody
          hideBodyScrollbars
          actions={
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cerrar
            </Button>
          }
        >
          <div className="flex flex-col gap-4">
            <div className="relative min-w-0">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-primary" />
              <Input
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                placeholder="BUSCAR MARCA O LINEA..."
                className="h-10 pl-9"
                aria-label="Buscar marca o línea"
              />
            </div>
            <div className="min-h-[12rem]">
              {loading && items.length === 0 ? (
                <p className="text-sm text-muted-foreground">Cargando...</p>
              ) : listaFiltrada.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  {items.length === 0 ? "No hay marcas." : "Ninguna marca coincide con la búsqueda."}
                </p>
              ) : (
                <ul className="flex max-h-[55vh] flex-col gap-2 overflow-y-auto pr-1">
                  {listaFiltrada.map((marca) => {
                    const expandido = Boolean(q) || expandidos.has(marca.id);
                    const Chevron = expandido ? ChevronDown : ChevronRight;
                    const lineasVisibles = q
                      ? marca.lineas.filter(
                          (linea) =>
                            matchByMultiTerm([linea.nombre], q) || matchByMultiTerm([marca.nombre], q)
                        )
                      : marca.lineas;
                    return (
                      <li key={marca.id} className="rounded-md border border-border bg-card">
                        <div className="flex items-center gap-2 px-3 py-2">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 shrink-0 text-primary"
                            aria-label={expandido ? `Contraer ${marca.nombre}` : `Ver líneas de ${marca.nombre}`}
                            aria-expanded={expandido}
                            onClick={() => alternarExpandido(marca.id)}
                          >
                            <Chevron className="h-4 w-4" />
                          </Button>
                          <p className="min-w-0 flex-1 truncate font-medium text-foreground">
                            {marca.nombre}
                            <span className="ml-2 text-xs font-normal text-muted-foreground">
                              {marca.lineas.length} LINEA(S)
                            </span>
                          </p>
                        </div>
                        {expandido ? (
                          <div className="flex flex-col gap-1.5 border-t border-border px-3 py-2 pl-12">
                            {lineasVisibles.length === 0 ? (
                              <p className="text-xs text-muted-foreground">SIN LINEAS.</p>
                            ) : (
                              lineasVisibles.map((linea) => (
                                <div key={linea.id} className="flex items-center gap-2">
                                  <p className="min-w-0 flex-1 truncate text-sm text-foreground">{linea.nombre}</p>
                                  {esEditor ? (
                                    <div className="flex shrink-0 items-center gap-1.5">
                                      <Button
                                        type="button"
                                        variant="ghost"
                                        size="icon"
                                        className={LIST_ROW_ICON_BTN_CLASS}
                                        aria-label={`Editar ${linea.nombre}`}
                                        disabled={pending}
                                        onClick={() => abrirForm(marca, linea)}
                                      >
                                        <Pencil className="h-3.5 w-3.5" />
                                      </Button>
                                      <Button
                                        type="button"
                                        variant="ghost"
                                        size="icon"
                                        className={LIST_ROW_ICON_BTN_CLASS}
                                        aria-label={`Eliminar ${linea.nombre}`}
                                        disabled={pending}
                                        onClick={() => setBorrarTarget(linea)}
                                      >
                                        <Trash2 className="h-3.5 w-3.5" />
                                      </Button>
                                    </div>
                                  ) : null}
                                </div>
                              ))
                            )}
                            {esEditor ? (
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                className="mt-1 w-fit gap-1.5"
                                disabled={pending}
                                onClick={() => abrirForm(marca, null)}
                              >
                                <Plus className="h-3.5 w-3.5" aria-hidden />
                                Nueva Línea
                              </Button>
                            ) : null}
                          </div>
                        ) : null}
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>
        </AppModal>
      </Dialog>

      <Dialog
        open={soloCrear ? open && form != null : form != null}
        onOpenChange={(next) => {
          if (pending || next) return;
          setForm(null);
          if (soloCrear) onOpenChange(false);
        }}
      >
        <AppModal
          title={form?.id ? "EDITAR LINEA" : "NUEVA LINEA"}
          size="sm"
          actions={
            <>
              <Button type="button" variant="outline" disabled={pending} onClick={() => setForm(null)}>
                Cancelar
              </Button>
              <Button type="button" disabled={pending || !form?.nombre.trim()} onClick={() => void guardar()}>
                Guardar
              </Button>
            </>
          }
        >
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-1">
              <ModalMicroLabel>MARCA</ModalMicroLabel>
              <p className="text-sm text-foreground">{form?.marcaNombre ?? ""}</p>
            </div>
            <div className="flex flex-col gap-1">
              <ModalMicroLabel>NOMBRE</ModalMicroLabel>
              <Input
                value={form?.nombre ?? ""}
                maxLength={120}
                disabled={pending}
                aria-label="Nombre de la línea"
                onChange={(e) =>
                  setForm((prev) =>
                    prev ? { ...prev, nombre: e.target.value.toLocaleUpperCase("es-AR") } : prev
                  )
                }
              />
            </div>
          </div>
        </AppModal>
      </Dialog>

      <Dialog open={borrarTarget != null} onOpenChange={(next) => !borrando && !next && setBorrarTarget(null)}>
        <AppModal
          title="ELIMINAR LINEA"
          size="sm"
          actions={
            <>
              <Button type="button" variant="outline" disabled={borrando} onClick={() => setBorrarTarget(null)}>
                Cancelar
              </Button>
              <Button type="button" variant="destructive" disabled={borrando} onClick={() => void confirmarBorrar()}>
                Borrar
              </Button>
            </>
          }
        >
          <p className="text-sm text-muted-foreground">
            ¿Borrar la línea{" "}
            <span className="font-semibold text-foreground">{borrarTarget?.nombre ?? ""}</span>?
          </p>
        </AppModal>
      </Dialog>
    </>
  );
}
