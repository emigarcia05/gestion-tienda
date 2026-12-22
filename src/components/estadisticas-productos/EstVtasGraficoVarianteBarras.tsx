"use client";

import { useMemo, useState } from "react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { totalUnidadesGraficoEstVtas } from "@/lib/estVtasAgregar";
import {
  etiquetaEstVtasDimension,
  opcionesDesgloseEstVtas,
  opcionesDimensionEstVtas,
  type EstVtasBarraDimension,
  type EstVtasDesglose,
  type EstVtasDimensionGrafico,
  type EstVtasGrupoDimension,
  type EstVtasSeleccionDesglose,
} from "@/lib/estVtasTypes";
import {
  ORDENES_BARRAS_VTAS,
  compararBarrasVtas,
  type OrdenBarrasVtas,
} from "@/lib/estVtasOrdenBarras";
import {
  fmtCantidadEstadistica,
  fmtIngresosEstadistica,
  fmtPctMcProyeccion,
  fmtPctParticipacion,
} from "@/lib/format";
import { Trash2 } from "lucide-react";

interface Props {
  barras: EstVtasBarraDimension[];
  /**
   * Desglose jerárquico del gráfico 1 (categoría → hijos).
   * Si hay grupos, se renderizan en lugar de `barras` planas.
   */
  grupos?: EstVtasGrupoDimension[] | null;
  /** Dimensión del eje Y (producto o sucursal). */
  dimension: EstVtasDimensionGrafico;
  onDimensionChange: (dimension: EstVtasDimensionGrafico) => void;
  /** Categoría de la dimensión seleccionada (modo 1 dimensión). */
  seleccionada?: string | null;
  onSeleccionar?: (etiqueta: string | null) => void;
  /** Selección categoría + hijo (modo desglose). */
  seleccionDesglose?: EstVtasSeleccionDesglose | null;
  onSeleccionarDesglose?: (sel: EstVtasSeleccionDesglose | null) => void;
  /**
   * Mensaje cuando no hay barras por falta de selección en el gráfico padre
   * (gráfico dependiente). Si no hay, se usan los vacíos de ventas/filtros.
   */
  vacioPorDependencia?: string | null;
  /** True si no hay unidades cargadas. */
  sinVentasCargadas?: boolean;
  /** Aria del Select de dimensión (distinguir gráfico 1 vs 2). */
  ariaLabelDimension?: string;
  /** Dimensiones que no se ofrecen (ya las usa el gráfico padre). */
  excluirDimensiones?: readonly EstVtasDimensionGrafico[];
  /** Desglose. Solo si se pasa `onDesgloseChange`. */
  desglose?: EstVtasDesglose;
  onDesgloseChange?: (desglose: EstVtasDesglose) => void;
  /** Aria del Select de desglose. */
  ariaLabelDesglose?: string;
  /** INGRESOS de Proyecciones: la columna muestra pesos, no unidades. */
  enPesos?: boolean;
  /** M.C. de Proyecciones: la columna muestra el porcentaje, no los pesos. */
  enPorcentaje?: boolean;
  /** Vacío cuando no hay pesos de la base. Si falta, usa el de ingresos. */
  mensajeSinCargadas?: string;
  className?: string;
}

/** Misma grilla que cada fila: 15 % etiquetas · barras + Un. / %. */
const EST_VTAS_FILA_GRID_CLASS =
  "grid grid-cols-[minmax(0,15%)_minmax(0,1fr)] items-center gap-x-2";
const EST_VTAS_VALORES_WRAP_CLASS =
  "flex shrink-0 items-center justify-end gap-1";
const EST_VTAS_COL_UN_CLASS = "w-12 text-center leading-none tabular-nums";
const EST_VTAS_COL_PESOS_CLASS = "w-[3.75rem] text-center leading-none tabular-nums";
const EST_VTAS_COL_MC_PCT_CLASS = "w-[3.25rem] text-center leading-none tabular-nums";
const EST_VTAS_COL_PCT_CLASS = "w-9 text-center leading-none tabular-nums";

function claseColumnaValor(enPesos: boolean, enPorcentaje: boolean): string {
  if (enPorcentaje) return EST_VTAS_COL_MC_PCT_CLASS;
  if (enPesos) return EST_VTAS_COL_PESOS_CLASS;
  return EST_VTAS_COL_UN_CLASS;
}

function textoValor(unidades: number, enPesos: boolean, enPorcentaje: boolean): string {
  if (enPorcentaje) return fmtPctMcProyeccion(unidades);
  if (enPesos) return fmtIngresosEstadistica(unidades);
  return fmtCantidadEstadistica(unidades);
}

/** Encabezados Un. / % alineados a las columnas de valor (sticky sobre el scroll). */
function renderEncabezadosUnPct(enPesos = false, enPorcentaje = false) {
  return (
    <div
      className={cn(
        EST_VTAS_FILA_GRID_CLASS,
        "sticky top-0 z-10 h-5 bg-card"
      )}
      aria-hidden
    >
      <span className="min-w-0" />
      <div className="flex min-w-0 items-center gap-2">
        <div className="min-w-0 flex-1" />
        <span className={EST_VTAS_VALORES_WRAP_CLASS}>
          <span
            className={cn(
              claseColumnaValor(enPesos, enPorcentaje),
              "text-[9px] font-bold uppercase tracking-wide text-foreground"
            )}
          >
            {enPorcentaje ? "%" : enPesos ? "M" : "Un."}
          </span>
          {enPorcentaje ? null : (
            <span
              className={cn(
                EST_VTAS_COL_PCT_CLASS,
                "text-[9px] font-bold uppercase tracking-wide text-foreground"
              )}
            >
              %
            </span>
          )}
        </span>
      </div>
    </div>
  );
}

/** Un. + participación (sin sufijo `%`: va en el encabezado de columna). */
function renderValorConPct(
  unidades: number,
  totalFiltrado: number,
  enPesos = false,
  enPorcentaje = false
) {
  const pct = fmtPctParticipacion(unidades, totalFiltrado, false);
  return (
    <span className={EST_VTAS_VALORES_WRAP_CLASS}>
      <span
        className={cn(
          claseColumnaValor(enPesos, enPorcentaje),
          "text-[11px] text-foreground"
        )}
      >
        {textoValor(unidades, enPesos, enPorcentaje)}
      </span>
      {enPorcentaje ? null : (
        <span
          className={cn(EST_VTAS_COL_PCT_CLASS, "text-[11px] text-foreground")}
        >
          {pct}
        </span>
      )}
    </span>
  );
}

function ariaUnidadesConPct(
  unidades: number,
  totalFiltrado: number,
  prefijo: string,
  enPesos = false,
  enPorcentaje = false
): string {
  if (enPorcentaje) {
    return `${prefijo}: ${fmtPctMcProyeccion(unidades)} %`;
  }
  const pct = fmtPctParticipacion(unidades, totalFiltrado);
  const medida = enPesos ? "millones" : "unidades vendidas";
  const base = `${prefijo}: ${textoValor(unidades, enPesos, false)} ${medida}`;
  return pct ? `${base} (${pct})` : base;
}

function titleUnidadesConPct(
  etiqueta: string,
  unidades: number,
  totalFiltrado: number,
  enPorcentaje = false,
  enPesos = false
): string {
  if (enPorcentaje) {
    return `${etiqueta}: ${fmtPctMcProyeccion(unidades)} %`;
  }
  const pct = fmtPctParticipacion(unidades, totalFiltrado);
  const base = `${etiqueta}: ${textoValor(unidades, enPesos, false)}`;
  return pct ? `${base} (${pct})` : base;
}

/** Alto de la fila de encabezados Un. / %. */
const EST_VTAS_ENCABEZADO_REM = 1.25;
/** Filas visibles en el viewport del eje Y; el resto scrollea. */
const EST_VTAS_BARRAS_FILAS_VISIBLES = 9;
/** Alto de cada fila (barra + aire entre filas) — modo 1 dimensión. */
const EST_VTAS_BARRAS_FILA_REM = 2;
/** Alto visual de la barra dentro de la fila — modo 1 dimensión. */
const EST_VTAS_BARRAS_ALTO_CLASS = "h-3.5";
/** Alto de fila del hijo: un poco más bajo que la barra padre. */
const EST_VTAS_BARRAS_DESGLOSE_FILA_REM = 1.5;
/** Hijo: mismo alto que el padre, color más suave. */
const EST_VTAS_BARRAS_HIJO_ALTO_CLASS = "h-3.5";
const EST_VTAS_BARRAS_HIJO_FILL_CLASS = "bg-primary/40";

/** Clases de SelectTrigger del título/desglose (anulan `main button` en globals). */
const EST_VTAS_SELECT_TITULO_CLASS =
  "est-vtas-select-titulo est-vtas-titulo-pildora h-auto max-w-none rounded-full border-0 bg-primary px-3 text-[11px] font-bold uppercase tracking-wide text-primary-foreground shadow-sm hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring/40 [&_svg]:size-3 [&_svg]:opacity-100 [&_svg]:text-primary-foreground";

const EST_VTAS_SELECT_DESGLOSE_CLASS =
  "est-vtas-select-desglose h-auto w-auto max-w-full gap-1 rounded-md border border-primary/40 bg-transparent px-2 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground shadow-none hover:bg-primary/5 focus-visible:ring-1 focus-visible:ring-ring/40 [&_svg]:size-3 [&_svg]:opacity-70";

/** Tres letras de la etiqueta del hijo. El nombre completo va en el tooltip. */
function resumenTresLetras(etiqueta: string): string {
  const letras = etiqueta.replace(/[^0-9A-Za-zÁÉÍÓÚÜÑáéíóúüñ]/g, "");
  const base = (letras.length > 0 ? letras : etiqueta.trim()).slice(0, 3);
  return base.toLocaleUpperCase("es-AR");
}

function anchoBarraPct(unidades: number, max: number): number {
  if (max <= 0 || unidades <= 0) return 0;
  return Math.max((unidades / max) * 100, 2);
}

/**
 * Barras horizontales: eje Y = dimensión elegida, eje X = Un. vendidas.
 * Título = Select píldora primary de ancho fijo (igual que Top 10 / Mes).
 * Desglose = Select con borde primary suave; basura para volver a SIN DESGLOSE.
 * Solo las barras son clicables (no las etiquetas).
 * Layout: 15% etiquetas · 85% barras (+ Un. / %); viewport de 9 filas con scroll.
 * Encabezados Un. / % fijos; el valor de % no lleva sufijo.
 * Con desglose: barra padre en `bg-primary` y cada hijo un poco a la derecha,
 * con 3 letras y el nombre completo en el tooltip. Sin leyenda.
 */
export default function EstVtasGraficoVarianteBarras({
  barras,
  grupos = null,
  dimension,
  onDimensionChange,
  seleccionada = null,
  onSeleccionar,
  seleccionDesglose = null,
  onSeleccionarDesglose,
  vacioPorDependencia = null,
  sinVentasCargadas = false,
  ariaLabelDimension = "Dimensión del eje Y",
  excluirDimensiones,
  desglose = "ninguno",
  onDesgloseChange,
  ariaLabelDesglose = "Desglose",
  enPesos = false,
  enPorcentaje = false,
  mensajeSinCargadas,
  className,
}: Props) {
  const [orden, setOrden] = useState<OrdenBarrasVtas>("mayor");
  const barrasOrdenadas = useMemo(
    () => [...barras].sort((a, b) => compararBarrasVtas(
      { valor: a.unidades, etiqueta: a.etiqueta },
      { valor: b.unidades, etiqueta: b.etiqueta },
      orden
    )),
    [barras, orden]
  );
  const gruposOrdenados = useMemo(() => {
    if (!grupos) return null;
    return [...grupos]
      .map((grupo) => ({
        ...grupo,
        hijos: [...grupo.hijos].sort((a, b) => compararBarrasVtas(
          { valor: a.unidades, etiqueta: a.etiqueta },
          { valor: b.unidades, etiqueta: b.etiqueta },
          orden
        )),
      }))
      .sort((a, b) => compararBarrasVtas(
        { valor: a.unidades, etiqueta: a.etiqueta },
        { valor: b.unidades, etiqueta: b.etiqueta },
        orden
      ));
  }, [grupos, orden]);
  const modoGrupos = Boolean(gruposOrdenados && gruposOrdenados.length > 0);
  const filasPlanas = modoGrupos ? [] : barrasOrdenadas;
  const max = modoGrupos
    ? (gruposOrdenados ?? []).reduce((m, g) => Math.max(m, g.unidades), 0)
    : filasPlanas.reduce((m, b) => Math.max(m, b.unidades), 0);
  const totalFiltrado = totalUnidadesGraficoEstVtas({
    barras: filasPlanas,
    grupos: modoGrupos ? gruposOrdenados : null,
  });
  const vacio = modoGrupos
    ? !gruposOrdenados || gruposOrdenados.length === 0
    : filasPlanas.length === 0;
  const labelDimension = etiquetaEstVtasDimension(dimension);
  const seleccionablePlano = typeof onSeleccionar === "function";
  const seleccionableDesglose = typeof onSeleccionarDesglose === "function";
  const plotHeightRem =
    EST_VTAS_BARRAS_FILAS_VISIBLES * EST_VTAS_BARRAS_FILA_REM +
    (vacio ? 0 : EST_VTAS_ENCABEZADO_REM);
  const conDesglose = typeof onDesgloseChange === "function";
  const opcionesDimension = opcionesDimensionEstVtas(desglose).filter(
    (opt) => !excluirDimensiones?.includes(opt.value)
  );
  const opcionesDesglose = opcionesDesgloseEstVtas(dimension).filter((opt) => {
    if (opt.value === "ninguno") return true;
    return !excluirDimensiones?.includes(opt.value);
  });

  function handleBarraPlanaClick(etiqueta: string) {
    if (!onSeleccionar) return;
    onSeleccionar(seleccionada === etiqueta ? null : etiqueta);
  }

  function handleBarraDesgloseClick(sel: EstVtasSeleccionDesglose) {
    if (!onSeleccionarDesglose) return;
    const misma =
      seleccionDesglose &&
      seleccionDesglose.categoriaId === sel.categoriaId &&
      seleccionDesglose.hijoId === sel.hijoId;
    onSeleccionarDesglose(misma ? null : sel);
  }

  function renderPista(
    widthPct: number,
    fillClass: string,
    ariaHidden: boolean,
    altoClass: string = EST_VTAS_BARRAS_ALTO_CLASS
  ) {
    return (
      <div
        className="min-w-0 flex-1 overflow-hidden rounded-full bg-muted/35"
        aria-hidden={ariaHidden ? true : undefined}
      >
        <div
          className={cn(
            "rounded-full transition-[width] duration-200 ease-out",
            altoClass,
            fillClass
          )}
          style={{ width: `${widthPct}%` }}
        />
      </div>
    );
  }

  return (
    <section
      className={cn(
        "flex min-h-0 min-w-0 flex-col gap-2 rounded-lg border border-border bg-card p-4 shadow-sm",
        className
      )}
      aria-label={
        modoGrupos
          ? `Unidades vendidas por ${labelDimension.toLowerCase()} con desglose`
          : `Unidades vendidas por ${labelDimension.toLowerCase()}`
      }
    >
      <header className="grid w-full shrink-0 grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-start gap-y-0.5">
        <div className="flex justify-start">
          <Select
            value={orden}
            onValueChange={(valor) => {
              const siguiente = ORDENES_BARRAS_VTAS.find((item) => item.id === valor);
              if (siguiente) setOrden(siguiente.id);
            }}
          >
            <SelectTrigger
              size="sm"
              className="est-vtas-ordenar gap-1 [&_svg]:size-3 [&_svg]:opacity-70"
              aria-label="Orden de las barras"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent position="popper" side="bottom" align="start" className="select-content-filtro">
              {ORDENES_BARRAS_VTAS.map((item) => (
                <SelectItem key={item.id} value={item.id}>
                  {item.etiqueta}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex min-w-0 flex-col items-center gap-0.5">
        <Select
          value={dimension}
          onValueChange={(v) => onDimensionChange(v as EstVtasDimensionGrafico)}
        >
          <SelectTrigger
            size="sm"
            aria-label={ariaLabelDimension}
            className={EST_VTAS_SELECT_TITULO_CLASS}
          >
            <SelectValue placeholder="RUBRO" />
          </SelectTrigger>
          <SelectContent
            position="popper"
            side="bottom"
            align="center"
            className="select-content-filtro"
          >
            {opcionesDimension.map((opt) => (
              <SelectItem key={opt.value} value={opt.value}>
                {opt.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {conDesglose ? (
          <div className="flex items-center gap-1">
            <Select
              value={desglose}
              onValueChange={(v) => onDesgloseChange(v as EstVtasDesglose)}
            >
              <SelectTrigger
                size="sm"
                aria-label={ariaLabelDesglose}
                className={EST_VTAS_SELECT_DESGLOSE_CLASS}
              >
                <SelectValue placeholder="SIN DESGLOSE" />
              </SelectTrigger>
              <SelectContent
                position="popper"
                side="bottom"
                align="center"
                className="select-content-filtro"
              >
                {opcionesDesglose.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {desglose !== "ninguno" ? (
              <Button
                type="button"
                variant="primaryIcon"
                size="icon-lg"
                aria-label="Quitar desglose"
                title="Quitar desglose"
                className="est-vtas-desglose-clear-btn"
                onClick={() => onDesgloseChange("ninguno")}
              >
                <Trash2 aria-hidden />
              </Button>
          ) : null}
        </div>
      ) : null}
        </div>
        <span aria-hidden />
      </header>

      <div className="flex min-h-0 flex-1 flex-col">
        <div
          className={cn(
            "overflow-y-auto border-l border-b border-border pl-2 pr-1.5",
            vacio && "flex items-center justify-center"
          )}
          style={{ height: `${plotHeightRem}rem` }}
        >
          {vacio ? (
            <p className="max-w-[16rem] px-2 text-center text-xs text-muted-foreground">
              {vacioPorDependencia
                ? vacioPorDependencia
                : sinVentasCargadas
                  ? enPorcentaje || enPesos
                    ? (mensajeSinCargadas ?? "No hay ingresos para la base.")
                    : "No hay unidades vendidas cargadas."
                  : "No hay ventas para los filtros o el periodo seleccionados. Probá otra fecha con datos cargados."}
            </p>
          ) : (
            <>
              {renderEncabezadosUnPct(enPesos, enPorcentaje)}
              {modoGrupos && gruposOrdenados ? (
            <div className="flex flex-col py-0.5">
              {gruposOrdenados.map((g) => {
                const padreActivo =
                  seleccionada === g.etiqueta &&
                  seleccionDesglose?.categoriaId !== g.id;
                const anchoPadre = anchoBarraPct(g.unidades, max);
                const pistaPadre = renderPista(
                  anchoPadre,
                  "bg-primary",
                  seleccionablePlano
                );
                return (
                  <div
                    key={g.id}
                    className="flex flex-col"
                    role="group"
                    aria-label={g.etiqueta}
                  >
                    <div
                      className={EST_VTAS_FILA_GRID_CLASS}
                      style={{ height: `${EST_VTAS_BARRAS_FILA_REM}rem` }}
                    >
                      <span
                        className="min-w-0 truncate pr-0.5 text-right text-[11px] font-medium uppercase leading-tight text-foreground"
                        title={g.etiqueta}
                      >
                        {g.etiqueta}
                      </span>
                      <div className="flex min-w-0 items-center gap-2">
                        {seleccionablePlano ? (
                          <button
                            type="button"
                            aria-pressed={padreActivo}
                            aria-label={ariaUnidadesConPct(
                              g.unidades,
                              totalFiltrado,
                              g.etiqueta,
                              enPesos,
                              enPorcentaje
                            )}
                            title={titleUnidadesConPct(
                              g.etiqueta,
                              g.unidades,
                              totalFiltrado,
                              enPorcentaje,
                              enPesos
                            )}
                            onClick={() => handleBarraPlanaClick(g.etiqueta)}
                            className={cn(
                              "est-vtas-barra-btn flex min-w-0 flex-1 items-center border-0 bg-transparent p-0",
                              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-offset-1",
                              padreActivo &&
                                "rounded-full ring-2 ring-primary/70 ring-offset-1 ring-offset-card"
                            )}
                          >
                            {pistaPadre}
                          </button>
                        ) : (
                          <div
                            className="flex min-w-0 flex-1 items-center"
                            role="img"
                            aria-label={ariaUnidadesConPct(
                              g.unidades,
                              totalFiltrado,
                              g.etiqueta,
                              enPesos,
                              enPorcentaje
                            )}
                            title={titleUnidadesConPct(
                              g.etiqueta,
                              g.unidades,
                              totalFiltrado,
                              enPorcentaje,
                              enPesos
                            )}
                          >
                            {pistaPadre}
                          </div>
                        )}
                        {renderValorConPct(g.unidades, totalFiltrado, enPesos, enPorcentaje)}
                      </div>
                    </div>
                    {g.hijos.map((h) => {
                      const resumen = resumenTresLetras(h.etiqueta);
                      const widthPct = anchoBarraPct(h.unidades, max);
                      const activa =
                        seleccionDesglose?.categoriaId === g.id &&
                        seleccionDesglose.hijoId === h.id;
                      const pista = renderPista(
                        widthPct,
                        EST_VTAS_BARRAS_HIJO_FILL_CLASS,
                        seleccionableDesglose,
                        EST_VTAS_BARRAS_HIJO_ALTO_CLASS
                      );
                      const tituloHijo = titleUnidadesConPct(
                        h.etiqueta,
                        h.unidades,
                        totalFiltrado,
                        enPorcentaje,
                        enPesos
                      );
                      return (
                        <div
                          key={`${g.id}::${h.id}`}
                          className={cn(EST_VTAS_FILA_GRID_CLASS, "pl-4")}
                          style={{
                            height: `${EST_VTAS_BARRAS_DESGLOSE_FILA_REM}rem`,
                          }}
                        >
                          <span
                            className="min-w-0 truncate pr-0.5 text-right text-[11px] font-medium uppercase leading-tight text-foreground"
                            title={h.etiqueta}
                          >
                            {resumen}
                          </span>
                          <div className="flex min-w-0 items-center gap-2">
                            {seleccionableDesglose ? (
                              <button
                                type="button"
                                aria-pressed={activa}
                                aria-label={ariaUnidadesConPct(
                                  h.unidades,
                                  totalFiltrado,
                                  `${g.etiqueta}, ${h.etiqueta}`,
                                  enPesos,
                                  enPorcentaje
                                )}
                                title={tituloHijo}
                                onClick={() =>
                                  handleBarraDesgloseClick({
                                    categoria: g.etiqueta,
                                    categoriaId: g.id,
                                    hijoEtiqueta: h.etiqueta,
                                    hijoId: h.id,
                                  })
                                }
                                className={cn(
                                  "est-vtas-barra-btn flex min-w-0 flex-1 items-center border-0 bg-transparent p-0",
                                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-offset-1",
                                  activa &&
                                    "rounded-full ring-2 ring-primary/70 ring-offset-1 ring-offset-card"
                                )}
                              >
                                {pista}
                              </button>
                            ) : (
                              <div
                                className="flex min-w-0 flex-1 items-center"
                                role="img"
                                aria-label={ariaUnidadesConPct(
                                  h.unidades,
                                  totalFiltrado,
                                  `${g.etiqueta}, ${h.etiqueta}`,
                                  enPesos,
                                  enPorcentaje
                                )}
                                title={tituloHijo}
                              >
                                {pista}
                              </div>
                            )}
                            {renderValorConPct(h.unidades, totalFiltrado, enPesos, enPorcentaje)}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="flex flex-col">
              {filasPlanas.map((b) => {
                const widthPct = anchoBarraPct(b.unidades, max);
                const activa = seleccionada === b.etiqueta;
                const fillClass =
                  b.unidades > 0 ? "bg-primary" : "bg-muted-foreground/20";
                const pista = renderPista(widthPct, fillClass, seleccionablePlano);

                return (
                  <div
                    key={b.id ?? b.etiqueta}
                    className={EST_VTAS_FILA_GRID_CLASS}
                    style={{ height: `${EST_VTAS_BARRAS_FILA_REM}rem` }}
                  >
                    <span
                      className="min-w-0 truncate pr-0.5 text-right text-[11px] font-medium uppercase leading-tight text-foreground"
                      title={b.etiqueta}
                    >
                      {b.etiqueta}
                    </span>

                    <div className="flex min-w-0 items-center gap-2">
                      {seleccionablePlano ? (
                        <button
                          type="button"
                          aria-pressed={activa}
                          aria-label={ariaUnidadesConPct(
                            b.unidades,
                            totalFiltrado,
                            b.etiqueta,
                            enPesos,
                            enPorcentaje
                          )}
                          onClick={() => handleBarraPlanaClick(b.etiqueta)}
                          className={cn(
                            "est-vtas-barra-btn flex min-w-0 flex-1 items-center border-0 bg-transparent p-0",
                            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-offset-1",
                            activa &&
                              "rounded-full ring-2 ring-primary/70 ring-offset-1 ring-offset-card"
                          )}
                        >
                          {pista}
                        </button>
                      ) : (
                        <div
                          className="flex min-w-0 flex-1 items-center"
                          role="img"
                          aria-label={ariaUnidadesConPct(
                            b.unidades,
                            totalFiltrado,
                            b.etiqueta,
                            enPesos,
                            enPorcentaje
                          )}
                        >
                          {pista}
                        </div>
                      )}

                      {renderValorConPct(b.unidades, totalFiltrado, enPesos, enPorcentaje)}
                    </div>
                  </div>
                );
              })}
            </div>
              )}
            </>
          )}
        </div>
        <div className="mt-1.5 flex shrink-0 items-center justify-center gap-1.5">
          <span className="h-0.5 w-5 rounded-full bg-primary" aria-hidden />
          <span className="text-[9px] font-medium uppercase tracking-wide text-muted-foreground">
            Un. Vendidas
          </span>
        </div>
      </div>
    </section>
  );
}
