"use client";

import { useMemo } from "react";
import AppModal from "@/components/shared/AppModal";
import ModalMicroLabel from "@/components/shared/ModalMicroLabel";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { CompetenciaParaCliente } from "@/services/competencia.service";
import type { DatoVinculoCompetenciaCliente } from "@/services/competenciaVinculo.service";
import {
  FLEX_COL_GAP_2_CLASS,
  INPUT_FILTRO_W_FULL_CLASS,
  TEXT_SM_MUTED_CLASS,
} from "@/lib/ui-classes";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  competencias: CompetenciaParaCliente[];
  idsEnLista: Set<string>;
  vinculosPorCompetencia: Record<string, DatoVinculoCompetenciaCliente>;
  onSeleccionar: (competenciaId: string) => void;
}

export default function AgregarProveedorUrlCompetenciaModal({
  open,
  onOpenChange,
  competencias,
  idsEnLista,
  vinculosPorCompetencia,
  onSeleccionar,
}: Props) {
  const competidoresDisponibles = useMemo(
    () =>
      competencias.filter((c) => {
        if (idsEnLista.has(c.id)) return false;
        const v = vinculosPorCompetencia[c.id];
        if (v?.urlBloqueadaPorPxSugerido) return false;
        if ((v?.urlProducto ?? "").trim() !== "") return false;
        return true;
      }),
    [competencias, idsEnLista, vinculosPorCompetencia],
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <AppModal
        size="md"
        title="Agregar Proveedor"
        actions={
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
        }
      >
        <div className={FLEX_COL_GAP_2_CLASS}>
          <ModalMicroLabel>PROVEEDOR</ModalMicroLabel>
          {competidoresDisponibles.length === 0 ? (
            <p className={TEXT_SM_MUTED_CLASS}>No hay más proveedores para agregar.</p>
          ) : (
            <Select
              onValueChange={(id) => {
                onSeleccionar(id);
                onOpenChange(false);
              }}
            >
              <SelectTrigger
                id="px-competencia-agregar-proveedor"
                className={INPUT_FILTRO_W_FULL_CLASS}
                aria-label="PROVEEDOR"
              >
                <SelectValue placeholder="PROVEEDOR" />
              </SelectTrigger>
              <SelectContent position="popper" side="bottom" align="start" className="select-content-filtro">
                {competidoresDisponibles.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.nombre}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </div>
      </AppModal>
    </Dialog>
  );
}
