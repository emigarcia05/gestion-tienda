"use client";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { INPUT_FILTRO_W_FULL_CLASS } from "@/lib/ui-classes";

export type DiscriminaIvaRespuesta = "none" | "si" | "no";

interface Props {
  value: DiscriminaIvaRespuesta;
  onValueChange: (value: DiscriminaIvaRespuesta) => void;
  disabled?: boolean;
  ariaLabel: string;
}

function esDiscriminaIvaRespuesta(valor: string): valor is DiscriminaIvaRespuesta {
  return valor === "none" || valor === "si" || valor === "no";
}

/** Select SI / NO cuando el gasto tiene política IVA «pregunta». */
export default function SelectDiscriminaIva({
  value,
  onValueChange,
  disabled,
  ariaLabel,
}: Props) {
  return (
    <Select
      value={value}
      onValueChange={(v) => {
        if (esDiscriminaIvaRespuesta(v)) onValueChange(v);
      }}
      disabled={disabled}
    >
      <SelectTrigger className={INPUT_FILTRO_W_FULL_CLASS} aria-label={ariaLabel}>
        <SelectValue placeholder="SELECCIONAR" />
      </SelectTrigger>
      <SelectContent position="popper" side="bottom" align="start" className="select-content-filtro">
        <SelectItem value="none">SELECCIONAR</SelectItem>
        <SelectItem value="si">SI</SelectItem>
        <SelectItem value="no">NO</SelectItem>
      </SelectContent>
    </Select>
  );
}
