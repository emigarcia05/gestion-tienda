"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import type { MktCatalogoNombreItem } from "@/lib/mktPublicacionesCatalogo";
import { filterItemsBySelectSearch } from "@/lib/selectSearch";
import SelectSearchInput from "@/components/shared/SelectSearchInput";
import { cn } from "@/lib/utils";
import {
  DISABLED_POINTER_NONE_OPACITY_CLASS,
  FLEX_W_FULL_CURSOR_POINTER_ITEMS_CENTER_GAP_2_ROUNDED_PX_2_PY_15_CLASS,
  FOCUS_VISIBLE_BORDER_RING_CLASS,
  MIN_H_0_FLEX_1_OVERFLOW_Y_AUTO_P_1_CLASS,
  MIN_W_0_FLEX_1_TRUNCATE_CLASS,
  PX_2_PY_15_TEXT_SM_MUTED_CLASS,
  SHRINK_0_BORDER_B_P_1_CLASS,
  SIZE_4_ACCENT_PRIMARY_CLASS,
} from "@/lib/ui-classes";

/** Multi-select de catálogo Marketing (redes, etc.). */
export default function MktMultiSelectCatalogo({
  opciones,
  selectedIds,
  onChange,
  placeholder,
  emptyPlaceholder,
  ariaLabel,
  disabled,
}: {
  opciones: MktCatalogoNombreItem[];
  selectedIds: string[];
  onChange: (ids: string[]) => void;
  placeholder: string;
  emptyPlaceholder: string;
  ariaLabel: string;
  disabled?: boolean;
}) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);
  const selectedItems = useMemo(
    () => opciones.filter((o) => selectedSet.has(o.id)),
    [opciones, selectedSet]
  );
  const opcionesFiltradas = useMemo(
    () => filterItemsBySelectSearch(opciones, query, (o) => o.nombre),
    [opciones, query]
  );

  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
        setQuery("");
      }
    }
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [open]);

  function toggle(id: string) {
    if (disabled) return;
    if (selectedSet.has(id)) {
      onChange(selectedIds.filter((x) => x !== id));
      return;
    }
    onChange([...selectedIds, id]);
  }

  const label =
    opciones.length === 0
      ? emptyPlaceholder
      : selectedItems.length === 0
        ? placeholder
        : selectedItems.length === 1
          ? selectedItems[0]!.nombre
          : `${selectedItems.length} seleccionadas`;

  return (
    <div className="relative" ref={rootRef}>
      <button
        type="button"
        disabled={disabled || opciones.length === 0}
        aria-expanded={open}
        aria-haspopup="listbox"
        data-placeholder={selectedItems.length === 0 ? "" : undefined}
        aria-label={ariaLabel}
        className={cn(
          "border-input flex h-9 w-full items-center justify-between gap-2 rounded-md border bg-transparent px-3 py-1 text-left text-sm shadow-xs outline-none",
          FOCUS_VISIBLE_BORDER_RING_CLASS,
          DISABLED_POINTER_NONE_OPACITY_CLASS,
          selectedItems.length === 0 && "text-muted-foreground"
        )}
        onClick={() => setOpen((o) => {
          const next = !o;
          if (!next) setQuery("");
          return next;
        })}
      >
        <span className={MIN_W_0_FLEX_1_TRUNCATE_CLASS}>{label}</span>
        <ChevronDown
          className={cn("size-4 shrink-0 opacity-50 transition-transform", open && "rotate-180")}
          aria-hidden
        />
      </button>
      {open && opciones.length > 0 ? (
        <div
          className="absolute top-full left-0 z-50 mt-1 flex max-h-56 min-w-full flex-col overflow-hidden rounded-md border border-border bg-popover shadow-md"
          role="listbox"
          aria-multiselectable="true"
        >
          <div className={SHRINK_0_BORDER_B_P_1_CLASS}>
            <SelectSearchInput
              value={query}
              onValueChange={setQuery}
              autoFocus
            />
          </div>
          <div className={MIN_H_0_FLEX_1_OVERFLOW_Y_AUTO_P_1_CLASS}>
            {opcionesFiltradas.length === 0 ? (
              <p className={PX_2_PY_15_TEXT_SM_MUTED_CLASS} role="status">
                SIN RESULTADOS
              </p>
            ) : (
              opcionesFiltradas.map((item) => {
                const checked = selectedSet.has(item.id);
                return (
                  <label
                    key={item.id}
                    role="option"
                    aria-selected={checked}
                    className={cn(
                      FLEX_W_FULL_CURSOR_POINTER_ITEMS_CENTER_GAP_2_ROUNDED_PX_2_PY_15_CLASS,
                      checked && "bg-muted"
                    )}
                  >
                    <input
                      type="checkbox"
                      className={SIZE_4_ACCENT_PRIMARY_CLASS}
                      checked={checked}
                      onChange={() => toggle(item.id)}
                    />
                    <span className={MIN_W_0_FLEX_1_TRUNCATE_CLASS}>{item.nombre}</span>
                  </label>
                );
              })
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
