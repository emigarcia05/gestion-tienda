"use client";

import { useCallback, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
import {
  COMP_CATEGORIAS_COMPARISON_STACK_CLASS,
  COMP_CATEGORIAS_CONTENT_WIDTH,
  COMP_CATEGORIAS_PAGE_CONTENT_CLASS,
  COMP_CATEGORIAS_SELECTOR_PANEL_CLASS,
  COMP_CATEGORIAS_TABLA_PANEL_CLASS,
} from "@/lib/comparacionCategoriasLayout";
import { PERMISOS, puede, type Rol } from "@/lib/permisos";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import AnalisisCatSelector from "@/components/proveedores/analisis-cat/AnalisisCatSelector";
import AgregarFamiliaAnalisisCatModal from "@/components/proveedores/analisis-cat/AgregarFamiliaAnalisisCatModal";
import {
  asignarFamiliaCalidadAction,
  listarFamiliasDisponiblesAnalisisCatAction,
  listarFamiliasPrioridadAnalisisCatAction,
  listarItemsFamiliaPresentacionAction,
  listarPresentacionesFamiliaAction,
  listarSubrubrosAnalisisCatAction,
  moverFamiliaCalidadAction,
  quitarFamiliaCalidadAction,
} from "@/actions/analisisCatFamilias";
import type {
  CalidadAnalisisCat,
  DireccionPrioridadFamiliaAnalisis,
  FamiliaPrioridadAnalisisCat,
  ItemFamiliaPresentacion,
  PresentacionFamiliaAnalisisCat,
  RubroAnalisisCat,
  SubrubroAnalisisCat,
} from "@/services/analisisCatFamilias.service";

interface Props {
  rubros: RubroAnalisisCat[];
  calidades: CalidadAnalisisCat[];
  rol: Rol;
}

export default function AnalisisCatClient({ rubros, calidades, rol }: Props) {
  const puedeEditar = puede(rol, PERMISOS.comparacionCategorias.editar);
  const [rubroId, setRubroId] = useState<string | null>(null);
  const [subrubroId, setSubrubroId] = useState<string | null>(null);
  const [calidadId, setCalidadId] = useState<string | null>(null);
  const [familiaId, setFamiliaId] = useState<string | null>(null);
  const [subrubros, setSubrubros] = useState<SubrubroAnalisisCat[]>([]);
  const [familias, setFamilias] = useState<FamiliaPrioridadAnalisisCat[]>([]);
  const [cargandoSubrubros, setCargandoSubrubros] = useState(false);
  const [cargandoFamilias, setCargandoFamilias] = useState(false);
  const [quitarPendingId, setQuitarPendingId] = useState<string | null>(null);
  const [moverPendingId, setMoverPendingId] = useState<string | null>(null);
  const [modalFamilia, setModalFamilia] = useState(false);
  const [disponibles, setDisponibles] = useState<{ id: string; familiaNombre: string }[]>([]);
  const [cargandoDisponibles, setCargandoDisponibles] = useState(false);
  const [asignarPendingId, setAsignarPendingId] = useState<string | null>(null);
  const [presentaciones, setPresentaciones] = useState<PresentacionFamiliaAnalisisCat[]>([]);
  const [presentacionId, setPresentacionId] = useState<string | null>(null);
  const [cargandoPresentaciones, setCargandoPresentaciones] = useState(false);
  const [items, setItems] = useState<ItemFamiliaPresentacion[]>([]);
  const [cargandoItems, setCargandoItems] = useState(false);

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

  const cargarPresentaciones = useCallback(async (id: string) => {
    setCargandoPresentaciones(true);
    setPresentacionId(null);
    setItems([]);
    const res = await listarPresentacionesFamiliaAction({ familiaId: id });
    setCargandoPresentaciones(false);
    if (!res.ok) {
      toast.error(res.error);
      setPresentaciones([]);
      return;
    }
    setPresentaciones(res.data);
  }, []);

  async function elegirRubro(id: string) {
    setRubroId(id);
    setSubrubroId(null);
    setCalidadId(null);
    setFamiliaId(null);
    setFamilias([]);
    setPresentaciones([]);
    setPresentacionId(null);
    setItems([]);
    setCargandoSubrubros(true);
    const res = await listarSubrubrosAnalisisCatAction({ rubroId: id });
    setCargandoSubrubros(false);
    if (!res.ok) {
      toast.error(res.error);
      setSubrubros([]);
      return;
    }
    setSubrubros(res.data);
  }

  function elegirSubrubro(id: string) {
    setSubrubroId(id);
    setCalidadId(null);
    setFamiliaId(null);
    setFamilias([]);
    setPresentaciones([]);
    setPresentacionId(null);
    setItems([]);
  }

  function elegirCalidad(id: string) {
    if (!rubroId || !subrubroId) return;
    setCalidadId(id);
    setFamiliaId(null);
    setPresentaciones([]);
    setPresentacionId(null);
    setItems([]);
    void cargarFamilias(rubroId, subrubroId, id);
  }

  function elegirFamilia(id: string) {
    setFamiliaId(id);
    void cargarPresentaciones(id);
  }

  async function elegirPresentacion(id: string) {
    if (!familiaId) return;
    setPresentacionId(id);
    setCargandoItems(true);
    const res = await listarItemsFamiliaPresentacionAction({
      familiaId,
      presentacionId: id,
    });
    setCargandoItems(false);
    if (!res.ok) {
      toast.error(res.error);
      setItems([]);
      return;
    }
    setItems(res.data);
  }

  async function abrirAgregar() {
    if (!rubroId || !subrubroId) return;
    setModalFamilia(true);
    setCargandoDisponibles(true);
    const res = await listarFamiliasDisponiblesAnalisisCatAction({
      rubroId,
      subrubroId,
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
    if (!rubroId || !subrubroId || !calidadId) return;
    setAsignarPendingId(id);
    const res = await asignarFamiliaCalidadAction({
      rubroId,
      subrubroId,
      calidadId,
      familiaId: id,
    });
    setAsignarPendingId(null);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    setModalFamilia(false);
    await cargarFamilias(rubroId, subrubroId, calidadId);
  }

  async function quitarFamilia(id: string) {
    if (!rubroId || !subrubroId || !calidadId) return;
    setQuitarPendingId(id);
    const res = await quitarFamiliaCalidadAction({ familiaId: id });
    setQuitarPendingId(null);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    if (familiaId === id) {
      setFamiliaId(null);
      setPresentaciones([]);
      setPresentacionId(null);
      setItems([]);
    }
    await cargarFamilias(rubroId, subrubroId, calidadId);
  }

  async function moverFamilia(id: string, direccion: DireccionPrioridadFamiliaAnalisis) {
    if (!rubroId || !subrubroId || !calidadId) return;
    setMoverPendingId(id);
    const res = await moverFamiliaCalidadAction({ familiaId: id, direccion });
    setMoverPendingId(null);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    await cargarFamilias(rubroId, subrubroId, calidadId);
  }

  return (
    <>
      <ClassicFilteredTableLayout
        title="Productos"
        subtitle="Análisis Cat."
        contentWidth={COMP_CATEGORIAS_CONTENT_WIDTH}
        contentClassName={COMP_CATEGORIAS_PAGE_CONTENT_CLASS}
      >
        <div className={COMP_CATEGORIAS_COMPARISON_STACK_CLASS}>
          <div className={COMP_CATEGORIAS_SELECTOR_PANEL_CLASS}>
            <AnalisisCatSelector
              rubros={rubros}
              subrubros={subrubros}
              calidades={calidades}
              familias={familias}
              rubroId={rubroId}
              subrubroId={subrubroId}
              calidadId={calidadId}
              familiaId={familiaId}
              cargandoSubrubros={cargandoSubrubros}
              cargandoFamilias={cargandoFamilias}
              puedeEditar={puedeEditar}
              quitarPendingId={quitarPendingId}
              moverPendingId={moverPendingId}
              onSelectRubro={(id) => void elegirRubro(id)}
              onSelectSubrubro={elegirSubrubro}
              onSelectCalidad={elegirCalidad}
              onSelectFamilia={elegirFamilia}
              onAgregarFamilia={() => void abrirAgregar()}
              onMoverFamilia={(id, direccion) => void moverFamilia(id, direccion)}
              onQuitarFamilia={(id) => void quitarFamilia(id)}
            />
          </div>

          <Card className={cn("flex flex-col gap-0 pt-0", COMP_CATEGORIAS_TABLA_PANEL_CLASS)}>
            <CardContent className="flex min-h-0 flex-1 flex-col overflow-hidden px-0 py-0 pb-3">
              {familiaId == null ? (
                <p className="px-4 py-4 text-sm text-muted-foreground">
                  Elegí rubro, subrubro, calidad y una familia para ver sus presentaciones.
                </p>
              ) : (
                <>
                  <div className="shrink-0 border-b border-border px-4 py-3">
                    <Select
                      value={presentacionId ?? ""}
                      onValueChange={(value) => void elegirPresentacion(value)}
                      disabled={cargandoPresentaciones || presentaciones.length === 0}
                    >
                      <SelectTrigger className="input-filtro-unificado w-full max-w-xs" aria-label="Presentación de la familia">
                        <SelectValue
                          placeholder={
                            cargandoPresentaciones ? "Cargando presentaciones…" : "PRESENTACIÓN"
                          }
                        />
                      </SelectTrigger>
                      <SelectContent position="popper" side="bottom" align="start">
                        {presentaciones.map((presentacion) => (
                          <SelectItem key={presentacion.id} value={presentacion.id}>
                            {presentacion.texto}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  {cargandoPresentaciones ? (
                    <p className="px-4 py-4 text-sm text-muted-foreground">Cargando presentaciones…</p>
                  ) : presentaciones.length === 0 ? (
                    <p className="px-4 py-4 text-sm text-muted-foreground">
                      Esta familia no tiene presentaciones en la lista de productos.
                    </p>
                  ) : presentacionId == null ? (
                    <p className="px-4 py-4 text-sm text-muted-foreground">
                      Elegí una presentación de la familia.
                    </p>
                  ) : cargandoItems ? (
                    <p className="px-4 py-4 text-sm text-muted-foreground">Cargando ítems…</p>
                  ) : (
                    <div className="contenedor-tabla-gestion min-h-0 flex-1">
                      <Table variant="compact" scrollX={false} className="tabla-gestion-compacta">
                        <TableHeader>
                          <TableRow className="hover:bg-transparent">
                            <TableHead className="w-[8rem]">COD.</TableHead>
                            <TableHead>DESCRIPCIÓN</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {items.length === 0 ? (
                            <EmptyTableRow colSpan={2} message="No hay ítems de esta presentación." />
                          ) : (
                            items.map((item) => (
                              <TableRow key={item.codTienda}>
                                <TableCell className="celda-datos font-mono">{item.codTienda}</TableCell>
                                <TableCell className="celda-datos">{item.descripcion}</TableCell>
                              </TableRow>
                            ))
                          )}
                        </TableBody>
                      </Table>
                    </div>
                  )}
                </>
              )}
            </CardContent>
          </Card>
        </div>
      </ClassicFilteredTableLayout>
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
