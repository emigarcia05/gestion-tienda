"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowDownWideNarrow, Calculator, RefreshCw, Tags } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import AppModal from "@/components/shared/AppModal";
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
  escalaCategoriaDesdeMcBrutoConIva,
  mcPonderadoEnPorcUtilidadMargenContribucion,
  MC_GRAFICO_PORC_UTILIDAD_MAX,
  MC_GRAFICO_PORC_UTILIDAD_MIN,
  serieMcPonderadoVsPorcUtilidadMargenContribucion,
} from "@/lib/finAnaMargenContribucion";
import {
  forzarMarcacionCategoriasMc,
  validarContinuidadRangosMcCategorias,
} from "@/lib/finAnaMcCategorias";
import {
  guardarDescuentoMargenContribucionAction,
  guardarParticipacionConIvaAction,
  guardarParticipacionMargenContribucionAction,
  listarFinAnaMcCategoriasAction,
  reemplazarFinAnaMcCategoriasAction,
  simularMcPondPromedioAction,
} from "@/actions/finAnaMargenContribucion";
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
import type { DescuentosMargenContribucionMap, ParticipacionMargenContribucionMap } from "@/services/margenContribucionDesc.service";
import {
  BTN_W_FULL_JUSTIFY_START_CLASS,
  FILTROS_CONTENEDOR_TIENDA_CARD_CLASS,
  FLEX_MIN_H_0_FLEX_1_COL_CLASS,
  MIN_H_0_FLEX_1_CLASS,
  SHRINK_0_GAP_2_CLASS,
  TEXT_CENTER_SM_FONT_SEMIBOLD_CLASS,
  TEXT_SM_FOREGROUND_CLASS,
} from "@/lib/ui-classes";

/** Espera tras el último dígito antes de guardar el DESC. (evita guardar cada tecla). */
const DESCUENTO_GUARDADO_DEBOUNCE_MS = 500;

interface Props {
  filasCostosFinancieros: FinAnaCosFinaItem[];
  descuentosPorColumna: DescuentosMargenContribucionMap;
  participacionPctPorColumna: ParticipacionMargenContribucionMap;
  formulas: FinAnaMcFormulaItem[];
  categoriasMc: FinAnaMcCategoriaItem[];
  participacionConIvaPctInicial: number;
  esEditor: boolean;
}

/** Ocho columnas iguales: etiqueta, recuadro, y así con los cuatro datos. */
const GRILLA_FILTROS_MC_CLASS =
  "grid w-max grid-cols-[repeat(8,8rem)] items-center gap-x-3";

function EtiquetaFiltroMc({ arriba, abajo }: { arriba: string; abajo: string }) {
  return (
    <span className="text-center text-sm font-bold leading-tight text-muted-foreground">
      <span className="block whitespace-nowrap">{arriba}</span>
      <span className="block whitespace-nowrap">{abajo}</span>
    </span>
  );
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
  participacionPctPorColumna,
  formulas,
  categoriasMc,
  participacionConIvaPctInicial,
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
  const [participacionPorColumna, setParticipacionPorColumna] = useState(
    participacionPctPorColumna
  );
  const guardadosPendientesRef = useRef(
    new Map<string, { timer: ReturnType<typeof setTimeout>; descuentoPct: number }>()
  );
  const participacionPendienteRef = useRef(
    new Map<string, { timer: ReturnType<typeof setTimeout>; participacionPct: number }>()
  );
  const ivaPendienteRef = useRef<{
    timer: ReturnType<typeof setTimeout>;
    participacionConIvaPct: number;
  } | null>(null);

  useEffect(() => {
    const pendientes = guardadosPendientesRef.current;
    const participaciones = participacionPendienteRef.current;
    return () => {
      for (const [cxFinId, { timer, descuentoPct }] of pendientes) {
        clearTimeout(timer);
        void guardarDescuentoMargenContribucionAction({ cxFinId, descuentoPct });
      }
      pendientes.clear();
      for (const [cxFinId, { timer, participacionPct }] of participaciones) {
        clearTimeout(timer);
        void guardarParticipacionMargenContribucionAction({ cxFinId, participacionPct });
      }
      participaciones.clear();
      const iva = ivaPendienteRef.current;
      if (iva) {
        clearTimeout(iva.timer);
        ivaPendienteRef.current = null;
        void guardarParticipacionConIvaAction({
          participacionConIvaPct: iva.participacionConIvaPct,
        });
      }
    };
  }, []);
  const [modalCxFormulasAbierto, setModalCxFormulasAbierto] = useState(false);
  const [modalCategoriasAbierto, setModalCategoriasAbierto] = useState(false);
  const [graficoAbierto, setGraficoAbierto] = useState(false);
  const [confirmarActualizar, setConfirmarActualizar] = useState(false);
  const [actualizandoMarcacion, setActualizandoMarcacion] = useState(false);

  /** Filtros sin valor por defecto. */
  const [porcUtilidadPct, setPorcUtilidadPct] = useState<number | null>(null);
  const [participacionConIvaPct, setParticipacionConIvaPct] = useState(
    participacionConIvaPctInicial
  );
  const participacionSinIvaPct = 100 - participacionConIvaPct;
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
  /** Suma del % de cada forma habilitada. Actualizar solo corre si es 100. */
  const participacionFormasPct = useMemo(
    () =>
      todasLasColumnas.reduce(
        (suma, columna) => suma + (participacionPorColumna[columna.id] ?? 0),
        0
      ),
    [todasLasColumnas, participacionPorColumna]
  );
  const participacionFormasCompleta = participacionFormasPct === 100;
  const contextoCategorias = useMemo(
    () => ({
      columnas: todasLasColumnas,
      descuentoPctPorColumna: inputs.descuentoPctPorColumna,
      pxLista: formulaParams.pxListaCIva,
      formulas: formulaParams,
    }),
    [todasLasColumnas, inputs.descuentoPctPorColumna, formulaParams]
  );

  async function confirmarActualizarMarcacion() {
    if (!esEditor || actualizandoMarcacion || !participacionFormasCompleta) return;
    const escala = escalaCategoriaDesdeMcBrutoConIva(contextoCategorias);
    if (!escala) {
      toast.error("Hace falta al menos una forma de pago habilitada.");
      return;
    }
    setActualizandoMarcacion(true);
    try {
      const listado = await listarFinAnaMcCategoriasAction();
      if (!listado.ok) {
        toast.error(listado.error ?? "No se pudieron leer las categorías.");
        return;
      }
      const categorias = forzarMarcacionCategoriasMc(listado.data, escala);
      if (!categorias) {
        toast.error("No se pudo calcular la marcación con los datos de ahora.");
        return;
      }
      const errorLocal = validarContinuidadRangosMcCategorias(categorias);
      if (errorLocal) {
        toast.error(errorLocal);
        return;
      }
      const guardado = await reemplazarFinAnaMcCategoriasAction({ categorias });
      if (!guardado.ok) {
        toast.error(guardado.error ?? "No se pudo guardar la marcación.");
        return;
      }
      for (const { timer } of participacionPendienteRef.current.values()) {
        clearTimeout(timer);
      }
      participacionPendienteRef.current.clear();
      if (ivaPendienteRef.current) {
        clearTimeout(ivaPendienteRef.current.timer);
        ivaPendienteRef.current = null;
      }
      const simulado = await simularMcPondPromedioAction({
        participacionConIvaPct,
        participaciones: todasLasColumnas.map((columna) => ({
          cxFinId: columna.id,
          participacionPct: participacionPorColumna[columna.id] ?? 0,
        })),
      });
      if (!simulado.ok) {
        toast.error(simulado.error ?? "No se pudo guardar el M.C. POND. PROM.");
        return;
      }
      toast.success(
        `Marcación actualizada. Quedaron ${simulado.data.filas} filas de M.C. POND. PROM.`
      );
      setConfirmarActualizar(false);
      router.refresh();
    } finally {
      setActualizandoMarcacion(false);
    }
  }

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

  function cambiarParticipacionConIva(participacionConIvaPct: number) {
    setParticipacionConIvaPct(participacionConIvaPct);
    if (ivaPendienteRef.current) clearTimeout(ivaPendienteRef.current.timer);
    const timer = setTimeout(async () => {
      ivaPendienteRef.current = null;
      const res = await guardarParticipacionConIvaAction({ participacionConIvaPct });
      if (!res.ok) toast.error(res.error ?? "No se pudo guardar el % de IVA.");
    }, DESCUENTO_GUARDADO_DEBOUNCE_MS);
    ivaPendienteRef.current = { timer, participacionConIvaPct };
  }

  function cambiarParticipacionColumna(columnaId: string, participacionPct: number) {
    setParticipacionPorColumna((prev) => ({ ...prev, [columnaId]: participacionPct }));
    const pendientes = participacionPendienteRef.current;
    const anterior = pendientes.get(columnaId);
    if (anterior) clearTimeout(anterior.timer);
    const timer = setTimeout(async () => {
      pendientes.delete(columnaId);
      const res = await guardarParticipacionMargenContribucionAction({
        cxFinId: columnaId,
        participacionPct,
      });
      if (!res.ok) toast.error(res.error ?? "No se pudo guardar la participación.");
    }, DESCUENTO_GUARDADO_DEBOUNCE_MS);
    pendientes.set(columnaId, { timer, participacionPct });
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
              <div className="flex min-h-0 flex-1 flex-col px-4 py-3">
                <GraficoMcVsPorcUtilidad
                  series={graficoMc.series}
                  porcUtilidadMarca={graficoMc.porcUtilidadMarca}
                  revisionFiltros={graficoMc.revisionFiltros}
                  categoriasMc={categoriasMc}
                  className={MIN_H_0_FLEX_1_CLASS}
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
              className={BTN_W_FULL_JUSTIFY_START_CLASS}
              onClick={() => setModalCategoriasAbierto(true)}
            />
            <ToolbarActionButton
              label="Info Cx. & Formulas"
              icon={<Calculator />}
              className={BTN_W_FULL_JUSTIFY_START_CLASS}
              onClick={() => setModalCxFormulasAbierto(true)}
            />
            <ToolbarActionButton
              label="Ordenar"
              icon={<ArrowDownWideNarrow />}
              className={BTN_W_FULL_JUSTIFY_START_CLASS}
              onClick={ordenarFormasPago}
            />
            {esEditor ? (
              <ToolbarActionButton
                label="Actualizar"
                icon={<RefreshCw />}
                className={BTN_W_FULL_JUSTIFY_START_CLASS}
                disabled={
                  actualizandoMarcacion ||
                  todasLasColumnas.length === 0 ||
                  !participacionFormasCompleta
                }
                title={
                  participacionFormasCompleta
                    ? "Reescribe la marcación con el % de IVA y la participación de cada forma."
                    : "La suma de los % de las formas de pago tiene que ser 100."
                }
                onClick={() => setConfirmarActualizar(true)}
              />
            ) : null}
          </>
        }
        filters={
          <FilterBar className={FILTROS_CONTENEDOR_TIENDA_CARD_CLASS}>
            <FilterRowSelection className="flex-nowrap items-start">
              <div className="flex min-w-0 flex-1 flex-col gap-3">
                <FilaFiltrosDesplegables columnas={5}>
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
                </FilaFiltrosDesplegables>
                <div className={GRILLA_FILTROS_MC_CLASS}>
                  <EtiquetaFiltroMc arriba="MARCACION" abajo="(SIN IVA)" />
                  <PorcentajeEnteroMaskInput
                    value={porcUtilidadPct}
                    emptyWhenNull
                    min={MC_GRAFICO_PORC_UTILIDAD_MIN}
                    max={MC_GRAFICO_PORC_UTILIDAD_MAX}
                    onValueChange={setPorcUtilidadPct}
                    onEmpty={() => setPorcUtilidadPct(null)}
                    sufijoEnTexto
                    className="input-filtro-unificado flex items-center justify-center rounded-md border border-primary bg-transparent"
                    inputClassName={TEXT_CENTER_SM_FONT_SEMIBOLD_CLASS}
                    aria-label="Marcación sin IVA"
                    title={`Marcación sin IVA (CX MERCADERÍA), entero de ${MC_GRAFICO_PORC_UTILIDAD_MIN} a ${MC_GRAFICO_PORC_UTILIDAD_MAX} %`}
                    disabled={!esEditor}
                  />
                  <EtiquetaFiltroMc arriba="% VTA." abajo="(CON IVA)" />
                  <PorcentajeEnteroMaskInput
                    value={participacionConIvaPct}
                    min={0}
                    max={100}
                    onValueChange={cambiarParticipacionConIva}
                    sufijoEnTexto
                    className="input-filtro-unificado flex items-center justify-center rounded-md border border-primary bg-transparent"
                    inputClassName={TEXT_CENTER_SM_FONT_SEMIBOLD_CLASS}
                    aria-label="Porcentaje de ventas con IVA"
                    title="Parte de las ventas con IVA. Sin IVA es el complemento a 100."
                  />
                  <EtiquetaFiltroMc arriba="% VTA." abajo="(SIN IVA)" />
                  <div
                    className="input-filtro-unificado flex items-center justify-center text-center text-sm font-semibold tabular-nums"
                    aria-label="Porcentaje de ventas sin IVA"
                    title="100 − % C/ IVA"
                  >
                    {participacionSinIvaPct}%
                  </div>
                  <EtiquetaFiltroMc arriba="% FORMA" abajo="DE PAGO" />
                  <div
                    className="input-filtro-unificado flex items-center justify-center text-center text-sm font-semibold tabular-nums"
                    aria-label="Porcentaje de formas de pago"
                    title="Suma del % de cada forma de pago. Actualizar solo corre si es 100."
                  >
                    {participacionFormasPct}%
                  </div>
                </div>
              </div>
              <div className={cn(FILTER_INLINE_ACTION_SLOT_CLASS, SHRINK_0_GAP_2_CLASS)}>
                <LimpiarFiltrosButton onClick={limpiarFiltros} />
              </div>
            </FilterRowSelection>
          </FilterBar>
        }
        filtersAriaLabel="Configuración de margen contribución"
      >
        <div className={FLEX_MIN_H_0_FLEX_1_COL_CLASS}>
          <div className={FLEX_MIN_H_0_FLEX_1_COL_CLASS}>
            <TablaFinAnaMcResumenFormasPago
              columnas={columnasVisuales}
              columnasParaPromedio={todasLasColumnas}
              descuentoPctPorColumna={inputs.descuentoPctPorColumna}
              onDescuentoColumnaChange={cambiarDescuentoColumna}
              participacionPctPorColumna={participacionPorColumna}
              onParticipacionColumnaChange={cambiarParticipacionColumna}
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

      <Dialog
        open={confirmarActualizar}
        onOpenChange={(open) => {
          if (!actualizandoMarcacion) setConfirmarActualizar(open);
        }}
      >
        <AppModal
          title="ACTUALIZAR MARCACIÓN"
          size="sm"
          actions={
            <>
              <Button
                type="button"
                variant="outline"
                disabled={actualizandoMarcacion}
                onClick={() => setConfirmarActualizar(false)}
              >
                Cancelar
              </Button>
              <Button
                type="button"
                disabled={actualizandoMarcacion || !participacionFormasCompleta}
                onClick={() => void confirmarActualizarMarcacion()}
              >
                {actualizandoMarcacion ? "Actualizando..." : "Actualizar"}
              </Button>
            </>
          }
        >
          <p className={TEXT_SM_FOREGROUND_CLASS}>
            Se usa el % de IVA de esta pantalla ({participacionConIvaPct}% con
            IVA, {participacionSinIvaPct}% sin IVA) y la participación de cada
            forma de pago. Con eso se guarda una fila por marcación, de 0 a
            300, con su categoría y el M.C. POND. PROM. El ítem queda vinculado
            por su marcación: si la cambiás, usa la fila de ese número. También
            se recalculan la marcación mínima y máxima de las categorías. Si
            cambia un descuento, el costo financiero, las categorías, el % de
            IVA o la participación de una forma, hay que actualizar de nuevo.
          </p>
        </AppModal>
      </Dialog>

      <GestionarCategoriasMargenContribucionModal
        open={modalCategoriasAbierto}
        onOpenChange={setModalCategoriasAbierto}
        esEditor={esEditor}
        contexto={contextoCategorias}
        onGuardado={() => {
          router.refresh();
        }}
      />
    </>
  );
}
