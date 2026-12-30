"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Branch as DismissableLayerBranch } from "@radix-ui/react-dismissable-layer";
import { FocusScope } from "@radix-ui/react-focus-scope";
import { ChevronDown } from "lucide-react";
import { SELECT_TRIGGER_FILTER_CLASS } from "@/components/FilterBar";
import SelectSearchInput from "@/components/shared/SelectSearchInput";
import { filterItemsBySelectSearch } from "@/lib/selectSearch";
import { cn } from "@/lib/utils";

import {
  FLEX_W_FULL_CURSOR_POINTER_ITEMS_CENTER_GAP_2_ROUNDED_PX_2_PY_15_CLASS,
  MIN_H_0_FLEX_1_OVERFLOW_Y_AUTO_P_1_CLASS,
  PX_2_PY_15_TEXT_SM_MUTED_CLASS,
  SHRINK_0_BORDER_B_P_1_CLASS,
  MIN_W_0_FLEX_1_TRUNCATE_CLASS,
  FLEX_W_FULL_ITEMS_CENTER_JUSTIFY_BETWEEN_GAP_2_TEXT_LEFT_SEMIBOLD_CLASS,
  CURSOR_NOT_ALLOWED_OPACITY_50_CLASS,
  CHECKBOX_H4_SHRINK_0_CURSOR_ACCENT_PRIMARY_CLASS,
} from "@/lib/ui-classes";

export type FiltroMultiSelectOpcion = { value: string; label: string };

function normalizarOpciones(
  opciones: readonly string[] | readonly FiltroMultiSelectOpcion[]
): FiltroMultiSelectOpcion[] {
  if (opciones.length === 0) return [];
  const first = opciones[0];
  if (typeof first === "string") {
    return (opciones as readonly string[]).map((value) => ({
      value,
      label: value,
    }));
  }
  return [...(opciones as readonly FiltroMultiSelectOpcion[])];
}

function measureTriggerPos(el: HTMLElement | null) {
  if (!el) return null;
  const r = el.getBoundingClientRect();
  return { top: r.bottom + 4, left: r.left, width: r.width };
}

/**
 * Lista desplegable de selección múltiple (una o más).
 * Trigger `input-filtro-unificado` + panel `role="listbox"` + `SelectSearchInput`.
 * Vacío = placeholder. El panel va en portal (`z-[90]`) para usarse también en `AppModal`.
 * `FocusScope` pausa la trampa de foco del diálogo: sin eso el buscador no recibe teclas.
 * El filtro es un substring del texto (`220` encuentra `Nº 220` y `220 gm`).
 */
export default function FiltroMultiSelect({
  opciones,
  extras,
  selected,
  onChange,
  placeholder,
  ariaLabel,
  disabled = false,
}: {
  opciones: readonly string[] | readonly FiltroMultiSelectOpcion[];
  extras?: readonly FiltroMultiSelectOpcion[];
  selected: readonly string[];
  onChange: (values: string[]) => void;
  placeholder: string;
  ariaLabel: string;
  disabled?: boolean;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [panelPos, setPanelPos] = useState<{
    top: number;
    left: number;
    width: number;
  } | null>(null);

  const panelOpen = open && !disabled && panelPos !== null;

  const todas = useMemo(() => {
    const base = normalizarOpciones(opciones);
    return extras && extras.length > 0 ? [...base, ...extras] : base;
  }, [opciones, extras]);

  const selectedSet = useMemo(() => new Set(selected), [selected]);
  const labelPorValor = useMemo(() => {
    const map = new Map<string, string>();
    for (const o of todas) map.set(o.value, o.label);
    return map;
  }, [todas]);

  const filtradas = useMemo(
    () => filterItemsBySelectSearch(todas, query, (o) => o.label),
    [todas, query]
  );

  useLayoutEffect(() => {
    if (!open || disabled) return;
    function onWin() {
      const pos = measureTriggerPos(rootRef.current);
      if (pos) setPanelPos(pos);
    }
    window.addEventListener("resize", onWin);
    window.addEventListener("scroll", onWin, true);
    return () => {
      window.removeEventListener("resize", onWin);
      window.removeEventListener("scroll", onWin, true);
    };
  }, [open, disabled]);

  useEffect(() => {
    if (!open || disabled) return;
    function onPointerDown(event: MouseEvent) {
      const path = event.composedPath();
      const insideRoot = rootRef.current ? path.includes(rootRef.current) : false;
      const insidePanel = panelRef.current ? path.includes(panelRef.current) : false;
      if (insideRoot || insidePanel) return;
      setOpen(false);
      setQuery("");
      setPanelPos(null);
    }
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [open, disabled]);

  function toggle(value: string) {
    if (selectedSet.has(value)) {
      onChange(selected.filter((x) => x !== value));
      return;
    }
    onChange([...selected, value]);
  }

  const label =
    selected.length === 0
      ? placeholder
      : selected.length === 1
        ? (labelPorValor.get(selected[0]!) ?? selected[0]!)
        : selected
            .map((v) => labelPorValor.get(v) ?? v)
            .join(" · ");

  const panel =
    panelOpen && panelPos ? (
      <FocusScope asChild trapped loop>
        <DismissableLayerBranch
        ref={panelRef}
        className="fixed z-[90] flex max-h-72 min-w-[8rem] flex-col overflow-hidden rounded-md border border-border bg-popover shadow-md"
        style={{
          top: panelPos.top,
          left: panelPos.left,
          width: panelPos.width,
          pointerEvents: "auto",
        }}
        role="listbox"
        aria-multiselectable="true"
        data-filtro-multiselect-panel=""
      >
        <div className={SHRINK_0_BORDER_B_P_1_CLASS}>
          <SelectSearchInput value={query} onValueChange={setQuery} autoFocus />
        </div>
        <div className={MIN_H_0_FLEX_1_OVERFLOW_Y_AUTO_P_1_CLASS}>
          {filtradas.length === 0 ? (
            <p className={PX_2_PY_15_TEXT_SM_MUTED_CLASS} role="status">
              SIN RESULTADOS
            </p>
          ) : (
            filtradas.map((item) => {
              const checked = selectedSet.has(item.value);
              return (
                <label
                  key={item.value}
                  role="option"
                  aria-selected={checked}
                  className={cn(
                    FLEX_W_FULL_CURSOR_POINTER_ITEMS_CENTER_GAP_2_ROUNDED_PX_2_PY_15_CLASS,
                    checked && "bg-muted"
                  )}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggle(item.value)}
                    className={CHECKBOX_H4_SHRINK_0_CURSOR_ACCENT_PRIMARY_CLASS}
                    aria-label={item.label}
                  />
                  <span className={MIN_W_0_FLEX_1_TRUNCATE_CLASS}>{item.label}</span>
                </label>
              );
            })
          )}
        </div>
        </DismissableLayerBranch>
      </FocusScope>
    ) : null;

  return (
    <div className="relative" ref={rootRef}>
      <button
        type="button"
        onClick={() => {
          if (disabled) return;
          if (open) {
            setOpen(false);
            setQuery("");
            setPanelPos(null);
            return;
          }
          const pos = measureTriggerPos(rootRef.current);
          if (!pos) return;
          setPanelPos(pos);
          setOpen(true);
        }}
        className={cn(
          SELECT_TRIGGER_FILTER_CLASS,
          FLEX_W_FULL_ITEMS_CENTER_JUSTIFY_BETWEEN_GAP_2_TEXT_LEFT_SEMIBOLD_CLASS,
          disabled && CURSOR_NOT_ALLOWED_OPACITY_50_CLASS
        )}
        aria-expanded={panelOpen}
        aria-haspopup="listbox"
        data-placeholder={selected.length === 0 ? "" : undefined}
        aria-label={`${ariaLabel} (selección múltiple)`}
        disabled={disabled}
      >
        <span className="truncate">{label}</span>
        <ChevronDown className="h-4 w-4 shrink-0 opacity-50" aria-hidden />
      </button>
      {panel && typeof document !== "undefined" ? createPortal(panel, document.body) : null}
    </div>
  );
}
