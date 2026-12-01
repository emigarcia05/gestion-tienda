"use client";

import { ChevronDown, ChevronUp, Loader2, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import CatalogoFinderColumn from "@/components/shared/catalogo-finder/CatalogoFinderColumn";
import CatalogoFinderEmpty from "@/components/shared/catalogo-finder/CatalogoFinderEmpty";
import CatalogoFinderRow from "@/components/shared/catalogo-finder/CatalogoFinderRow";
import { ANALISIS_CAT_SELECTOR_GRID_CLASS } from "@/lib/comparacionCategoriasLayout";
import {
  CATALOGO_FINDER_ROW_SELECTED_CLASS,
  TABLE_ROW_ACTION_ICON_CLASS,
  TABLE_ROW_ICON_BUTTON_FILLED_BRAND_CLASS,
} from "@/lib/ui-classes";
import { cn } from "@/lib/utils";
import type {
  CalidadAnalisisCat,
  DireccionPrioridadFamiliaAnalisis,
  FamiliaPrioridadAnalisisCat,
  RubroAnalisisCat,
  SubrubroAnalisisCat,
} from "@/services/analisisCatFamilias.service";

interface Props {
  rubros: RubroAnalisisCat[];
  subrubros: SubrubroAnalisisCat[];
  calidades: CalidadAnalisisCat[];
  familias: FamiliaPrioridadAnalisisCat[];
  rubroId: string | null;
  subrubroId: string | null;
  calidadId: string | null;
  familiaId: string | null;
  cargandoSubrubros: boolean;
  cargandoFamilias: boolean;
  puedeEditar: boolean;
  quitarPendingId: string | null;
  moverPendingId: string | null;
  onSelectRubro: (id: string) => void;
  onSelectSubrubro: (id: string) => void;
  onSelectCalidad: (id: string) => void;
  onSelectFamilia: (id: string) => void;
  onAgregarFamilia: () => void;
  onMoverFamilia: (id: string, direccion: DireccionPrioridadFamiliaAnalisis) => void;
  onQuitarFamilia: (id: string) => void;
}

export default function AnalisisCatSelector({
  rubros,
  subrubros,
  calidades,
  familias,
  rubroId,
  subrubroId,
  calidadId,
  familiaId,
  cargandoSubrubros,
  cargandoFamilias,
  puedeEditar,
  quitarPendingId,
  moverPendingId,
  onSelectRubro,
  onSelectSubrubro,
  onSelectCalidad,
  onSelectFamilia,
  onAgregarFamilia,
  onMoverFamilia,
  onQuitarFamilia,
}: Props) {
  const gridClass = puedeEditar
    ? "grid grid-cols-[2.5rem_minmax(0,1fr)_auto] items-center gap-x-1.5"
    : "grid grid-cols-[2.5rem_minmax(0,1fr)] items-center gap-x-1.5";

  return (
    <div className={ANALISIS_CAT_SELECTOR_GRID_CLASS}>
      <CatalogoFinderColumn titulo="RUBRO" mostrarNuevo={false}>
        {rubros.length === 0 ? (
          <CatalogoFinderEmpty mensaje="No hay rubros con familias en la lista de productos." />
        ) : (
          rubros.map((rubro) => (
            <CatalogoFinderRow
              key={rubro.id}
              nombre={rubro.nombre}
              selected={rubro.id === rubroId}
              mostrarAcciones={false}
              onClick={() => onSelectRubro(rubro.id)}
            />
          ))
        )}
      </CatalogoFinderColumn>

      <CatalogoFinderColumn titulo="SUBRUBRO" mostrarNuevo={false} deshabilitada={rubroId == null}>
        {rubroId == null ? (
          <CatalogoFinderEmpty mensaje="Seleccioná un rubro para ver sus subrubros." />
        ) : cargandoSubrubros ? (
          <div className="flex items-center justify-center px-3 py-6 text-sm text-muted-foreground">
            <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden />
            Cargando subrubros…
          </div>
        ) : subrubros.length === 0 ? (
          <CatalogoFinderEmpty mensaje="Este rubro no tiene subrubros con familias en la lista." />
        ) : (
          subrubros.map((sub) => (
            <CatalogoFinderRow
              key={sub.id}
              nombre={sub.nombre}
              selected={sub.id === subrubroId}
              mostrarAcciones={false}
              onClick={() => onSelectSubrubro(sub.id)}
            />
          ))
        )}
      </CatalogoFinderColumn>

      <CatalogoFinderColumn titulo="CALIDAD" mostrarNuevo={false} deshabilitada={subrubroId == null}>
        {subrubroId == null ? (
          <CatalogoFinderEmpty mensaje="Seleccioná un subrubro para ver las calidades." />
        ) : (
          calidades.map((calidad) => (
            <CatalogoFinderRow
              key={calidad.id}
              nombre={calidad.nombre}
              selected={calidad.id === calidadId}
              mostrarAcciones={false}
              onClick={() => onSelectCalidad(calidad.id)}
            />
          ))
        )}
      </CatalogoFinderColumn>

      <CatalogoFinderColumn
        titulo="PRIORIDAD FLIA"
        mostrarNuevo={puedeEditar && calidadId != null && !cargandoFamilias}
        onNuevo={onAgregarFamilia}
        deshabilitada={calidadId == null}
      >
        {calidadId == null ? (
          <CatalogoFinderEmpty mensaje="Seleccioná una calidad para ver la prioridad de familias." />
        ) : cargandoFamilias ? (
          <div className="flex items-center justify-center px-3 py-6 text-sm text-muted-foreground">
            <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden />
            Cargando familias…
          </div>
        ) : familias.length === 0 ? (
          <CatalogoFinderEmpty mensaje="Sin familias. Usá + para agregar." />
        ) : (
          <div className="min-h-0 flex-1 overflow-y-auto">
            {familias.map((familia) => {
              const quitarPending = quitarPendingId === familia.id;
              const ocupada = quitarPending || moverPendingId != null;
              const seleccionada = familia.id === familiaId;
              return (
                <div
                  key={familia.id}
                  role="button"
                  tabIndex={0}
                  className={cn(
                    gridClass,
                    "cursor-pointer border-b px-2 py-2 text-xs",
                    seleccionada ? CATALOGO_FINDER_ROW_SELECTED_CLASS : "hover:bg-accent/50",
                  )}
                  onClick={() => onSelectFamilia(familia.id)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      onSelectFamilia(familia.id);
                    }
                  }}
                >
                  <span className="text-center font-mono tabular-nums text-muted-foreground">
                    {familia.orden}
                  </span>
                  <span className="min-w-0 truncate" title={familia.familiaNombre}>
                    {familia.familiaNombre}
                  </span>
                  {puedeEditar ? (
                    <div className="flex items-center justify-end gap-0.5">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className={cn(TABLE_ROW_ICON_BUTTON_FILLED_BRAND_CLASS, "!h-7 !w-7 !p-1")}
                        title="Subir"
                        aria-label={`Subir ${familia.familiaNombre}`}
                        disabled={ocupada || familia.orden <= 1}
                        onClick={(event) => {
                          event.stopPropagation();
                          onMoverFamilia(familia.id, "subir");
                        }}
                      >
                        <ChevronUp className={TABLE_ROW_ACTION_ICON_CLASS} aria-hidden />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className={cn(TABLE_ROW_ICON_BUTTON_FILLED_BRAND_CLASS, "!h-7 !w-7 !p-1")}
                        title="Bajar"
                        aria-label={`Bajar ${familia.familiaNombre}`}
                        disabled={ocupada || familia.orden >= familias.length}
                        onClick={(event) => {
                          event.stopPropagation();
                          onMoverFamilia(familia.id, "bajar");
                        }}
                      >
                        <ChevronDown className={TABLE_ROW_ACTION_ICON_CLASS} aria-hidden />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className={cn(TABLE_ROW_ICON_BUTTON_FILLED_BRAND_CLASS, "!h-7 !w-7 !p-1")}
                        title="Quitar"
                        aria-label={`Quitar ${familia.familiaNombre}`}
                        disabled={ocupada}
                        onClick={(event) => {
                          event.stopPropagation();
                          onQuitarFamilia(familia.id);
                        }}
                      >
                        {quitarPending ? (
                          <Loader2 className={cn(TABLE_ROW_ACTION_ICON_CLASS, "animate-spin")} aria-hidden />
                        ) : (
                          <Trash2 className={TABLE_ROW_ACTION_ICON_CLASS} aria-hidden />
                        )}
                      </Button>
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        )}
      </CatalogoFinderColumn>
    </div>
  );
}
