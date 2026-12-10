"use client";

import { useEffect, useMemo, useState } from "react";
import ModalTablaConFiltros, { type ColumnaModalTabla } from "@/components/shared/ModalTablaConFiltros";
import FiltroBusquedaInput from "@/components/shared/FiltroBusquedaInput";
import { matchByMultiTerm } from "@/lib/busqueda";
import { useFiltrosConBusqueda } from "@/lib/hooks/useFiltrosConBusqueda";
import type { ReferenciaPxCompetenciaCompra } from "@/services/pxCompetenciaPage.service";

const ANCHOS_COLUMNAS = [70, 30] as const;

function fmtPxLista(valor: number): string {
  if (!(valor > 0) || Number.isNaN(valor)) return "";
  return `$${valor.toLocaleString("es-AR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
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
    });
  }, [open, setQ]);

  const filas = useMemo(
    () => items.filter((item) => matchByMultiTerm([item.descripcion], qAplicada)),
    [items, qAplicada],
  );

  const columnas: ColumnaModalTabla<ReferenciaPxCompetenciaCompra>[] = useMemo(
    () => [
      {
        key: "descripcion",
        label: "DESCRIPCION",
        render: (item) => item.descripcion,
      },
      {
        key: "pxLista",
        label: "PX LISTA",
        className: "text-right tabular-nums",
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
      selectionMode="single"
      filterContent={
        <FiltroBusquedaInput
          id="px-competencia-referencia-busqueda"
          placeholder="BUSCAR..."
          value={q}
          onChange={handleQChange}
          isDebouncing={isDebouncing}
          inputRef={ref}
        />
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
