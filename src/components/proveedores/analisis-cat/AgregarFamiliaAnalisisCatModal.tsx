"use client";

import { useState } from "react";
import { Dialog } from "@/components/ui/dialog";
import AppModal from "@/components/shared/AppModal";
import FiltroBusquedaInput from "@/components/shared/FiltroBusquedaInput";
import { Button } from "@/components/ui/button";
import { matchByMultiTerm } from "@/lib/busqueda";
import { useFiltrosConBusqueda } from "@/lib/hooks/useFiltrosConBusqueda";
import {
  BORDER_B_BORDER_CLASS,
  FLEX_COL_CLASS,
  FLEX_COL_MIN_H_0_MAX_H_MIN_28REM_62VH_CLASS,
  FLEX_MIN_H_0_FLEX_1_COL_CLASS,
  MIN_H_0_FLEX_1_OVERFLOW_Y_AUTO_CLASS,
  PX_1_PB_2_TEXT_CENTER_SM_SEMIBOLD_UPPER_TRACKING_CLASS,
  PX_1_PY_4_TEXT_SM_MUTED_CLASS,
  SHRINK_0_PB_2_CLASS,
} from "@/lib/ui-classes";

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
        bodyClassName={FLEX_COL_MIN_H_0_MAX_H_MIN_28REM_62VH_CLASS}
        scrollBody={false}
        actions={
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Volver
          </Button>
        }
      >
        <div className={FLEX_MIN_H_0_FLEX_1_COL_CLASS}>
          <p className={PX_1_PB_2_TEXT_CENTER_SM_SEMIBOLD_UPPER_TRACKING_CLASS}>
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
      <div className={SHRINK_0_PB_2_CLASS}>
        <FiltroBusquedaInput
          id="analisis-cat-buscar-familia"
          placeholder="DESCRIPCION..."
          value={q}
          onChange={handleQChange}
          isDebouncing={isDebouncing}
          inputRef={ref}
        />
      </div>
      <div className={MIN_H_0_FLEX_1_OVERFLOW_Y_AUTO_CLASS}>
        {cargando ? (
          <p className={PX_1_PY_4_TEXT_SM_MUTED_CLASS}>Cargando familias…</p>
        ) : familias.length === 0 ? (
          <p className={PX_1_PY_4_TEXT_SM_MUTED_CLASS}>
            No hay familias de {tituloComparacion} sin calidad.
          </p>
        ) : visibles.length === 0 ? (
          <p className={PX_1_PY_4_TEXT_SM_MUTED_CLASS}>
            Ninguna familia coincide con la descripción.
          </p>
        ) : (
          <ul className={FLEX_COL_CLASS}>
            {visibles.map((familia) => (
              <li key={familia.id} className={BORDER_B_BORDER_CLASS}>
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
