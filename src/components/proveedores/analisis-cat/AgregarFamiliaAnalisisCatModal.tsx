"use client";

import { useState } from "react";
import { Dialog } from "@/components/ui/dialog";
import AppModal from "@/components/shared/AppModal";
import FiltroBusquedaInput from "@/components/shared/FiltroBusquedaInput";
import { Button } from "@/components/ui/button";
import { matchByMultiTerm } from "@/lib/busqueda";
import { useFiltrosConBusqueda } from "@/lib/hooks/useFiltrosConBusqueda";

interface FamiliaOpcion {
  id: string;
  familiaNombre: string;
}

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  rubroNombre: string;
  subrubroNombre: string;
  familias: FamiliaOpcion[];
  cargando: boolean;
  pendingId: string | null;
  onElegir: (familiaId: string) => void;
}

export default function AgregarFamiliaAnalisisCatModal({
  open,
  onOpenChange,
  rubroNombre,
  subrubroNombre,
  familias,
  cargando,
  pendingId,
  onElegir,
}: Props) {
  const tituloComparacion = [rubroNombre, subrubroNombre].filter((parte) => parte.trim()).join(" · ");
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <AppModal
        title="Agregar familia"
        size="lg"
        bodyClassName="flex flex-col min-h-0 max-h-[min(28rem,62vh)]"
        scrollBody={false}
        actions={
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Volver
          </Button>
        }
      >
        <div className="flex min-h-0 flex-1 flex-col">
          <p className="px-1 pb-2 text-center text-sm font-semibold uppercase tracking-wide text-foreground">
            {tituloComparacion}
          </p>
          {open ? (
            <ListaFamiliasModal
              familias={familias}
              cargando={cargando}
              pendingId={pendingId}
              tituloComparacion={tituloComparacion}
              onElegir={onElegir}
            />
          ) : null}
        </div>
      </AppModal>
    </Dialog>
  );
}

function ListaFamiliasModal({
  familias,
  cargando,
  pendingId,
  tituloComparacion,
  onElegir,
}: {
  familias: FamiliaOpcion[];
  cargando: boolean;
  pendingId: string | null;
  tituloComparacion: string;
  onElegir: (familiaId: string) => void;
}) {
  const [consulta, setConsulta] = useState("");
  const { q, handleQChange, isDebouncing, ref } = useFiltrosConBusqueda({
    qActual: "",
    debounceMs: 300,
    onDebouncedSearch: setConsulta,
  });
  const visibles = familias.filter((familia) =>
    matchByMultiTerm([familia.familiaNombre], consulta),
  );

  return (
    <>
      <div className="shrink-0 pb-2">
        <FiltroBusquedaInput
          id="analisis-cat-buscar-familia"
          placeholder="DESCRIPCION..."
          value={q}
          onChange={handleQChange}
          isDebouncing={isDebouncing}
          inputRef={ref}
        />
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto">
        {cargando ? (
          <p className="px-1 py-4 text-sm text-muted-foreground">Cargando familias…</p>
        ) : familias.length === 0 ? (
          <p className="px-1 py-4 text-sm text-muted-foreground">
            No hay familias de {tituloComparacion} sin calidad.
          </p>
        ) : visibles.length === 0 ? (
          <p className="px-1 py-4 text-sm text-muted-foreground">
            Ninguna familia coincide con la descripción.
          </p>
        ) : (
          <ul className="flex flex-col">
            {visibles.map((familia) => (
              <li key={familia.id} className="border-b border-border">
                <Button
                  type="button"
                  variant="ghost"
                  className="h-auto w-full justify-start rounded-none px-2 py-2 font-normal"
                  disabled={pendingId != null}
                  onClick={() => onElegir(familia.id)}
                >
                  {familia.familiaNombre}
                </Button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
