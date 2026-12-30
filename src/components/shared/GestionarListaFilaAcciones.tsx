"use client";

import { Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  LIST_ROW_ICON_BTN_CLASS,
  ML_AUTO_FLEX_SHRINK_0_ITEMS_CENTER_JUSTIFY_END_GAP_15_CLASS,
} from "@/lib/ui-classes";

interface Props {
  etiqueta: string;
  disabled?: boolean;
  disabledEditar?: boolean;
  onEditar: () => void;
  onEliminar: () => void;
}

/** Lápiz y tacho de una fila de catálogo GESTIONAR. */
export default function GestionarListaFilaAcciones({
  etiqueta,
  disabled,
  disabledEditar,
  onEditar,
  onEliminar,
}: Props) {
  return (
    <div className={ML_AUTO_FLEX_SHRINK_0_ITEMS_CENTER_JUSTIFY_END_GAP_15_CLASS}>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className={LIST_ROW_ICON_BTN_CLASS}
        aria-label={`Editar ${etiqueta}`}
        disabled={disabledEditar ?? disabled}
        onClick={onEditar}
      >
        <Pencil className="h-4 w-4" />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className={LIST_ROW_ICON_BTN_CLASS}
        aria-label={`Eliminar ${etiqueta}`}
        disabled={disabled}
        onClick={onEliminar}
      >
        <Trash2 className="h-4 w-4" />
      </Button>
    </div>
  );
}
