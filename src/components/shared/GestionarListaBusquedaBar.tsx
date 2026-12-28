"use client";

import { Plus, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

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
    <div className="flex items-center gap-2">
      <div className="relative min-w-0 flex-1">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-primary" />
        <Input
          value={value}
          onChange={(e) => onValueChange(e.target.value)}
          placeholder={placeholder}
          className="h-10 pl-9"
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
