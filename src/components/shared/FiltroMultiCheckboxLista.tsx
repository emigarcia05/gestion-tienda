"use client";

import { ChevronDown } from "lucide-react";
import { SELECT_TRIGGER_FILTER_CLASS } from "@/components/FilterBar";
import SelectSearchInput from "@/components/shared/SelectSearchInput";
import { cn } from "@/lib/utils";

import {
  FLEX_W_FULL_CURSOR_POINTER_ITEMS_CENTER_GAP_2_ROUNDED_PX_2_PY_15_CLASS,
  MIN_H_0_FLEX_1_OVERFLOW_Y_AUTO_P_1_CLASS,
  PX_2_PY_15_TEXT_SM_MUTED_CLASS,
  SHRINK_0_BORDER_B_P_1_CLASS,
  FLEX_W_FULL_ITEMS_CENTER_JUSTIFY_BETWEEN_GAP_2_TEXT_LEFT_SEMIBOLD_CLASS,
  CHECKBOX_H4_SHRINK_0_CURSOR_ACCENT_PRIMARY_CLASS,
} from "@/lib/ui-classes";

export type FiltroMultiCheckboxOpcion = {
  key: string;
  selected: boolean;
  onToggle: () => void;
  ariaLabel: string;
  label: string;
};

/** Multi de año/mes a mano: trigger de filtro + panel con buscador y checkboxes. */
export default function FiltroMultiCheckboxLista({
  abierto,
  onTriggerClick,
  query,
  onQueryChange,
  etiquetaTrigger,
  ariaLabel,
  opciones,
  etiquetaMuted = false,
}: {
  abierto: boolean;
  onTriggerClick: () => void;
  query: string;
  onQueryChange: (query: string) => void;
  etiquetaTrigger: string;
  ariaLabel: string;
  opciones: readonly FiltroMultiCheckboxOpcion[];
  etiquetaMuted?: boolean;
}) {
  return (
    <>
      <button
        type="button"
        onClick={onTriggerClick}
        className={cn(
          SELECT_TRIGGER_FILTER_CLASS,
          FLEX_W_FULL_ITEMS_CENTER_JUSTIFY_BETWEEN_GAP_2_TEXT_LEFT_SEMIBOLD_CLASS
        )}
        aria-expanded={abierto}
        aria-haspopup="listbox"
        aria-label={ariaLabel}
      >
        <span className={cn("truncate", etiquetaMuted && "text-muted-foreground")}>
          {etiquetaTrigger}
        </span>
        <ChevronDown className="h-4 w-4 shrink-0 opacity-50" aria-hidden />
      </button>
      {abierto ? (
        <div
          className="absolute top-full left-0 z-50 mt-1 flex max-h-72 min-w-full flex-col overflow-hidden rounded-md border border-border bg-popover shadow-md"
          role="listbox"
          aria-multiselectable="true"
        >
          <div className={SHRINK_0_BORDER_B_P_1_CLASS}>
            <SelectSearchInput value={query} onValueChange={onQueryChange} autoFocus />
          </div>
          <div className={MIN_H_0_FLEX_1_OVERFLOW_Y_AUTO_P_1_CLASS}>
            {opciones.length === 0 ? (
              <p className={PX_2_PY_15_TEXT_SM_MUTED_CLASS} role="status">
                SIN RESULTADOS
              </p>
            ) : (
              opciones.map((opcion) => (
                <label
                  key={opcion.key}
                  role="option"
                  aria-selected={opcion.selected}
                  className={cn(
                    FLEX_W_FULL_CURSOR_POINTER_ITEMS_CENTER_GAP_2_ROUNDED_PX_2_PY_15_CLASS,
                    opcion.selected && "bg-muted"
                  )}
                >
                  <input
                    type="checkbox"
                    checked={opcion.selected}
                    onChange={opcion.onToggle}
                    className={CHECKBOX_H4_SHRINK_0_CURSOR_ACCENT_PRIMARY_CLASS}
                    aria-label={opcion.ariaLabel}
                  />
                  <span>{opcion.label}</span>
                </label>
              ))
            )}
          </div>
        </div>
      ) : null}
    </>
  );
}
