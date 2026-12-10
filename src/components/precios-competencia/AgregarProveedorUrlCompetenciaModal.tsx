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
        <div className="flex flex-col gap-2">
          <ModalMicroLabel>PROVEEDOR</ModalMicroLabel>
          {competidoresDisponibles.length === 0 ? (
            <p className="text-sm text-muted-foreground">No hay más proveedores para agregar.</p>
          ) : (
            <Select
              onValueChange={(id) => {
                onSeleccionar(id);
                onOpenChange(false);
              }}
            >
              <SelectTrigger
                id="px-competencia-agregar-proveedor"
                className="input-filtro-unificado w-full"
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
