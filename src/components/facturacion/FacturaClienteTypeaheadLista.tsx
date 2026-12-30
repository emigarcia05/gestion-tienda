"use client";

import { Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  etiquetaClienteListado,
  nombrePintorAsociadoCliente,
  type ClienteListaItem,
} from "@/lib/envios";
import { fmtCelda, fmtPrecio } from "@/lib/format";
import {
  FACTURA_CLIENTE_TYPEAHEAD_FILA_GRID_CLASS,
  FACTURA_CLIENTE_TYPEAHEAD_FILA_GRID_EDITAR_CLASS,
  TABLE_ROW_ACTION_ICON_CLASS,
  TABLE_ROW_ICON_BUTTON_FILLED_BRAND_CLASS,
  TYPEAHEAD_LISTBOX_BODY_SCROLL_CLASS,
  TYPEAHEAD_LISTBOX_CELL_CLASS,
  TYPEAHEAD_LISTBOX_HEADER_CLASS,
  TYPEAHEAD_LISTBOX_OPTION_ACTIVE_CLASS,
  TYPEAHEAD_LISTBOX_OPTION_ROW_CLASS,
  TYPEAHEAD_LISTBOX_OPTION_ROW_CLIENTES_CLASS,
  TYPEAHEAD_LISTBOX_PANEL_CLASS,
  TYPEAHEAD_LISTBOX_PANEL_HEIGHT_CLASS,
  TYPEAHEAD_LISTBOX_PANEL_WIDER_THAN_INPUT_CLASS,
  TYPEAHEAD_LISTBOX_UL_CLASS,
  TEXT_PX3_PY3_SM_MUTED_CLASS,
} from "@/lib/ui-classes";
import { cn } from "@/lib/utils";

/** Panel CLIENTE | PINTOR | SALDO del typeahead de clientes. Crear suma Editar. */
export default function FacturaClienteTypeaheadLista({
  listboxId,
  loading,
  isDebouncing,
  items,
  highlight,
  onHighlight,
  onElegir,
  onEditar,
}: {
  listboxId: string;
  loading: boolean;
  isDebouncing: boolean;
  items: ClienteListaItem[];
  highlight: number;
  onHighlight: (index: number) => void;
  onElegir: (item: ClienteListaItem) => void;
  onEditar?: (item: ClienteListaItem) => void;
}) {
  const conEditar = onEditar != null;
  const gridClass = conEditar
    ? FACTURA_CLIENTE_TYPEAHEAD_FILA_GRID_EDITAR_CLASS
    : FACTURA_CLIENTE_TYPEAHEAD_FILA_GRID_CLASS;

  return (
    <div
      id={listboxId}
      role="listbox"
      className={cn(
        TYPEAHEAD_LISTBOX_PANEL_CLASS,
        TYPEAHEAD_LISTBOX_PANEL_HEIGHT_CLASS,
        TYPEAHEAD_LISTBOX_PANEL_WIDER_THAN_INPUT_CLASS
      )}
    >
      {loading || isDebouncing ? (
        <p className={TEXT_PX3_PY3_SM_MUTED_CLASS}>Buscando…</p>
      ) : items.length === 0 ? (
        <p className={TEXT_PX3_PY3_SM_MUTED_CLASS}>Sin resultados.</p>
      ) : (
        <div className={TYPEAHEAD_LISTBOX_BODY_SCROLL_CLASS}>
          <div
            className={cn(gridClass, TYPEAHEAD_LISTBOX_HEADER_CLASS)}
            aria-hidden
          >
            <span className={TYPEAHEAD_LISTBOX_CELL_CLASS}>CLIENTE</span>
            <span className={TYPEAHEAD_LISTBOX_CELL_CLASS}>PINTOR</span>
            <span className={TYPEAHEAD_LISTBOX_CELL_CLASS}>SALDO</span>
            {conEditar ? (
              <span className={TYPEAHEAD_LISTBOX_CELL_CLASS} />
            ) : null}
          </div>
          <ul className={cn(TYPEAHEAD_LISTBOX_UL_CLASS, "flex-none overflow-visible")}>
            {items.map((item, idx) => {
              const activo = idx === highlight;
              const nombre = etiquetaClienteListado(item);
              const pintor = conEditar
                ? (nombrePintorAsociadoCliente(item) ?? "")
                : fmtCelda(nombrePintorAsociadoCliente(item) ?? "");
              return (
                <li key={item.id} role="option" aria-selected={activo}>
                  <div
                    role="button"
                    tabIndex={-1}
                    className={cn(
                      gridClass,
                      TYPEAHEAD_LISTBOX_OPTION_ROW_CLASS,
                      TYPEAHEAD_LISTBOX_OPTION_ROW_CLIENTES_CLASS,
                      activo && TYPEAHEAD_LISTBOX_OPTION_ACTIVE_CLASS
                    )}
                    onMouseEnter={() => onHighlight(idx)}
                    onPointerDown={(e) => e.preventDefault()}
                    onClick={() => onElegir(item)}
                  >
                    <span className={cn(TYPEAHEAD_LISTBOX_CELL_CLASS, "text-foreground")}>
                      {nombre}
                    </span>
                    <span
                      className={cn(
                        TYPEAHEAD_LISTBOX_CELL_CLASS,
                        conEditar && "text-foreground"
                      )}
                    >
                      {pintor}
                    </span>
                    <span
                      className={cn(
                        TYPEAHEAD_LISTBOX_CELL_CLASS,
                        "tabular-nums text-foreground"
                      )}
                    >
                      {`$${fmtPrecio(item.saldoCuentaCorriente)}`}
                    </span>
                    {conEditar ? (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        tabIndex={-1}
                        className={cn(
                          TABLE_ROW_ICON_BUTTON_FILLED_BRAND_CLASS,
                          "justify-self-center"
                        )}
                        title="Editar"
                        aria-label={`Editar ${nombre}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          onEditar(item);
                        }}
                      >
                        <Pencil className={TABLE_ROW_ACTION_ICON_CLASS} aria-hidden />
                      </Button>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
