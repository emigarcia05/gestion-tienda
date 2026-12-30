"use client";

import { useEffect, useMemo, useState } from "react";
import { FiltroIndividualContainer, SELECT_TRIGGER_FILTER_CLASS } from "@/components/FilterBar";
import ModalTablaConFiltros, { type ColumnaModalTabla } from "@/components/shared/ModalTablaConFiltros";
import FiltroBusquedaInput from "@/components/shared/FiltroBusquedaInput";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { matchByMultiTerm } from "@/lib/busqueda";
import { useFiltrosConBusqueda } from "@/lib/hooks/useFiltrosConBusqueda";
import type { ReferenciaPxCompetenciaCompra } from "@/services/pxCompetenciaPage.service";

import {
  TEXT_RIGHT_TABULAR_CLASS,
  W_FULL_FLEX_NONE_CLASS,
} from "@/lib/ui-classes";

/** El modal es 50 % más ancho (`126rem`). El extra va a DESCRIPCION; prefijo y PX LISTA conservan el ancho de antes. */
const ANCHOS_COLUMNAS = [14.67, 70.66, 14.67] as const;
const FILTRO_TODOS = "todos";

function fmtPxLista(valor: number): string {
  if (!(valor > 0) || Number.isNaN(valor)) return "";
  return `$${Math.round(valor).toLocaleString("es-AR", {
    maximumFractionDigits: 0,
  })}`;
}

function etiquetaCompetidor(item: ReferenciaPxCompetenciaCompra): string {
  return item.prefijoCompetidor.trim() || item.nombreCompetidor;
}

export default function PxCompetenciaReferenciaModal({
  open,
  onOpenChange,
  items,
  onElegir,
}: {
  open: boolean;
  onOpenChange: (abierto: boolean) => void;
  items: ReferenciaPxCompetenciaCompra[];
  onElegir: (item: ReferenciaPxCompetenciaCompra) => void;
}) {
  const [qAplicada, setQAplicada] = useState("");
  const [competidorId, setCompetidorId] = useState(FILTRO_TODOS);
  const { q, setQ, ref, handleQChange, isDebouncing } = useFiltrosConBusqueda({
    qActual: "",
    debounceMs: 300,
    onDebouncedSearch: setQAplicada,
  });

  useEffect(() => {
    if (!open) return;
    queueMicrotask(() => {
      setQ("");
      setQAplicada("");
      setCompetidorId(FILTRO_TODOS);
    });
  }, [open, setQ]);

  const competidores = useMemo(() => {
    const vistos = new Map<string, string>();
    for (const item of items) {
      if (vistos.has(item.competenciaId)) continue;
      vistos.set(item.competenciaId, etiquetaCompetidor(item));
    }
    return [...vistos.entries()]
      .map(([id, etiqueta]) => ({ id, etiqueta }))
      .sort((a, b) => a.etiqueta.localeCompare(b.etiqueta, "es"));
  }, [items]);

  const filas = useMemo(
    () =>
      items.filter((item) => {
        if (competidorId !== FILTRO_TODOS && item.competenciaId !== competidorId) return false;
        return matchByMultiTerm([item.descripcion, item.prefijoCompetidor], qAplicada);
      }),
    [items, qAplicada, competidorId],
  );

  const columnas: ColumnaModalTabla<ReferenciaPxCompetenciaCompra>[] = useMemo(
    () => [
      {
        key: "prefijo",
        label: "COMP.",
        render: (item) => item.prefijoCompetidor,
      },
      {
        key: "descripcion",
        label: "DESCRIPCION",
        render: (item) => item.descripcion,
      },
      {
        key: "pxLista",
        label: "PX LISTA",
        className: TEXT_RIGHT_TABULAR_CLASS,
        render: (item) => fmtPxLista(item.pxLista),
      },
    ],
    [],
  );

  return (
    <ModalTablaConFiltros
      open={open}
      onClose={() => onOpenChange(false)}
      title="PX COMPETENCIA"
      contentClassName="max-w-[126rem]"
      selectionMode="single"
      filterContent={
        <>
          <FiltroIndividualContainer
            className={W_FULL_FLEX_NONE_CLASS}
            activo={competidorId !== FILTRO_TODOS}
            onLimpiar={() => setCompetidorId(FILTRO_TODOS)}
          >
            <Select value={competidorId} onValueChange={setCompetidorId}>
              <SelectTrigger
                id="px-competencia-referencia-competidor"
                className={SELECT_TRIGGER_FILTER_CLASS}
                aria-label="COMPETIDOR"
              >
                <SelectValue placeholder="COMPETIDOR" />
              </SelectTrigger>
              <SelectContent position="popper" side="bottom" align="start" className="select-content-filtro">
                <SelectItem value={FILTRO_TODOS}>TODOS</SelectItem>
                {competidores.map((competidor) => (
                  <SelectItem key={competidor.id} value={competidor.id}>
                    {competidor.etiqueta}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FiltroIndividualContainer>
          <FiltroBusquedaInput
            id="px-competencia-referencia-busqueda"
            placeholder="BUSCAR..."
            value={q}
            onChange={handleQChange}
            isDebouncing={isDebouncing}
            inputRef={ref}
          />
        </>
      }
      columns={columnas}
      rows={filas}
      count={filas.length}
      tableColumnWidthsPct={ANCHOS_COLUMNAS}
      emptyMessage="Sin ítems en Px Competencia"
      getRowId={(item) => item.id}
      onRowClick={(item) => {
        onElegir(item);
        onOpenChange(false);
      }}
    />
  );
}
