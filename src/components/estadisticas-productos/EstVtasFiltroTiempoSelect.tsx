"use client";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { EST_VTAS_ORDENAR_CLASS } from "@/lib/ui-classes";

/** Misma píldora que el orden MAYOR. NO ignora año y mes; SÍ los aplica. */
export default function EstVtasFiltroTiempoSelect({
  activo,
  onChange,
}: {
  activo: boolean;
  onChange: (activo: boolean) => void;
}) {
  return (
    <Select value={activo ? "si" : "no"} onValueChange={(valor) => onChange(valor === "si")}>
      <SelectTrigger
        size="sm"
        className={EST_VTAS_ORDENAR_CLASS}
        aria-label="Usar los filtros de año y mes"
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent position="popper" side="bottom" align="end" className="select-content-filtro">
        <SelectItem value="no">NO</SelectItem>
        <SelectItem value="si">SÍ</SelectItem>
      </SelectContent>
    </Select>
  );
}
