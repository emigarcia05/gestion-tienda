"use client";

import type { RefObject } from "react";
import { CalendarDays } from "lucide-react";
import ModalMicroLabel from "@/components/shared/ModalMicroLabel";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  formatIsoYmdDdMmYyyyArgentina,
  maskDigitsToDdMmYyyyDisplay,
} from "@/lib/fechaArgentina";
import { abrirSelectorFechaNativo } from "@/lib/selectorFechaNativo";
import { cn } from "@/lib/utils";

/** Campo FECHA ACREDITACIÓN: máscara dd/mm/aaaa + calendario nativo. */
export default function FacturaFechaAcreditacionCampo({
  value,
  onValueChange,
  disabled,
  hiddenInputRef,
  pickerIso,
}: {
  value: string;
  onValueChange: (next: string) => void;
  disabled: boolean;
  hiddenInputRef: RefObject<HTMLInputElement | null>;
  pickerIso: string;
}) {
  return (
    <label className="flex w-[10.5rem] shrink-0 flex-col gap-1">
      <ModalMicroLabel>FECHA ACREDITACIÓN</ModalMicroLabel>
      <div className="relative w-full">
        <Input
          type="text"
          inputMode="numeric"
          autoComplete="off"
          placeholder="dd/mm/aaaa"
          value={value}
          onChange={(e) =>
            onValueChange(maskDigitsToDdMmYyyyDisplay(e.target.value))
          }
          onDoubleClick={(e) => {
            e.preventDefault();
            abrirSelectorFechaNativo(hiddenInputRef.current);
          }}
          disabled={disabled}
          className="h-9 pr-10 tabular-nums"
          aria-label="Fecha de acreditación (dd/mm/aaaa). Ícono de calendario o doble clic para calendario."
          title="Ícono de calendario o doble clic para abrir el calendario"
        />
        <Button
          type="button"
          variant="ghost"
          size="icon"
          disabled={disabled}
          className={cn(
            "absolute right-0 top-0 h-9 w-9 shrink-0 rounded-r-md text-muted-foreground hover:bg-muted hover:text-foreground"
          )}
          onClick={(e) => {
            e.preventDefault();
            abrirSelectorFechaNativo(hiddenInputRef.current);
          }}
          aria-label="Abrir calendario para fecha de acreditación"
          title="Abrir calendario"
        >
          <CalendarDays className="h-4 w-4 shrink-0" aria-hidden />
        </Button>
      </div>
      <input
        ref={hiddenInputRef}
        type="date"
        tabIndex={-1}
        aria-hidden
        className="sr-only"
        value={pickerIso}
        onChange={(e) => {
          const v = e.target.value;
          if (v) onValueChange(formatIsoYmdDdMmYyyyArgentina(v));
        }}
      />
    </label>
  );
}
