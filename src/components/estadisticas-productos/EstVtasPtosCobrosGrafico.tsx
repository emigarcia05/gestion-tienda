"use client";

import { useMemo, useState } from "react";
import {
  compararBarrasVtas,
  type OrdenBarrasVtas,
} from "@/lib/estVtasOrdenBarras";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import EstVtasDesgloseClearBtn from "@/components/estadisticas-productos/EstVtasDesgloseClearBtn";
import EstVtasOrdenBarrasSelect from "@/components/estadisticas-productos/EstVtasOrdenBarrasSelect";
import {
  anchoBarraPctEstVtas,
  resumenTresLetrasEstVtas,
} from "@/lib/estVtasGrafico";
import { fmtIngresosEstadistica } from "@/lib/format";
import {
  EST_VTAS_SELECT_DESGLOSE_CLASS,
  EST_VTAS_SELECT_TITULO_CLASS,
  EST_VTAS_BARRA_BTN_CLASS,
  EST_VTAS_COL_HEAD_CLASS,
  EST_VTAS_COL_PCT_CLASS,
  EST_VTAS_COL_PESOS_CLASS,
  EST_VTAS_ETIQUETA_BARRA_CLASS,
  EST_VTAS_FILA_GRID_CLASS,
  EST_VTAS_GRAFICO_HEADER_CLASS,
  EST_VTAS_HEADER_TITULO_COL_CLASS,
  EST_VTAS_LEYENDA_CLASS,
  EST_VTAS_LEYENDA_FILA_CLASS,
  EST_VTAS_LEYENDA_MARCA_CLASS,
  EST_VTAS_PISTA_BARRA_CLASS,
  EST_VTAS_PLOT_SCROLL_CLASS,
  EST_VTAS_STICKY_HEAD_CLASS,
  EST_VTAS_VACIO_MSG_CLASS,
  EST_VTAS_VALORES_WRAP_CLASS,
  FLEX_COL_CLASS,
  FLEX_ITEMS_CENTER_GAP_1_CLASS,
  FLEX_ITEMS_CENTER_JUSTIFY_CENTER_CLASS,
  FLEX_JUSTIFY_START_CLASS,
  FLEX_MIN_H_0_FLEX_1_COL_CLASS,
  FLEX_MIN_W_0_FLEX_1_ITEMS_CENTER_CLASS,
  FLEX_MIN_W_0_ITEMS_CENTER_GAP_2_CLASS,
  MIN_W_0_FLEX_1_CLASS,
  TEXT_11_FOREGROUND_CLASS,
} from "@/lib/ui-classes";
import {
  DIMENSIONES_VTAS_PTOS,
  etiquetaDimensionVtasPtos,
  opcionesDesgloseVtasPtos,
  textoNetoComprobantes,
  type BarraVtasPtos,
  type DesgloseVtasPtos,
  type DimensionVtasPtos,
  type GrupoVtasPtos,
  type SeleccionDesgloseVtasPtos,
} from "@/lib/estVtasIva";
import { fmtPctParticipacion } from "@/lib/format";
import { cn } from "@/lib/utils";

/** Viewport de 9 filas, igual que el gráfico de unidades por rubro. */
const PLOT_HEIGHT_REM = 9 * 2 + 1.25;


interface Props {
  barras: readonly BarraVtasPtos[];
  /** Con desglose, cada barra padre y sus hijos. `null` = barras planas. */
  grupos?: readonly GrupoVtasPtos[] | null;
  dimension: DimensionVtasPtos;
  onDimensionChange: (dimension: DimensionVtasPtos) => void;
  desglose: DesgloseVtasPtos;
  onDesgloseChange: (desglose: DesgloseVtasPtos) => void;
  /** Dimensiones que no se ofrecen (las del otro gráfico). */
  excluirDimensiones?: readonly DimensionVtasPtos[];
  seleccionada?: string | null;
  onSeleccionar?: (id: string) => void;
  seleccionDesglose?: SeleccionDesgloseVtasPtos | null;
  onSeleccionarDesglose?: (sel: SeleccionDesgloseVtasPtos | null) => void;
  /** Denominador del %. En el gráfico 2 es el monto de la barra elegida en el 1. */
  totalPct: number;
  vacioMensaje?: string | null;
  ariaLabelDimension: string;
  ariaLabelDesglose: string;
  /** Importe o unidades, según el filtro de medida. */
  formatearValor?: (n: number) => string;
  /** Encabezado de la columna de valor. `M` o `COMP`. */
  etiquetaColumna?: string;
  className?: string;
}

export default function EstVtasPtosCobrosGrafico({
  barras,
  grupos = null,
  dimension,
  onDimensionChange,
  desglose,
  onDesgloseChange,
  excluirDimensiones = [],
  seleccionada = null,
  onSeleccionar,
  seleccionDesglose = null,
  onSeleccionarDesglose,
  totalPct,
  vacioMensaje = null,
  ariaLabelDimension,
  ariaLabelDesglose,
  formatearValor = fmtIngresosEstadistica,
  etiquetaColumna = "M",
  className,
}: Props) {
  const [orden, setOrden] = useState<OrdenBarrasVtas>("mayor");
  const barrasOrdenadas = useMemo(
    () => [...barras].sort((a, b) => compararBarrasVtas(
      { valor: a.monto, etiqueta: a.etiqueta },
      { valor: b.monto, etiqueta: b.etiqueta },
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
          { valor: a.monto, etiqueta: a.etiqueta },
          { valor: b.monto, etiqueta: b.etiqueta },
          orden
        )),
      }))
      .sort((a, b) => compararBarrasVtas(
        { valor: a.monto, etiqueta: a.etiqueta },
        { valor: b.monto, etiqueta: b.etiqueta },
        orden
      ));
  }, [grupos, orden]);
  const excluidas = new Set(excluirDimensiones);
  /** CAT. MONTO e IVA muestran el neto (facturas − notas de crédito), sin las dos líneas de arriba. */
  function conteoVisible(soloNeto: boolean, facturas?: number, notasCredito?: number) {
    return soloNeto ? {} : { facturas, notasCredito };
  }
  function soloNetoDimension(id: string): boolean {
    return id === "catMonto" || id === "iva";
  }
  const opciones = DIMENSIONES_VTAS_PTOS.filter(
    (d) => !excluidas.has(d.id) && (desglose === "ninguno" || d.id !== desglose)
  );
  const opcionesDesglose = opcionesDesgloseVtasPtos(dimension, excluirDimensiones);
  const modoGrupos = gruposOrdenados != null && desglose !== "ninguno";
  const fuente = modoGrupos && gruposOrdenados ? gruposOrdenados : barrasOrdenadas;
  const max = fuente.reduce((m, barra) => Math.max(m, barra.monto), 0);
  const vacio = vacioMensaje != null || fuente.length === 0;
  const mensaje = vacioMensaje ?? "No hay ventas en el período.";

  function tituloMonto(
    etiqueta: string,
    monto: number,
    facturas?: number,
    notasCredito?: number
  ): string {
    if (facturas != null && notasCredito != null) {
      return textoNetoComprobantes(etiqueta, facturas, notasCredito);
    }
    const pct = fmtPctParticipacion(monto, totalPct, false);
    return `${etiqueta}: ${formatearValor(monto)}${pct ? ` (${pct}%)` : ""}`;
  }

  function pistaBarra(monto: number, fillClass: string) {
    return (
      <div className={EST_VTAS_PISTA_BARRA_CLASS} aria-hidden>
        <div
          className={cn("h-3.5 rounded-full transition-[width] duration-200 ease-out", fillClass)}
          style={{ width: `${anchoBarraPctEstVtas(monto, max)}%` }}
        />
      </div>
    );
  }

  function valoresMonto(monto: number, facturas?: number, notasCredito?: number) {
    const pct = fmtPctParticipacion(monto, totalPct, false);
    const conNeto = facturas != null && notasCredito != null;
    return (
      <span className={EST_VTAS_VALORES_WRAP_CLASS}>
        {conNeto ? (
          <span
            className={cn(
              EST_VTAS_COL_PESOS_CLASS,
              "flex flex-col items-center gap-px text-[10px] text-foreground"
            )}
          >
            <span>{facturas}</span>
            <span>{notasCredito} NC</span>
            <span className={cn("border-t border-border pt-px", monto < 0 && "text-destructive")}>
              {formatearValor(monto)}
            </span>
          </span>
        ) : (
          <span className={cn(EST_VTAS_COL_PESOS_CLASS, TEXT_11_FOREGROUND_CLASS, monto < 0 && "text-destructive")}>
            {formatearValor(monto)}
          </span>
        )}
        <span className={cn(EST_VTAS_COL_PCT_CLASS, TEXT_11_FOREGROUND_CLASS)}>{pct}</span>
      </span>
    );
  }

  function filaBarra(params: {
    key: string;
    etiquetaVisible: string;
    etiquetaCompleta: string;
    monto: number;
    facturas?: number;
    notasCredito?: number;
    activa: boolean;
    indentada?: boolean;
    altoRem?: number;
    fillClass: string;
    onClick?: () => void;
  }) {
    const titulo = tituloMonto(
      params.etiquetaCompleta,
      params.monto,
      params.facturas,
      params.notasCredito
    );
    const conNeto = params.facturas != null && params.notasCredito != null;
    const pista = pistaBarra(params.monto, params.fillClass);
    return (
      <div
        key={params.key}
        className={cn(EST_VTAS_FILA_GRID_CLASS, params.indentada && "pl-4")}
        style={{ height: `${conNeto ? 2.75 : (params.altoRem ?? 2)}rem` }}
      >
        <span
          className={EST_VTAS_ETIQUETA_BARRA_CLASS}
          title={params.etiquetaCompleta}
        >
          {params.etiquetaVisible}
        </span>
        <div className={FLEX_MIN_W_0_ITEMS_CENTER_GAP_2_CLASS}>
          {params.onClick ? (
            <button
              type="button"
              aria-pressed={params.activa}
              aria-label={titulo}
              title={titulo}
              onClick={params.onClick}
              className={cn(
                EST_VTAS_BARRA_BTN_CLASS,
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-offset-1",
                params.activa && "rounded-full ring-2 ring-primary/70 ring-offset-1 ring-offset-card"
              )}
            >
              {pista}
            </button>
          ) : (
            <div className={FLEX_MIN_W_0_FLEX_1_ITEMS_CENTER_CLASS} role="img" aria-label={titulo} title={titulo}>
              {pista}
            </div>
          )}
          {valoresMonto(params.monto, params.facturas, params.notasCredito)}
        </div>
      </div>
    );
  }

  return (
    <section
      className={cn(
        "relative flex h-full max-h-full min-h-0 min-w-0 flex-1 flex-col gap-2 self-start rounded-lg border border-border bg-card p-4 shadow-sm",
        className
      )}
      aria-label={etiquetaDimensionVtasPtos(dimension)}
    >
      <header className={EST_VTAS_GRAFICO_HEADER_CLASS}>
        <div className={FLEX_JUSTIFY_START_CLASS}>
          <EstVtasOrdenBarrasSelect orden={orden} onOrdenChange={setOrden} />
        </div>
        <div className={EST_VTAS_HEADER_TITULO_COL_CLASS}>
        <Select
          value={dimension}
          onValueChange={(valor) => {
            const siguiente = DIMENSIONES_VTAS_PTOS.find((d) => d.id === valor);
            if (siguiente) onDimensionChange(siguiente.id);
          }}
        >
          <SelectTrigger
            size="sm"
            className={EST_VTAS_SELECT_TITULO_CLASS}
            aria-label={ariaLabelDimension}
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {opciones.map((opcion) => (
              <SelectItem key={opcion.id} value={opcion.id}>
                {opcion.etiqueta}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <div className={FLEX_ITEMS_CENTER_GAP_1_CLASS}>
          <Select
            value={desglose}
            onValueChange={(valor) => {
              const siguiente = opcionesDesglose.find((opcion) => opcion.value === valor);
              if (siguiente) onDesgloseChange(siguiente.value);
            }}
          >
            <SelectTrigger size="sm" className={EST_VTAS_SELECT_DESGLOSE_CLASS} aria-label={ariaLabelDesglose}>
              <SelectValue placeholder="SIN DESGLOSE" />
            </SelectTrigger>
            <SelectContent position="popper" side="bottom" align="center" className="select-content-filtro">
              {opcionesDesglose.map((opcion) => (
                <SelectItem key={opcion.value} value={opcion.value}>
                  {opcion.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {desglose !== "ninguno" ? (
            <EstVtasDesgloseClearBtn onClick={() => onDesgloseChange("ninguno")} />
          ) : null}
        </div>
        </div>
        <span aria-hidden />
      </header>
      <div className={FLEX_MIN_H_0_FLEX_1_COL_CLASS}>
        <div
          className={cn(
            EST_VTAS_PLOT_SCROLL_CLASS,
            vacio && FLEX_ITEMS_CENTER_JUSTIFY_CENTER_CLASS
          )}
          style={{ height: `${PLOT_HEIGHT_REM}rem` }}
        >
          {vacio ? (
            <p className={EST_VTAS_VACIO_MSG_CLASS}>{mensaje}</p>
          ) : (
            <>
              <div className={cn(EST_VTAS_FILA_GRID_CLASS, EST_VTAS_STICKY_HEAD_CLASS)} aria-hidden>
                <span className="min-w-0" />
                <div className={FLEX_MIN_W_0_ITEMS_CENTER_GAP_2_CLASS}>
                  <div className={MIN_W_0_FLEX_1_CLASS} />
                  <span className={EST_VTAS_VALORES_WRAP_CLASS}>
                    <span
                      className={cn(
                        EST_VTAS_COL_PESOS_CLASS,
                        EST_VTAS_COL_HEAD_CLASS
                      )}
                    >
                      {etiquetaColumna}
                    </span>
                    <span
                      className={cn(
                        EST_VTAS_COL_PCT_CLASS,
                        EST_VTAS_COL_HEAD_CLASS
                      )}
                    >
                      %
                    </span>
                  </span>
                </div>
              </div>
              <div className={FLEX_COL_CLASS}>
                {modoGrupos && gruposOrdenados
                  ? gruposOrdenados.map((grupo) => {
                      const padreActivo =
                        seleccionada === grupo.id && seleccionDesglose?.categoriaId !== grupo.id;
                      return (
                        <div key={grupo.id} className={FLEX_COL_CLASS} role="group" aria-label={grupo.etiqueta}>
                          {filaBarra({
                            key: grupo.id,
                            etiquetaVisible: grupo.etiqueta,
                            etiquetaCompleta: grupo.etiqueta,
                            monto: grupo.monto,
                            ...conteoVisible(soloNetoDimension(dimension), grupo.facturas, grupo.notasCredito),
                            activa: padreActivo,
                            fillClass: "bg-primary",
                            onClick: onSeleccionar ? () => onSeleccionar(grupo.id) : undefined,
                          })}
                          {grupo.hijos.map((hijo) => {
                            const activa =
                              seleccionDesglose?.categoriaId === grupo.id &&
                              seleccionDesglose.hijoId === hijo.id;
                            const sel = { categoriaId: grupo.id, hijoId: hijo.id };
                            return filaBarra({
                              key: `${grupo.id}::${hijo.id}`,
                              etiquetaVisible: resumenTresLetrasEstVtas(hijo.etiqueta),
                              etiquetaCompleta: hijo.etiqueta,
                              monto: hijo.monto,
                              ...conteoVisible(soloNetoDimension(desglose), hijo.facturas, hijo.notasCredito),
                              activa,
                              indentada: true,
                              altoRem: 1.5,
                              fillClass: "bg-primary/40",
                              onClick: onSeleccionarDesglose
                                ? () => onSeleccionarDesglose(activa ? null : sel)
                                : undefined,
                            });
                          })}
                        </div>
                      );
                    })
                  : barrasOrdenadas.map((barra) =>
                      filaBarra({
                        key: barra.id,
                        etiquetaVisible: barra.etiqueta,
                        etiquetaCompleta: barra.etiqueta,
                        monto: barra.monto,
                        ...conteoVisible(soloNetoDimension(dimension), barra.facturas, barra.notasCredito),
                        activa: seleccionada === barra.id,
                        fillClass: "bg-primary",
                        onClick: onSeleccionar ? () => onSeleccionar(barra.id) : undefined,
                      })
                    )}
              </div>
            </>
          )}
        </div>
        <div className={EST_VTAS_LEYENDA_FILA_CLASS}>
          <span className={EST_VTAS_LEYENDA_MARCA_CLASS} aria-hidden />
          <span className={EST_VTAS_LEYENDA_CLASS}>
            Ventas
          </span>
        </div>
      </div>
    </section>
  );
}
