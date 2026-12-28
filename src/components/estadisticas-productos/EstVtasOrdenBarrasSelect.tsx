"use client";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  ORDENES_BARRAS_VTAS,
  type OrdenBarrasVtas,
} from "@/lib/estVtasOrdenBarras";
import { EST_VTAS_ORDENAR_CLASS } from "@/lib/ui-classes";

/** Píldora MAYOR / MENOR / ABC de los gráficos 1 y 2. */
export default function EstVtasOrdenBarrasSelect({
  orden,
  onOrdenChange,
}: {
  orden: OrdenBarrasVtas;
  onOrdenChange: (orden: OrdenBarrasVtas) => void;
}) {
  return (
    <Select
      value={orden}
      onValueChange={(valor) => {
        const siguiente = ORDENES_BARRAS_VTAS.find((item) => item.id === valor);
        if (siguiente) onOrdenChange(siguiente.id);
      }}
    >
      <SelectTrigger size="sm" className={EST_VTAS_ORDENAR_CLASS} aria-label="Orden de las barras">
        <SelectValue />
      </SelectTrigger>
      <SelectContent position="popper" side="bottom" align="start" className="select-content-filtro">
        {ORDENES_BARRAS_VTAS.map((item) => (
          <SelectItem key={item.id} value={item.id}>
            {item.etiqueta}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
