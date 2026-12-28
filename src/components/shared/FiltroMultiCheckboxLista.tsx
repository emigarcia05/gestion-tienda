"use client";

import { ChevronDown } from "lucide-react";
import { SELECT_TRIGGER_FILTER_CLASS } from "@/components/FilterBar";
import SelectSearchInput from "@/components/shared/SelectSearchInput";
import { cn } from "@/lib/utils";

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
          "flex w-full items-center justify-between gap-2 text-left font-semibold"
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
          <div className="shrink-0 border-b border-border p-1">
            <SelectSearchInput value={query} onValueChange={onQueryChange} autoFocus />
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto p-1">
            {opciones.length === 0 ? (
              <p className="px-2 py-1.5 text-sm text-muted-foreground" role="status">
                SIN RESULTADOS
              </p>
            ) : (
              opciones.map((opcion) => (
                <label
                  key={opcion.key}
                  role="option"
                  aria-selected={opcion.selected}
                  className={cn(
                    "flex w-full cursor-pointer items-center gap-2 rounded px-2 py-1.5 text-sm font-medium hover:bg-muted",
                    opcion.selected && "bg-muted"
                  )}
                >
                  <input
                    type="checkbox"
                    checked={opcion.selected}
                    onChange={opcion.onToggle}
                    className="h-4 w-4 shrink-0 cursor-pointer accent-primary"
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
