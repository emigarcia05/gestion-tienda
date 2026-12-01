"use client";

import { useCallback, useMemo, useState } from "react";
import { ChevronDown, ChevronUp, Loader2, Plus, Trash2 } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  EmptyTableRow,
} from "@/components/ui/table";
import ClassicFilteredTableLayout from "@/components/shared/ClassicFilteredTableLayout";
import FiltroBusquedaInput from "@/components/shared/FiltroBusquedaInput";
import ToolbarActionButton from "@/components/shared/ToolbarActionButton";
import AgregarFamiliaAnalisisCatModal from "@/components/proveedores/analisis-cat/AgregarFamiliaAnalisisCatModal";
import NuevaCombinacionAnalisisCatModal from "@/components/proveedores/analisis-cat/NuevaCombinacionAnalisisCatModal";
import {
  asignarFamiliaCalidadAction,
  crearCombinacionAnalisisCatAction,
  listarCombinacionesAnalisisCatAction,
  listarFamiliasDisponiblesAnalisisCatAction,
  listarFamiliasPrioridadAnalisisCatAction,
  listarRubrosParaCombinacionAction,
  listarSubrubrosParaCombinacionAction,
  moverFamiliaCalidadAction,
  quitarCombinacionAnalisisCatAction,
  quitarFamiliaCalidadAction,
} from "@/actions/analisisCatFamilias";
import { matchByMultiTerm } from "@/lib/busqueda";
import {
  ANALISIS_CAT_PANEL_CLASS,
  ANALISIS_CAT_STACK_CLASS,
  COMP_CATEGORIAS_CONTENT_WIDTH,
  COMP_CATEGORIAS_PAGE_CONTENT_CLASS,
} from "@/lib/comparacionCategoriasLayout";
import { useFiltrosConBusqueda } from "@/lib/hooks/useFiltrosConBusqueda";
import { PERMISOS, puede, type Rol } from "@/lib/permisos";
import {
  CATALOGO_FINDER_COLUMN_HEADER_COMPACT_CLASS,
  CATALOGO_FINDER_COLUMN_HEADER_TITLE_CLASS,
  CATALOGO_FINDER_COLUMN_NOVO_BUTTON_COMPACT_CLASS,
  CATALOGO_FINDER_ROW_SELECTED_CLASS,
  TABLE_ROW_ACTION_ICON_CLASS,
  TABLE_ROW_ICON_BUTTON_FILLED_BRAND_CLASS,
} from "@/lib/ui-classes";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import type {
  CalidadAnalisisCat,
  CombinacionAnalisisCat,
  DireccionPrioridadFamiliaAnalisis,
  FamiliaPrioridadAnalisisCat,
  RubroAnalisisCat,
  SubrubroAnalisisCat,
} from "@/services/analisisCatFamilias.service";

interface Props {
  combinaciones: CombinacionAnalisisCat[];
  calidades: CalidadAnalisisCat[];
  rol: Rol;
}

function fmtPorcUtilidad(valor: number | null): string {
  if (valor == null || Number.isNaN(valor)) return "";
  const redondeado = Math.round(valor * 100) / 100;
  return `${redondeado.toLocaleString("es-AR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}%`;
}

export default function AnalisisCatClient({
  combinaciones: combinacionesIniciales,
  calidades,
  rol,
}: Props) {
  const puedeEditar = puede(rol, PERMISOS.comparacionCategorias.editar);
  const [combinaciones, setCombinaciones] = useState(combinacionesIniciales);
  const [comparacionId, setComparacionId] = useState<string | null>(null);
  const [familias, setFamilias] = useState<FamiliaPrioridadAnalisisCat[]>([]);
  const [cargandoFamilias, setCargandoFamilias] = useState(false);
  const [quitarPendingId, setQuitarPendingId] = useState<string | null>(null);
  const [quitarCombinacionPendingId, setQuitarCombinacionPendingId] = useState<string | null>(null);
  const [moverPendingId, setMoverPendingId] = useState<string | null>(null);
  const [modalCombinacion, setModalCombinacion] = useState(false);
  const [guardandoCombinacion, setGuardandoCombinacion] = useState(false);
  const [rubrosCombo, setRubrosCombo] = useState<RubroAnalisisCat[]>([]);
  const [subrubrosCombo, setSubrubrosCombo] = useState<SubrubroAnalisisCat[]>([]);
  const [rubroComboId, setRubroComboId] = useState("");
  const [subrubroComboId, setSubrubroComboId] = useState("");
  const [calidadComboId, setCalidadComboId] = useState("");
  const [cargandoRubrosCombo, setCargandoRubrosCombo] = useState(false);
  const [cargandoSubrubrosCombo, setCargandoSubrubrosCombo] = useState(false);
  const [modalFamilia, setModalFamilia] = useState(false);
  const [disponibles, setDisponibles] = useState<{ id: string; familiaNombre: string }[]>([]);
  const [cargandoDisponibles, setCargandoDisponibles] = useState(false);
  const [asignarPendingId, setAsignarPendingId] = useState<string | null>(null);
  const [consulta, setConsulta] = useState("");
  const { q, handleQChange, isDebouncing, ref } = useFiltrosConBusqueda({
    qActual: "",
    debounceMs: 300,
    onDebouncedSearch: setConsulta,
  });

  const comparacion = combinaciones.find((fila) => fila.id === comparacionId) ?? null;
  const visibles = useMemo(
    () =>
      combinaciones.filter((fila) =>
        matchByMultiTerm(
          [fila.rubro.nombre, fila.subrubro.nombre, fila.calidad.nombre],
          consulta,
        ),
      ),
    [combinaciones, consulta],
  );

  const cargarFamilias = useCallback(async (rubro: string, subrubro: string, calidad: string) => {
    setCargandoFamilias(true);
    const res = await listarFamiliasPrioridadAnalisisCatAction({
      rubroId: rubro,
      subrubroId: subrubro,
      calidadId: calidad,
    });
    setCargandoFamilias(false);
    if (!res.ok) {
      toast.error(res.error);
      setFamilias([]);
      return;
    }
    setFamilias(res.data);
  }, []);

  function elegirComparacion(fila: CombinacionAnalisisCat) {
    setComparacionId(fila.id);
    void cargarFamilias(fila.rubro.id, fila.subrubro.id, fila.calidad.id);
  }

  async function abrirCombinacion() {
    setRubroComboId("");
    setSubrubroComboId("");
    setCalidadComboId("");
    setSubrubrosCombo([]);
    setModalCombinacion(true);
    setCargandoRubrosCombo(true);
    const res = await listarRubrosParaCombinacionAction();
    setCargandoRubrosCombo(false);
    if (!res.ok) {
      toast.error(res.error);
      setRubrosCombo([]);
      return;
    }
    setRubrosCombo(res.data);
  }

  async function elegirRubroCombo(id: string) {
    setRubroComboId(id);
    setSubrubroComboId("");
    setCalidadComboId("");
    setSubrubrosCombo([]);
    setCargandoSubrubrosCombo(true);
    const res = await listarSubrubrosParaCombinacionAction({ rubroId: id });
    setCargandoSubrubrosCombo(false);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    setSubrubrosCombo(res.data);
  }

  async function guardarCombinacion() {
    if (!rubroComboId || !subrubroComboId || !calidadComboId) return;
    setGuardandoCombinacion(true);
    const res = await crearCombinacionAnalisisCatAction({
      rubroId: rubroComboId,
      subrubroId: subrubroComboId,
      calidadId: calidadComboId,
    });
    if (!res.ok) {
      setGuardandoCombinacion(false);
      toast.error(res.error);
      return;
    }
    const lista = await listarCombinacionesAnalisisCatAction();
    setGuardandoCombinacion(false);
    if (!lista.ok) {
      toast.error(lista.error);
      return;
    }
    setCombinaciones(lista.data);
    setModalCombinacion(false);
    const creada = lista.data.find(
      (fila) =>
        fila.rubro.id === rubroComboId &&
        fila.subrubro.id === subrubroComboId &&
        fila.calidad.id === calidadComboId,
    );
    if (creada) elegirComparacion(creada);
  }

  async function quitarCombinacion(id: string) {
    setQuitarCombinacionPendingId(id);
    const res = await quitarCombinacionAnalisisCatAction({ id });
    setQuitarCombinacionPendingId(null);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    const lista = await listarCombinacionesAnalisisCatAction();
    if (!lista.ok) {
      toast.error(lista.error);
      return;
    }
    setCombinaciones(lista.data);
    if (comparacionId === id) {
      setComparacionId(null);
      setFamilias([]);
    }
  }

  async function abrirAgregar() {
    if (!comparacion) return;
    setModalFamilia(true);
    setCargandoDisponibles(true);
    const res = await listarFamiliasDisponiblesAnalisisCatAction({
      rubroId: comparacion.rubro.id,
      subrubroId: comparacion.subrubro.id,
    });
    setCargandoDisponibles(false);
    if (!res.ok) {
      toast.error(res.error);
      setDisponibles([]);
      return;
    }
    setDisponibles(res.data);
  }

  async function confirmarFamilia(id: string) {
    if (!comparacion) return;
    setAsignarPendingId(id);
    const res = await asignarFamiliaCalidadAction({
      rubroId: comparacion.rubro.id,
      subrubroId: comparacion.subrubro.id,
      calidadId: comparacion.calidad.id,
      familiaId: id,
    });
    setAsignarPendingId(null);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    setModalFamilia(false);
    await cargarFamilias(comparacion.rubro.id, comparacion.subrubro.id, comparacion.calidad.id);
  }

  async function quitarFamilia(id: string) {
    if (!comparacion) return;
    setQuitarPendingId(id);
    const res = await quitarFamiliaCalidadAction({ familiaId: id });
    setQuitarPendingId(null);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    await cargarFamilias(comparacion.rubro.id, comparacion.subrubro.id, comparacion.calidad.id);
  }

  async function moverFamilia(id: string, direccion: DireccionPrioridadFamiliaAnalisis) {
    if (!comparacion) return;
    setMoverPendingId(id);
    const res = await moverFamiliaCalidadAction({ familiaId: id, direccion });
    setMoverPendingId(null);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    await cargarFamilias(comparacion.rubro.id, comparacion.subrubro.id, comparacion.calidad.id);
  }

  const columnasComparacion = puedeEditar ? 4 : 3;

  return (
    <>
      <ClassicFilteredTableLayout
        title="Productos"
        subtitle="Análisis Cat."
        contentWidth={COMP_CATEGORIAS_CONTENT_WIDTH}
        contentClassName={COMP_CATEGORIAS_PAGE_CONTENT_CLASS}
        actions={
          puedeEditar ? (
            <ToolbarActionButton
              type="button"
              icon={<Plus />}
              label="Nueva Comparación"
              onClick={() => void abrirCombinacion()}
            />
          ) : null
        }
      >
        <div className={ANALISIS_CAT_STACK_CLASS}>
          <Card className={cn("gap-0 py-0", ANALISIS_CAT_PANEL_CLASS)}>
            <header className={CATALOGO_FINDER_COLUMN_HEADER_COMPACT_CLASS}>
              <span className="min-w-0" aria-hidden />
              <h2 className={CATALOGO_FINDER_COLUMN_HEADER_TITLE_CLASS}>COMPARACIONES</h2>
              <span className="min-w-0" aria-hidden />
            </header>
            <div className="shrink-0 border-b border-border px-3 py-2">
              <FiltroBusquedaInput
                id="analisis-cat-buscar-comparacion"
                placeholder="BUSCAR POR RUBRO, SUBRUBRO O CALIDAD..."
                value={q}
                onChange={handleQChange}
                isDebouncing={isDebouncing}
                inputRef={ref}
              />
            </div>
            <div className="contenedor-tabla-gestion min-h-0 flex-1">
              <Table variant="compact" scrollX={false} className="tabla-gestion-compacta">
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead>RUBRO</TableHead>
                    <TableHead>SUBRUBRO</TableHead>
                    <TableHead>CALIDAD</TableHead>
                    {puedeEditar ? <TableHead className="w-12" /> : null}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {combinaciones.length === 0 ? (
                    <EmptyTableRow
                      colSpan={columnasComparacion}
                      message="Todavía no hay comparaciones. Usá Nueva Comparación para cargar una."
                    />
                  ) : visibles.length === 0 ? (
                    <EmptyTableRow colSpan={columnasComparacion} message="Ninguna comparación coincide con la búsqueda." />
                  ) : (
                    visibles.map((fila) => (
                      <TableRow
                        key={fila.id}
                        className={cn(
                          "cursor-pointer",
                          fila.id === comparacionId && CATALOGO_FINDER_ROW_SELECTED_CLASS,
                        )}
                        onClick={() => elegirComparacion(fila)}
                      >
                        <TableCell className="celda-datos">{fila.rubro.nombre}</TableCell>
                        <TableCell className="celda-datos">{fila.subrubro.nombre}</TableCell>
                        <TableCell className="celda-datos">{fila.calidad.nombre}</TableCell>
                        {puedeEditar ? (
                          <TableCell className="celda-datos w-12 text-right">
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className={cn(TABLE_ROW_ICON_BUTTON_FILLED_BRAND_CLASS, "!h-7 !w-7 !p-1")}
                              title="Quitar"
                              aria-label={`Quitar ${fila.rubro.nombre}`}
                              disabled={quitarCombinacionPendingId != null}
                              onClick={(event) => {
                                event.stopPropagation();
                                void quitarCombinacion(fila.id);
                              }}
                            >
                              {quitarCombinacionPendingId === fila.id ? (
                                <Loader2 className={cn(TABLE_ROW_ACTION_ICON_CLASS, "animate-spin")} aria-hidden />
                              ) : (
                                <Trash2 className={TABLE_ROW_ACTION_ICON_CLASS} aria-hidden />
                              )}
                            </Button>
                          </TableCell>
                        ) : null}
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </Card>

          <Card className={cn("gap-0 py-0", ANALISIS_CAT_PANEL_CLASS)}>
            <header className={CATALOGO_FINDER_COLUMN_HEADER_COMPACT_CLASS}>
              <span className="min-w-0" aria-hidden />
              <h2 className={CATALOGO_FINDER_COLUMN_HEADER_TITLE_CLASS}>FAMILIAS</h2>
              <div className="flex min-w-0 items-center justify-end">
                {puedeEditar && comparacion && !cargandoFamilias ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className={CATALOGO_FINDER_COLUMN_NOVO_BUTTON_COMPACT_CLASS}
                    title="Nueva Familia"
                    aria-label="Nueva Familia"
                    onClick={() => void abrirAgregar()}
                  >
                    <Plus className={TABLE_ROW_ACTION_ICON_CLASS} aria-hidden />
                  </Button>
                ) : (
                  <span className="size-6 shrink-0" aria-hidden />
                )}
              </div>
            </header>
            <div className="contenedor-tabla-gestion min-h-0 flex-1">
              <Table variant="compact" scrollX={false} className="tabla-gestion-compacta">
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="w-[14rem]">MARCA</TableHead>
                    <TableHead>FAMILIA</TableHead>
                    <TableHead className="w-[10rem] text-right">PORC. UTILIDAD</TableHead>
                    {puedeEditar ? <TableHead className="w-[7.5rem]" /> : null}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {comparacion == null ? (
                    <EmptyTableRow
                      colSpan={puedeEditar ? 4 : 3}
                      message="Elegí una comparación para ver sus familias."
                    />
                  ) : cargandoFamilias ? (
                    <EmptyTableRow colSpan={puedeEditar ? 4 : 3} message="Cargando familias…" />
                  ) : familias.length === 0 ? (
                    <EmptyTableRow
                      colSpan={puedeEditar ? 4 : 3}
                      message="Sin familias. Usá + para agregar."
                    />
                  ) : (
                    familias.map((familia) => {
                      const ocupada = quitarPendingId != null || moverPendingId != null;
                      return (
                        <TableRow key={familia.id}>
                          <TableCell className="celda-datos">{familia.marcaNombre}</TableCell>
                          <TableCell className="celda-datos">{familia.familiaNombre}</TableCell>
                          <TableCell className="celda-datos text-right tabular-nums">
                            {fmtPorcUtilidad(familia.porcUtilidadPromedio)}
                          </TableCell>
                          {puedeEditar ? (
                            <TableCell className="celda-datos">
                              <div className="flex items-center justify-end gap-0.5">
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon"
                                  className={cn(TABLE_ROW_ICON_BUTTON_FILLED_BRAND_CLASS, "!h-7 !w-7 !p-1")}
                                  title="Subir"
                                  aria-label={`Subir ${familia.familiaNombre}`}
                                  disabled={ocupada || familia.orden <= 1}
                                  onClick={() => void moverFamilia(familia.id, "subir")}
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
                                  onClick={() => void moverFamilia(familia.id, "bajar")}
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
                                  onClick={() => void quitarFamilia(familia.id)}
                                >
                                  {quitarPendingId === familia.id ? (
                                    <Loader2 className={cn(TABLE_ROW_ACTION_ICON_CLASS, "animate-spin")} aria-hidden />
                                  ) : (
                                    <Trash2 className={TABLE_ROW_ACTION_ICON_CLASS} aria-hidden />
                                  )}
                                </Button>
                              </div>
                            </TableCell>
                          ) : null}
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </div>
          </Card>
        </div>
      </ClassicFilteredTableLayout>
      <NuevaCombinacionAnalisisCatModal
        open={modalCombinacion}
        onOpenChange={setModalCombinacion}
        rubros={rubrosCombo}
        subrubros={subrubrosCombo}
        calidades={calidades}
        rubroId={rubroComboId}
        subrubroId={subrubroComboId}
        calidadId={calidadComboId}
        cargandoRubros={cargandoRubrosCombo}
        cargandoSubrubros={cargandoSubrubrosCombo}
        pending={guardandoCombinacion}
        onElegirRubro={(id) => void elegirRubroCombo(id)}
        onElegirSubrubro={(id) => {
          setSubrubroComboId(id);
          setCalidadComboId("");
        }}
        onElegirCalidad={setCalidadComboId}
        onGuardar={() => void guardarCombinacion()}
      />
      <AgregarFamiliaAnalisisCatModal
        open={modalFamilia}
        onOpenChange={setModalFamilia}
        familias={disponibles}
        cargando={cargandoDisponibles}
        pendingId={asignarPendingId}
        onElegir={(id) => void confirmarFamilia(id)}
      />
    </>
  );
}
