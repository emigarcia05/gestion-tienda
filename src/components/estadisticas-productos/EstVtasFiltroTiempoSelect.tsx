"use client";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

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
        className="est-vtas-ordenar gap-1 [&_svg]:size-3 [&_svg]:opacity-70"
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
