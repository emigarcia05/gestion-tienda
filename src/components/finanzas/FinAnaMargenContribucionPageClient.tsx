"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Calculator, Tags } from "lucide-react";
import { Button } from "@/components/ui/button";
import ClassicFilteredTableLayout from "@/components/shared/ClassicFilteredTableLayout";
import ToolbarActionButton from "@/components/shared/ToolbarActionButton";
import FiltroMultiSelect from "@/components/shared/FiltroMultiSelect";
import PorcentajeEnteroMaskInput from "@/components/shared/PorcentajeEnteroMaskInput";
import { inputsMargenContribucionDesdeNumeros } from "@/components/finanzas/TablaFinAnaMargenContribucion";
import TablaFinAnaMcResumenFormasPago from "@/components/finanzas/TablaFinAnaMcResumenFormasPago";
import GraficoMcVsPorcUtilidad, {
  type SerieGraficoMcVsPorcUtilidad,
} from "@/components/finanzas/GraficoMcVsPorcUtilidad";
import GestionCxYFormulasMargenContribucionModal from "@/components/finanzas/GestionCxYFormulasMargenContribucionModal";
import GestionarCategoriasMargenContribucionModal from "@/components/finanzas/GestionarCategoriasMargenContribucionModal";
import FilterBar, {
  FILTER_INLINE_ACTION_SLOT_CLASS,
  FILTER_SELECT_WRAPPER_CLASS,
  FiltroIndividualContainer,
  FilaFiltrosDesplegables,
  FilterRowSelection,
  LimpiarFiltrosButton,
} from "@/components/FilterBar";
import { cn } from "@/lib/utils";
import {
  mcPonderadoEnPorcUtilidadMargenContribucion,
  MC_GRAFICO_PORC_UTILIDAD_MAX,
  MC_GRAFICO_PORC_UTILIDAD_MIN,
  serieMcPonderadoVsPorcUtilidadMargenContribucion,
} from "@/lib/finAnaMargenContribucion";
import {
  columnasMargenContribucion,
  filasHabilitadasColumnasMargenContribucion,
  opcionesCuotaColumnasMargenContribucion,
  opcionesEntidadColumnasMargenContribucion,
  opcionesFormaPagoColumnasMargenContribucion,
  todasLasColumnasMargenContribucion,
} from "@/lib/finAnaMcColumnas";
import {
  resolverParametrosFormulaMargenContribucion,
  type FinAnaMcFormulaItem,
} from "@/lib/finAnaMcFormulas";
import type { FinAnaMcCategoriaItem } from "@/lib/finAnaMcCategorias";
import type { FinAnaCosFinaItem } from "@/services/finAnaCosFina.service";
import type { DescuentosMargenContribucionMap } from "@/services/margenContribucionDesc.service";
import { guardarDescuentoMargenContribucionAction } from "@/actions/finAnaMargenContribucion";
import { toast } from "sonner";

/** Espera tras el último dígito antes de guardar el DESC. (evita guardar cada tecla). */
const DESCUENTO_GUARDADO_DEBOUNCE_MS = 500;

interface Props {
  filasCostosFinancieros: FinAnaCosFinaItem[];
  descuentosPorColumna: DescuentosMargenContribucionMap;
  formulas: FinAnaMcFormulaItem[];
  categoriasMc: FinAnaMcCategoriaItem[];
  esEditor: boolean;
}

function soloDisponibles(
  seleccion: string[],
  opciones: readonly { value: string }[]
): string[] {
  const disponibles = new Set(opciones.map((opcion) => opcion.value));
  return seleccion.filter((valor) => disponibles.has(valor));
}

export default function FinAnaMargenContribucionPageClient({
  filasCostosFinancieros,
  descuentosPorColumna,
  formulas,
  categoriasMc,
  esEditor,
}: Props) {
  const router = useRouter();
  const formulaParams = useMemo(
    () => resolverParametrosFormulaMargenContribucion(formulas),
    [formulas]
  );
  const [inputs, setInputs] = useState(() => ({
    ...inputsMargenContribucionDesdeNumeros({ pxLista: formulaParams.pxListaCIva }),
    descuentoPctPorColumna: descuentosPorColumna,
  }));
  const guardadosPendientesRef = useRef(
    new Map<string, { timer: ReturnType<typeof setTimeout>; descuentoPct: number }>()
  );

  useEffect(() => {
    const pendientes = guardadosPendientesRef.current;
    return () => {
      for (const [cxFinId, { timer, descuentoPct }] of pendientes) {
        clearTimeout(timer);
        void guardarDescuentoMargenContribucionAction({ cxFinId, descuentoPct });
      }
      pendientes.clear();
    };
  }, []);
  const [modalCxFormulasAbierto, setModalCxFormulasAbierto] = useState(false);
  const [modalCategoriasAbierto, setModalCategoriasAbierto] = useState(false);
  const [graficoAbierto, setGraficoAbierto] = useState(false);

  /** Filtros sin valor por defecto. */
  const [porcUtilidadPct, setPorcUtilidadPct] = useState<number | null>(null);
  const [participacionSinIvaPct, setParticipacionSinIvaPct] = useState(50);
  const participacionConIvaPct = 100 - participacionSinIvaPct;
  /** Orden de filas fijado con ORDENAR. `null` = el orden de las columnas, sin reordenar al cambiar el descuento. */
  const [ordenIds, setOrdenIds] = useState<string[] | null>(null);
  const [pagoIds, setPagoIds] = useState<string[]>([]);
  const [entidadIds, setEntidadIds] = useState<string[]>([]);
  const [cuotasSel, setCuotasSel] = useState<string[]>([]);

  const filasHabilitadas = useMemo(
    () => filasHabilitadasColumnasMargenContribucion(filasCostosFinancieros),
    [filasCostosFinancieros]
  );
  const opcionesFormaPago = useMemo(
    () => opcionesFormaPagoColumnasMargenContribucion(filasHabilitadas),
    [filasHabilitadas]
  );
  const opcionesEntidad = useMemo(
    () => opcionesEntidadColumnasMargenContribucion(filasHabilitadas, pagoIds),
    [filasHabilitadas, pagoIds]
  );
  const opcionesCuota = useMemo(
    () =>
      opcionesCuotaColumnasMargenContribucion(
        filasHabilitadas,
        pagoIds,
        entidadIds
      ),
    [filasHabilitadas, pagoIds, entidadIds]
  );

  const todasLasColumnas = useMemo(
    () => todasLasColumnasMargenContribucion(filasHabilitadas),
    [filasHabilitadas]
  );
  const columnas = useMemo(
    () =>
      columnasMargenContribucion(filasHabilitadas, {
        pagoIds,
        entidadIds,
        cuotas: cuotasSel,
      }),
    [filasHabilitadas, pagoIds, entidadIds, cuotasSel]
  );

  function cambiarFormasPago(next: string[]) {
    const entidades = soloDisponibles(
      entidadIds,
      opcionesEntidadColumnasMargenContribucion(filasHabilitadas, next)
    );
    setPagoIds(next);
    setEntidadIds(entidades);
    setCuotasSel(
      soloDisponibles(
        cuotasSel,
        opcionesCuotaColumnasMargenContribucion(filasHabilitadas, next, entidades)
      )
    );
  }

  function cambiarEntidades(next: string[]) {
    setEntidadIds(next);
    setCuotasSel(
      soloDisponibles(
        cuotasSel,
        opcionesCuotaColumnasMargenContribucion(filasHabilitadas, pagoIds, next)
      )
    );
  }

  const columnasVisuales = pagoIds.length === 0 ? todasLasColumnas : columnas;

  const graficoMc = useMemo(() => {
    const marcaEnRango =
      porcUtilidadPct != null &&
      porcUtilidadPct >= MC_GRAFICO_PORC_UTILIDAD_MIN &&
      porcUtilidadPct <= MC_GRAFICO_PORC_UTILIDAD_MAX;

    const series: SerieGraficoMcVsPorcUtilidad[] = columnasVisuales.map((columna) => {
      const base = {
        pxLista: formulaParams.pxListaCIva,
        descuentoPct: inputs.descuentoPctPorColumna[columna.id] ?? 0,
        cxFinPctConIva: columna.cxFinPctPorTipo.FACTURA_A,
        cxFinPctSinIva: columna.cxFinPctPorTipo.FACTURA_C,
        formulas: formulaParams,
        participacionConIvaPct,
        participacionSinIvaPct,
      };
      return {
        id: columna.id,
        etiqueta: columna.etiqueta,
        color: columna.color,
        puntos: serieMcPonderadoVsPorcUtilidadMargenContribucion(base),
        valorMarca:
          marcaEnRango && porcUtilidadPct != null
            ? mcPonderadoEnPorcUtilidadMargenContribucion({
                ...base,
                porcUtilidadPct,
              })
            : null,
      };
    });

    return {
      series,
      porcUtilidadMarca: marcaEnRango ? porcUtilidadPct : null,
      revisionFiltros: [
        String(participacionConIvaPct),
        porcUtilidadPct == null ? "SIN_PORC" : String(porcUtilidadPct),
        columnasVisuales
          .map(
            (columna) =>
              `${columna.id}:${columna.cxFinPctPorTipo.FACTURA_A}:${columna.cxFinPctPorTipo.FACTURA_C}:${inputs.descuentoPctPorColumna[columna.id] ?? 0}`
          )
          .join("|"),
      ].join("::"),
    };
  }, [
    columnasVisuales,
    inputs.descuentoPctPorColumna,
    formulaParams,
    participacionConIvaPct,
    participacionSinIvaPct,
    porcUtilidadPct,
  ]);

  function ordenarFormasPago() {
    if (porcUtilidadPct == null) {
      setOrdenIds(null);
      return;
    }
    const ranked = columnasVisuales
      .map((columna) => ({
        id: columna.id,
        ponderado: mcPonderadoEnPorcUtilidadMargenContribucion({
          pxLista: formulaParams.pxListaCIva,
          descuentoPct: inputs.descuentoPctPorColumna[columna.id] ?? 0,
          porcUtilidadPct,
          cxFinPctConIva: columna.cxFinPctPorTipo.FACTURA_A,
          cxFinPctSinIva: columna.cxFinPctPorTipo.FACTURA_C,
          formulas: formulaParams,
          participacionConIvaPct,
          participacionSinIvaPct,
        }),
      }))
      .sort((a, b) => {
        if (a.ponderado == null) return b.ponderado == null ? 0 : 1;
        if (b.ponderado == null) return -1;
        return b.ponderado - a.ponderado;
      });
    setOrdenIds(ranked.map((fila) => fila.id));
  }

  function limpiarFiltros() {
    setPorcUtilidadPct(null);
    setPagoIds([]);
    setEntidadIds([]);
    setCuotasSel([]);
  }

  function cambiarDescuentoColumna(columnaId: string, descuentoPct: number) {
    setInputs((prev) => ({
      ...prev,
      descuentoPctPorColumna: {
        ...prev.descuentoPctPorColumna,
        [columnaId]: descuentoPct,
      },
    }));

    const pendientes = guardadosPendientesRef.current;
    const anterior = pendientes.get(columnaId);
    if (anterior) clearTimeout(anterior.timer);
    const timer = setTimeout(async () => {
      pendientes.delete(columnaId);
      const res = await guardarDescuentoMargenContribucionAction({
        cxFinId: columnaId,
        descuentoPct,
      });
      if (!res.ok) toast.error(res.error ?? "No se pudo guardar el descuento.");
    }, DESCUENTO_GUARDADO_DEBOUNCE_MS);
    pendientes.set(columnaId, { timer, descuentoPct });
  }

  return (
    <>
      <ClassicFilteredTableLayout
        title="Administrador"
        subtitle="Margen Contribución"
        contentWidth="full"
        contentClassName="relative"
        overlay={
          graficoAbierto ? (
            <div className="absolute inset-0 z-30 flex flex-col bg-background">
              <div className="flex shrink-0 items-center justify-end gap-3 px-4 py-3">
                <span className="text-xs font-semibold tracking-tight text-muted-foreground">
                  VTAS CON IVA
                </span>
                <PorcentajeEnteroMaskInput
                  value={participacionConIvaPct}
                  min={0}
                  max={100}
                  onValueChange={(next) => setParticipacionSinIvaPct(100 - next)}
                  aria-label="Participación de ventas con IVA"
                  title="Parte de las ventas con IVA. Sin IVA es el complemento a 100."
                  className="input-filtro-unificado h-8 w-24 rounded-md border border-primary bg-transparent"
                  inputClassName="text-sm font-semibold"
                />
                <span className="text-xs font-semibold tracking-tight text-muted-foreground">
                  VTAS SIN IVA
                </span>
                <PorcentajeEnteroMaskInput
                  value={participacionSinIvaPct}
                  min={0}
                  max={100}
                  onValueChange={setParticipacionSinIvaPct}
                  aria-label="Participación de ventas sin IVA"
                  title="Parte de las ventas sin IVA. Con IVA es el complemento a 100."
                  className="input-filtro-unificado h-8 w-24 rounded-md border border-primary bg-transparent"
                  inputClassName="text-sm font-semibold"
                />
              </div>
              <div className="flex min-h-0 flex-1 flex-col px-4 pb-2">
                <GraficoMcVsPorcUtilidad
                  series={graficoMc.series}
                  porcUtilidadMarca={graficoMc.porcUtilidadMarca}
                  revisionFiltros={graficoMc.revisionFiltros}
                  categoriasMc={categoriasMc}
                  className="min-h-0 flex-1"
                />
              </div>
              <button
                type="button"
                className="h-10 shrink-0 bg-primary text-sm font-bold uppercase tracking-wide text-primary-foreground"
                aria-expanded
                onClick={() => setGraficoAbierto(false)}
              >
                VER GRÁFICO
              </button>
            </div>
          ) : null
        }
        actions={
          <>
            <ToolbarActionButton
              label="Gestionar Cat. M.C."
              icon={<Tags />}
              className="w-full justify-start"
              onClick={() => setModalCategoriasAbierto(true)}
            />
            <ToolbarActionButton
              label="Info Cx. & Formulas"
              icon={<Calculator />}
              className="w-full justify-start"
              onClick={() => setModalCxFormulasAbierto(true)}
            />
          </>
        }
        filters={
          <FilterBar className="filtros-contenedor-tienda bg-card">
            <FilterRowSelection className="flex-nowrap items-start">
              <div className="flex min-w-0 flex-1 flex-col gap-3">
                <div className="grid w-full grid-cols-3 gap-3">
                  <FiltroIndividualContainer
                    className={FILTER_SELECT_WRAPPER_CLASS}
                    activo={porcUtilidadPct != null}
                    onLimpiar={() => setPorcUtilidadPct(null)}
                  >
                    <PorcentajeEnteroMaskInput
                      value={porcUtilidadPct}
                      emptyWhenNull
                      min={MC_GRAFICO_PORC_UTILIDAD_MIN}
                      max={MC_GRAFICO_PORC_UTILIDAD_MAX}
                      onValueChange={setPorcUtilidadPct}
                      onEmpty={() => setPorcUtilidadPct(null)}
                      sufijoEnTexto
                      placeholder="MARCACION (SIN IVA)"
                      className="input-filtro-unificado flex items-center rounded-md border border-primary bg-transparent"
                      inputClassName="text-sm font-semibold placeholder:font-bold placeholder:text-muted-foreground"
                      aria-label="Marcación sin IVA"
                      title={`Marcación sin IVA (CX MERCADERÍA), entero de ${MC_GRAFICO_PORC_UTILIDAD_MIN} a ${MC_GRAFICO_PORC_UTILIDAD_MAX} %`}
                      disabled={!esEditor}
                    />
                  </FiltroIndividualContainer>
                  <PorcentajeEnteroMaskInput
                    value={participacionSinIvaPct}
                    min={0}
                    max={100}
                    onValueChange={setParticipacionSinIvaPct}
                    sufijoEnTexto
                    placeholder="PORC. S/ IVA"
                    className="input-filtro-unificado flex items-center rounded-md border border-primary bg-transparent"
                    inputClassName="text-sm font-semibold placeholder:font-bold placeholder:text-muted-foreground"
                    aria-label="Porcentaje de ventas sin IVA"
                    title="Parte de las ventas sin IVA. Con IVA es el complemento a 100."
                  />
                  <div
                    className="input-filtro-unificado flex w-full items-center justify-between gap-2 px-3 text-sm font-semibold"
                    aria-label="Porcentaje de ventas con IVA"
                    title="100 − PORC. S/ IVA"
                  >
                    <span className="truncate font-bold text-muted-foreground">PORC. C/ IVA</span>
                    <span className="tabular-nums">{participacionConIvaPct}%</span>
                  </div>
                </div>
                <FilaFiltrosDesplegables columnas={4}>
                  <FiltroIndividualContainer
                    className={cn(FILTER_SELECT_WRAPPER_CLASS, "relative")}
                    activo={pagoIds.length > 0}
                    onLimpiar={() => cambiarFormasPago([])}
                  >
                    <FiltroMultiSelect
                      opciones={opcionesFormaPago}
                      selected={pagoIds}
                      onChange={cambiarFormasPago}
                      placeholder="FORMA PAGO"
                      ariaLabel="Forma de pago"
                    />
                  </FiltroIndividualContainer>

                  <FiltroIndividualContainer
                    className={cn(FILTER_SELECT_WRAPPER_CLASS, "relative")}
                    activo={entidadIds.length > 0}
                    onLimpiar={() => cambiarEntidades([])}
                  >
                    <FiltroMultiSelect
                      opciones={opcionesEntidad}
                      selected={entidadIds}
                      onChange={cambiarEntidades}
                      placeholder="ENTIDAD"
                      ariaLabel="Entidad"
                    />
                  </FiltroIndividualContainer>

                  <FiltroIndividualContainer
                    className={cn(FILTER_SELECT_WRAPPER_CLASS, "relative")}
                    activo={cuotasSel.length > 0}
                    onLimpiar={() => setCuotasSel([])}
                  >
                    <FiltroMultiSelect
                      opciones={opcionesCuota}
                      selected={cuotasSel}
                      onChange={setCuotasSel}
                      placeholder="CUOTAS"
                      ariaLabel="Cuotas"
                    />
                  </FiltroIndividualContainer>
                  <Button
                    type="button"
                    className="h-10 w-full font-semibold uppercase"
                    onClick={ordenarFormasPago}
                  >
                    Ordenar
                  </Button>
                </FilaFiltrosDesplegables>
              </div>
              <div className={cn(FILTER_INLINE_ACTION_SLOT_CLASS, "shrink-0 gap-2")}>
                <LimpiarFiltrosButton onClick={limpiarFiltros} />
              </div>
            </FilterRowSelection>
          </FilterBar>
        }
        filtersAriaLabel="Configuración de margen contribución"
      >
        <div className="flex min-h-0 flex-1 flex-col">
          <div className="flex min-h-0 flex-1 flex-col">
            <TablaFinAnaMcResumenFormasPago
              columnas={columnasVisuales}
              columnasParaPromedio={todasLasColumnas}
              descuentoPctPorColumna={inputs.descuentoPctPorColumna}
              onDescuentoColumnaChange={cambiarDescuentoColumna}
              porcUtilidadPct={porcUtilidadPct}
              pxLista={formulaParams.pxListaCIva}
              formulaParams={formulaParams}
              participacionConIvaPct={participacionConIvaPct}
              participacionSinIvaPct={participacionSinIvaPct}
              ordenIds={ordenIds}
            />
          </div>
          <button
            type="button"
            className="h-10 shrink-0 bg-primary text-sm font-bold uppercase tracking-wide text-primary-foreground"
            aria-expanded={graficoAbierto}
            onClick={() => setGraficoAbierto((abierto) => !abierto)}
          >
            VER GRÁFICO
          </button>
        </div>
      </ClassicFilteredTableLayout>

      <GestionCxYFormulasMargenContribucionModal
        open={modalCxFormulasAbierto}
        onOpenChange={setModalCxFormulasAbierto}
        formulaParams={formulaParams}
      />

      <GestionarCategoriasMargenContribucionModal
        open={modalCategoriasAbierto}
        onOpenChange={setModalCategoriasAbierto}
        esEditor={esEditor}
        onGuardado={() => {
          router.refresh();
        }}
      />
    </>
  );
}
