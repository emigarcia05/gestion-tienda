"use client";

import { Plus, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

import {
  FLEX_ITEMS_CENTER_GAP_2_CLASS,
  H_10_PL_9_CLASS,
  SEARCH_ICON_ABS_LEFT_3_CLASS,
  RELATIVE_MIN_W_0_FLEX_1_CLASS,
} from "@/lib/ui-classes";

interface Props {
  value: string;
  onValueChange: (value: string) => void;
  placeholder: string;
  searchAriaLabel: string;
  mostrarAgregar?: boolean;
  addAriaLabel?: string;
  addDisabled?: boolean;
  addTitle?: string;
  onAgregar?: () => void;
}

/** Buscador + `+` de los catálogos GESTIONAR. */
export default function GestionarListaBusquedaBar({
  value,
  onValueChange,
  placeholder,
  searchAriaLabel,
  mostrarAgregar = false,
  addAriaLabel,
  addDisabled,
  addTitle,
  onAgregar,
}: Props) {
  return (
    <div className={FLEX_ITEMS_CENTER_GAP_2_CLASS}>
      <div className={RELATIVE_MIN_W_0_FLEX_1_CLASS}>
        <Search className={SEARCH_ICON_ABS_LEFT_3_CLASS} />
        <Input
          value={value}
          onChange={(e) => onValueChange(e.target.value)}
          placeholder={placeholder}
          className={H_10_PL_9_CLASS}
          aria-label={searchAriaLabel}
        />
      </div>
      {mostrarAgregar ? (
        <Button
          type="button"
          variant="default"
          size="icon"
          className="h-10 w-10 shrink-0"
          aria-label={addAriaLabel}
          disabled={addDisabled}
          title={addTitle}
          onClick={onAgregar}
        >
          <Plus className="h-5 w-5" />
        </Button>
      ) : null}
    </div>
  );
}
