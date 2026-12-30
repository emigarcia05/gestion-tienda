"use client";

import { useEffect, useRef, useState } from "react";
import { Check } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import SelectorProductosCheckboxModal from "@/components/shared/SelectorProductosCheckboxModal";
import { buscarItemsFamiliaAction, guardarItemsFamiliaAction } from "@/actions/listaProductos";
import type { ItemSelectorFamilia } from "@/lib/listaProductos";
import { MX_AUTO_SIZE_7_PRIMARY_FG_HOVER_CLASS } from "@/lib/ui-classes";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  familiaId: string;
  onGuardado?: () => void;
}

function mismaSeleccion(iniciales: Set<string>, selected: Map<string, ItemSelectorFamilia>): boolean {
  if (iniciales.size !== selected.size) return false;
  for (const codigo of iniciales) {
    if (!selected.has(codigo)) return false;
  }
  return true;
}

export default function GestionarItemsFamiliaModal({ open, onOpenChange, familiaId, onGuardado }: Props) {
  const [q, setQ] = useState("");
  const [debouncedQ, setDebouncedQ] = useState("");
  const [items, setItems] = useState<ItemSelectorFamilia[]>([]);
  const [loading, setLoading] = useState(false);
  const [pending, setPending] = useState(false);
  const [selected, setSelected] = useState<Map<string, ItemSelectorFamilia>>(new Map());
  const [iniciales, setIniciales] = useState<Set<string>>(new Set());
  const sembrado = useRef(false);

  useEffect(() => {
    if (open) return;
    sembrado.current = false;
    setQ("");
    setDebouncedQ("");
    setItems([]);
    setSelected(new Map());
    setIniciales(new Set());
  }, [open]);

  useEffect(() => {
    if (!open) return;
    let cancelado = false;
    setLoading(true);
    void buscarItemsFamiliaAction({ id: familiaId, q: debouncedQ }).then((res) => {
      if (cancelado) return;
      if (!res.ok) {
        toast.error(res.error);
        setItems([]);
        setLoading(false);
        return;
      }
      setItems(res.data);
      if (!sembrado.current && debouncedQ.trim().length === 0) {
        const map = new Map<string, ItemSelectorFamilia>();
        const ids = new Set<string>();
        for (const item of res.data) {
          if (!item.enFamilia) continue;
          map.set(item.codTienda, item);
          ids.add(item.codTienda);
        }
        setSelected(map);
        setIniciales(ids);
        sembrado.current = true;
      }
      setLoading(false);
    });
    return () => {
      cancelado = true;
    };
  }, [open, familiaId, debouncedQ]);

  const todosFiltradosTildados =
    items.length > 0 && items.every((item) => selected.has(item.codTienda));

  function seleccionarFiltrados() {
    if (items.length === 0) return;
    setSelected((prev) => {
      const next = new Map(prev);
      if (items.every((item) => next.has(item.codTienda))) {
        for (const item of items) next.delete(item.codTienda);
        return next;
      }
      for (const item of items) next.set(item.codTienda, item);
      return next;
    });
  }

  function toggle(id: string) {
    const item = items.find((row) => row.codTienda === id);
    if (!item) return;
    setSelected((prev) => {
      const next = new Map(prev);
      if (next.has(id)) next.delete(id);
      else next.set(id, item);
      return next;
    });
  }

  function cerrar() {
    if (pending) return;
    onOpenChange(false);
  }

  async function confirmar() {
    if (pending || mismaSeleccion(iniciales, selected)) return;
    setPending(true);
    try {
      const res = await guardarItemsFamiliaAction({
        id: familiaId,
        codTiendas: [...selected.keys()],
      });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success("Ítems de la familia actualizados.");
      onGuardado?.();
      onOpenChange(false);
    } finally {
      setPending(false);
    }
  }

  const sinCambios = mismaSeleccion(iniciales, selected);
  const etiqueta = selected.size > 0 ? `Agregar (${selected.size})` : "Guardar";

  return (
    <SelectorProductosCheckboxModal
      open={open}
      title="Gestionar Items"
      q={q}
      onQChange={setQ}
      onDebouncedQ={setDebouncedQ}
      loading={loading}
      items={items.map((item) => ({
        id: item.codTienda,
        descripcion: item.descripcion,
      }))}
      isSelected={(id) => selected.has(id)}
      onToggle={toggle}
      headerCheck={
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className={MX_AUTO_SIZE_7_PRIMARY_FG_HOVER_CLASS}
          aria-label="Seleccionar todos los ítems filtrados"
          aria-pressed={todosFiltradosTildados}
          disabled={loading || items.length === 0}
          onClick={seleccionarFiltrados}
        >
          <Check className="h-4 w-4" aria-hidden />
        </Button>
      }
      confirmLabel={etiqueta}
      confirmDisabled={pending || sinCambios}
      cancelDisabled={pending}
      onCancel={cerrar}
      onConfirm={() => void confirmar()}
      onOpenChange={onOpenChange}
    />
  );
}
