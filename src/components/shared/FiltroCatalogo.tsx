"use client";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  FiltroIndividualContainer,
  FILTER_SELECT_WRAPPER_CLASS,
} from "@/components/FilterBar";
import { FILTRO_CATALOGO_SIN } from "@/lib/filtroCatalogoProducto";

interface Props {
  id: string;
  placeholder: string;
  etiquetaSin: string;
  value: string;
  opciones: string[];
  disabled?: boolean;
  onChange: (value: string) => void;
}

/** Select de catálogo de producto con opción SIN … (Lista Productos y Control Stock). */
export default function FiltroCatalogo({
  id,
  placeholder,
  etiquetaSin,
  value,
  opciones,
  disabled = false,
  onChange,
}: Props) {
  return (
    <FiltroIndividualContainer
      className={FILTER_SELECT_WRAPPER_CLASS}
      activo={Boolean(value)}
      onLimpiar={() => onChange("")}
    >
      <Select value={value ?? ""} onValueChange={onChange} disabled={disabled}>
        <SelectTrigger id={id} className="input-filtro-unificado">
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent
          position="popper"
          side="bottom"
          align="start"
          className="select-content-filtro"
        >
          <SelectItem value={FILTRO_CATALOGO_SIN}>{etiquetaSin}</SelectItem>
          {opciones
            .filter((opcion) => opcion !== FILTRO_CATALOGO_SIN)
            .map((opcion) => (
              <SelectItem key={opcion} value={opcion}>
                {opcion}
              </SelectItem>
            ))}
        </SelectContent>
      </Select>
    </FiltroIndividualContainer>
  );
}
