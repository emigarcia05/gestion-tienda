"use client";

import { Dialog } from "@/components/ui/dialog";
import AppModal from "@/components/shared/AppModal";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import FiltroMultiSelect from "@/components/shared/FiltroMultiSelect";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type {
  CalidadAnalisisCat,
  PresentacionAnalisisCat,
  RubroAnalisisCat,
  SubrubroAnalisisCat,
} from "@/services/analisisCatFamilias.service";

interface Props {
  open: boolean;
  titulo?: string;
  onOpenChange: (open: boolean) => void;
  rubros: RubroAnalisisCat[];
  subrubros: SubrubroAnalisisCat[];
  calidades: CalidadAnalisisCat[];
  rubroId: string;
  subrubroId: string;
  calidadId: string;
  cargandoRubros: boolean;
  cargandoSubrubros: boolean;
  pending: boolean;
  onElegirRubro: (id: string) => void;
  onElegirSubrubro: (id: string) => void;
  onElegirCalidad: (id: string) => void;
  /** Solo EDITAR COMBINACIÓN de Comp. Para Compra. */
  mostrarPresentaciones?: boolean;
  presentaciones?: PresentacionAnalisisCat[];
  presentacionIds?: string[];
  onElegirPresentaciones?: (ids: string[]) => void;
  onGuardar: () => void;
}

export default function NuevaCombinacionAnalisisCatModal({
  open,
  titulo = "NUEVA COMBINACIÓN",
  onOpenChange,
  rubros,
  subrubros,
  calidades,
  rubroId,
  subrubroId,
  calidadId,
  cargandoRubros,
  cargandoSubrubros,
  pending,
  onElegirRubro,
  onElegirSubrubro,
  onElegirCalidad,
  mostrarPresentaciones = false,
  presentaciones = [],
  presentacionIds = [],
  onElegirPresentaciones,
  onGuardar,
}: Props) {
  const listo = rubroId !== "" && subrubroId !== "" && calidadId !== "";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <AppModal
        title={titulo}
        size="md"
        actions={
          <>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={pending}>
              Volver
            </Button>
            <Button type="button" disabled={!listo || pending} onClick={onGuardar}>
              Guardar
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-3">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="analisis-cat-combo-rubro">RUBRO</Label>
            <Select
              value={rubroId || undefined}
              onValueChange={onElegirRubro}
              disabled={cargandoRubros || pending}
            >
              <SelectTrigger id="analisis-cat-combo-rubro" className="input-filtro-unificado w-full">
                <SelectValue placeholder={cargandoRubros ? "Cargando rubros…" : "RUBRO"} />
              </SelectTrigger>
              <SelectContent position="popper" side="bottom" align="start">
                {rubros.map((rubro) => (
                  <SelectItem key={rubro.id} value={rubro.id}>
                    {rubro.nombre}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="analisis-cat-combo-subrubro">SUBRUBRO</Label>
            <Select
              value={subrubroId || undefined}
              onValueChange={onElegirSubrubro}
              disabled={rubroId === "" || cargandoSubrubros || pending}
            >
              <SelectTrigger id="analisis-cat-combo-subrubro" className="input-filtro-unificado w-full">
                <SelectValue placeholder={cargandoSubrubros ? "Cargando subrubros…" : "SUBRUBRO"} />
              </SelectTrigger>
              <SelectContent position="popper" side="bottom" align="start">
                {subrubros.map((sub) => (
                  <SelectItem key={sub.id} value={sub.id}>
                    {sub.nombre}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="analisis-cat-combo-calidad">CALIDAD</Label>
            <Select
              value={calidadId || undefined}
              onValueChange={onElegirCalidad}
              disabled={subrubroId === "" || pending}
            >
              <SelectTrigger id="analisis-cat-combo-calidad" className="input-filtro-unificado w-full">
                <SelectValue placeholder="CALIDAD" />
              </SelectTrigger>
              <SelectContent position="popper" side="bottom" align="start">
                {calidades.map((calidad) => (
                  <SelectItem key={calidad.id} value={calidad.id}>
                    {calidad.nombre}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {mostrarPresentaciones ? (
            <div className="flex flex-col gap-1.5">
              <Label>PRESENTACIÓN</Label>
              <FiltroMultiSelect
                opciones={presentaciones.map((presentacion) => ({
                  value: presentacion.id,
                  label: presentacion.texto,
                }))}
                selected={presentacionIds}
                onChange={(ids) => onElegirPresentaciones?.(ids)}
                placeholder="PRESENTACIÓN"
                ariaLabel="PRESENTACIÓN"
                disabled={pending}
              />
            </div>
          ) : null}
        </div>
      </AppModal>
    </Dialog>
  );
}
