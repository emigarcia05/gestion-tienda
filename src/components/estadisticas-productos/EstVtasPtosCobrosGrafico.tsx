"use client";

import { useMemo, useState } from "react";
import { Trash2 } from "lucide-react";
import {
  ORDENES_BARRAS_VTAS,
  compararBarrasVtas,
  type OrdenBarrasVtas,
} from "@/lib/estVtasOrdenBarras";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { fmtIngresosEstadistica } from "@/lib/format";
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

const FILA_GRID_CLASS = "grid grid-cols-[minmax(0,15%)_minmax(0,1fr)] items-center gap-x-2";
const VALORES_WRAP_CLASS = "flex shrink-0 items-center justify-end gap-1";
const COL_PESOS_CLASS = "w-[3.75rem] text-center leading-none tabular-nums";
const COL_PCT_CLASS = "w-9 text-center leading-none tabular-nums";
/** Viewport de 9 filas, igual que el gráfico de unidades por rubro. */
const PLOT_HEIGHT_REM = 9 * 2 + 1.25;

const SELECT_TITULO_CLASS =
  "est-vtas-select-titulo est-vtas-titulo-pildora h-auto max-w-none rounded-full border-0 bg-primary px-3 text-[11px] font-bold uppercase tracking-wide text-primary-foreground shadow-sm hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring/40 [&_svg]:size-3 [&_svg]:opacity-100 [&_svg]:text-primary-foreground";

const SELECT_DESGLOSE_CLASS =
  "est-vtas-select-desglose h-auto w-auto max-w-full gap-1 rounded-md border border-primary/40 bg-transparent px-2 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground shadow-none hover:bg-primary/5 focus-visible:ring-1 focus-visible:ring-ring/40 [&_svg]:size-3 [&_svg]:opacity-70";

function resumenTresLetras(etiqueta: string): string {
  const letras = etiqueta.replace(/[^0-9A-Za-zÁÉÍÓÚÜÑáéíóúüñ]/g, "");
  const base = (letras.length > 0 ? letras : etiqueta.trim()).slice(0, 3);
  return base.toLocaleUpperCase("es-AR");
}

function anchoBarra(monto: number, max: number): number {
  if (max <= 0 || monto <= 0) return 0;
  return Math.max((monto / max) * 100, 2);
}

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
      <div className="min-w-0 flex-1 overflow-hidden rounded-full bg-muted/35" aria-hidden>
        <div
          className={cn("h-3.5 rounded-full transition-[width] duration-200 ease-out", fillClass)}
          style={{ width: `${anchoBarra(monto, max)}%` }}
        />
      </div>
    );
  }

  function valoresMonto(monto: number, facturas?: number, notasCredito?: number) {
    const pct = fmtPctParticipacion(monto, totalPct, false);
    const conNeto = facturas != null && notasCredito != null;
    return (
      <span className={VALORES_WRAP_CLASS}>
        {conNeto ? (
          <span
            className={cn(
              COL_PESOS_CLASS,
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
          <span className={cn(COL_PESOS_CLASS, "text-[11px] text-foreground", monto < 0 && "text-destructive")}>
            {formatearValor(monto)}
          </span>
        )}
        <span className={cn(COL_PCT_CLASS, "text-[11px] text-foreground")}>{pct}</span>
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
        className={cn(FILA_GRID_CLASS, params.indentada && "pl-4")}
        style={{ height: `${conNeto ? 2.75 : (params.altoRem ?? 2)}rem` }}
      >
        <span
          className="min-w-0 truncate pr-0.5 text-right text-[11px] font-medium uppercase leading-tight text-foreground"
          title={params.etiquetaCompleta}
        >
          {params.etiquetaVisible}
        </span>
        <div className="flex min-w-0 items-center gap-2">
          {params.onClick ? (
            <button
              type="button"
              aria-pressed={params.activa}
              aria-label={titulo}
              title={titulo}
              onClick={params.onClick}
              className={cn(
                "est-vtas-barra-btn flex min-w-0 flex-1 items-center border-0 bg-transparent p-0",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-offset-1",
                params.activa && "rounded-full ring-2 ring-primary/70 ring-offset-1 ring-offset-card"
              )}
            >
              {pista}
            </button>
          ) : (
            <div className="flex min-w-0 flex-1 items-center" role="img" aria-label={titulo} title={titulo}>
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
          onValueChange={(valor) => {
            const siguiente = DIMENSIONES_VTAS_PTOS.find((d) => d.id === valor);
            if (siguiente) onDimensionChange(siguiente.id);
          }}
        >
          <SelectTrigger
            size="sm"
            className={SELECT_TITULO_CLASS}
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
        <div className="flex items-center gap-1">
          <Select
            value={desglose}
            onValueChange={(valor) => {
              const siguiente = opcionesDesglose.find((opcion) => opcion.value === valor);
              if (siguiente) onDesgloseChange(siguiente.value);
            }}
          >
            <SelectTrigger size="sm" className={SELECT_DESGLOSE_CLASS} aria-label={ariaLabelDesglose}>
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
        </div>
        <span aria-hidden />
      </header>
      <div className="flex min-h-0 flex-1 flex-col">
        <div
          className={cn(
            "overflow-y-auto border-l border-b border-border pl-2 pr-1.5",
            vacio && "flex items-center justify-center"
          )}
          style={{ height: `${PLOT_HEIGHT_REM}rem` }}
        >
          {vacio ? (
            <p className="max-w-[16rem] px-2 text-center text-xs text-muted-foreground">{mensaje}</p>
          ) : (
            <>
              <div className={cn(FILA_GRID_CLASS, "sticky top-0 z-10 h-5 bg-card")} aria-hidden>
                <span className="min-w-0" />
                <div className="flex min-w-0 items-center gap-2">
                  <div className="min-w-0 flex-1" />
                  <span className={VALORES_WRAP_CLASS}>
                    <span
                      className={cn(
                        COL_PESOS_CLASS,
                        "text-[9px] font-bold uppercase tracking-wide text-foreground"
                      )}
                    >
                      {etiquetaColumna}
                    </span>
                    <span
                      className={cn(
                        COL_PCT_CLASS,
                        "text-[9px] font-bold uppercase tracking-wide text-foreground"
                      )}
                    >
                      %
                    </span>
                  </span>
                </div>
              </div>
              <div className="flex flex-col">
                {modoGrupos && gruposOrdenados
                  ? gruposOrdenados.map((grupo) => {
                      const padreActivo =
                        seleccionada === grupo.id && seleccionDesglose?.categoriaId !== grupo.id;
                      return (
                        <div key={grupo.id} className="flex flex-col" role="group" aria-label={grupo.etiqueta}>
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
                              etiquetaVisible: resumenTresLetras(hijo.etiqueta),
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
        <div className="mt-1.5 flex shrink-0 items-center justify-center gap-1.5">
          <span className="h-0.5 w-5 rounded-full bg-primary" aria-hidden />
          <span className="text-[9px] font-medium uppercase tracking-wide text-muted-foreground">
            Ventas
          </span>
        </div>
      </div>
    </section>
  );
}
