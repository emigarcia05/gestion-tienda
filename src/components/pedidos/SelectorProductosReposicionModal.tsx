"use client";

import { useState, useEffect } from "react";
import { toast } from "sonner";
import SelectorProductosCheckboxModal from "@/components/shared/SelectorProductosCheckboxModal";
import { getProductosReposicionSelector, type ItemSelectorReposicion } from "@/actions/reposicion";
import type { SucursalReposicion } from "@/actions/reposicion";
import { getProductosSelectorReposicionCorpAction } from "@/actions/reposicionCorp";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** `corp`: todo `prod_lista` habilitado (sin sucursal ni proveedor). */
  modo?: "sucursal" | "corp";
  sucursal?: SucursalReposicion;
  /** Solo con POR_BULTO: limita a productos con bulto vacío o igual. */
  bultoReferencia: number | null;
  onConfirmar: (seleccionados: ItemSelectorReposicion[]) => void;
  excludeIds?: string[];
}

async function buscarProductos(
  modo: "sucursal" | "corp",
  sucursal: SucursalReposicion | undefined,
  q: string,
  bultoReferencia: number | null
): Promise<ItemSelectorReposicion[]> {
  if (modo === "corp") {
    const res = await getProductosSelectorReposicionCorpAction({ q, bultoReferencia });
    if (!res.ok) {
      toast.error(res.error ?? "No se pudieron cargar los productos.");
      return [];
    }
    return res.data;
  }
  if (!sucursal) return [];
  return getProductosReposicionSelector({ sucursal, q, bultoReferencia });
}

export default function SelectorProductosReposicionModal({
  open,
  onOpenChange,
  modo = "sucursal",
  sucursal,
  bultoReferencia,
  onConfirmar,
  excludeIds = [],
}: Props) {
  const [q, setQ] = useState("");
  const [debouncedQ, setDebouncedQ] = useState("");
  const [items, setItems] = useState<ItemSelectorReposicion[]>([]);
  const [loading, setLoading] = useState(false);
  /** Persiste entre búsquedas: se puede tildar en varias búsquedas antes de Agregar. */
  const [selected, setSelected] = useState<Map<string, ItemSelectorReposicion>>(new Map());

  useEffect(() => {
    if (!open) return;
    let cancelado = false;
    queueMicrotask(() => {
      if (cancelado) return;
      setLoading(true);
      void buscarProductos(modo, sucursal, debouncedQ, bultoReferencia).then((list) => {
        if (cancelado) return;
        setItems(list);
        setLoading(false);
      });
    });
    return () => {
      cancelado = true;
    };
  }, [open, modo, sucursal, debouncedQ, bultoReferencia]);

  const toggle = (id: string) => {
    if (excludeIds.includes(id)) return;
    const item = items.find((row) => row.idListaTienda === id);
    if (!item) return;
    setSelected((prev) => {
      const next = new Map(prev);
      if (next.has(id)) next.delete(id);
      else next.set(id, item);
      return next;
    });
  };

  const reiniciar = () => {
    setSelected(new Map());
    setQ("");
  };

  const handleConfirmar = () => {
    onConfirmar([...selected.values()]);
    reiniciar();
    onOpenChange(false);
  };

  const handleCerrar = () => {
    reiniciar();
    onOpenChange(false);
  };

  return (
    <SelectorProductosCheckboxModal
      open={open}
      title="Seleccionar Productos"
      q={q}
      onQChange={setQ}
      onDebouncedQ={setDebouncedQ}
      loading={loading}
      items={items.map((item) => ({
        id: item.idListaTienda,
        descripcion: item.descripcionTienda ?? "—",
        disabled: excludeIds.includes(item.idListaTienda),
      }))}
      isSelected={(id) => selected.has(id)}
      onToggle={toggle}
      confirmLabel={selected.size > 0 ? `Agregar (${selected.size})` : "Agregar"}
      confirmDisabled={selected.size === 0}
      onCancel={handleCerrar}
      onConfirm={handleConfirmar}
      onOpenChange={onOpenChange}
    />
  );
}
