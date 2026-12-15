"use client";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { fmtCx } from "@/lib/balCxMercVend";
import {
  DIMENSIONES_VTAS_PTOS,
  etiquetaDimensionVtasPtos,
  type BarraVtasPtos,
  type DimensionVtasPtos,
} from "@/lib/estVtasIva";
import { fmtPctParticipacion } from "@/lib/format";
import { cn } from "@/lib/utils";

const FILA_GRID_CLASS = "grid grid-cols-[minmax(0,15%)_minmax(0,1fr)] items-center gap-x-2";
const VALORES_WRAP_CLASS = "flex shrink-0 items-center justify-end gap-1";
const COL_PESOS_CLASS = "w-[5.25rem] text-center leading-none tabular-nums";
const COL_PCT_CLASS = "w-9 text-center leading-none tabular-nums";
/** Viewport de 9 filas, igual que el gráfico de unidades por rubro. */
const PLOT_HEIGHT_REM = 9 * 2 + 1.25;

const SELECT_TITULO_CLASS =
  "est-vtas-select-titulo est-vtas-titulo-pildora h-auto max-w-none rounded-full border-0 bg-primary px-3 text-[11px] font-bold uppercase tracking-wide text-primary-foreground shadow-sm hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring/40 [&_svg]:size-3 [&_svg]:opacity-100 [&_svg]:text-primary-foreground";

function anchoBarra(monto: number, max: number): number {
  if (max <= 0 || monto <= 0) return 0;
  return Math.max((monto / max) * 100, 2);
}

interface Props {
  barras: readonly BarraVtasPtos[];
  dimension: DimensionVtasPtos;
  onDimensionChange: (dimension: DimensionVtasPtos) => void;
  /** La dimensión del otro gráfico no se ofrece. */
  excluirDimension?: DimensionVtasPtos;
  seleccionada?: string | null;
  onSeleccionar?: (id: string) => void;
  /** Denominador del %. En el gráfico 2 es el monto de la barra elegida en el 1. */
  totalPct: number;
  vacioMensaje?: string | null;
  ariaLabelDimension: string;
  className?: string;
}

export default function EstVtasPtosCobrosGrafico({
  barras,
  dimension,
  onDimensionChange,
  excluirDimension,
  seleccionada = null,
  onSeleccionar,
  totalPct,
  vacioMensaje = null,
  ariaLabelDimension,
  className,
}: Props) {
  const opciones = DIMENSIONES_VTAS_PTOS.filter((d) => d.id !== excluirDimension);
  const max = barras.reduce((m, barra) => Math.max(m, barra.monto), 0);
  const vacio = vacioMensaje != null || barras.length === 0;
  const mensaje = vacioMensaje ?? "No hay ventas en el período.";

  return (
    <section
      className={cn(
        "flex h-full max-h-full min-h-0 min-w-0 flex-1 flex-col gap-2 self-start rounded-lg border border-border bg-card p-4 shadow-sm",
        className
      )}
      aria-label={etiquetaDimensionVtasPtos(dimension)}
    >
      <header className="flex shrink-0 flex-col items-center gap-0.5">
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
                      $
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
                {barras.map((barra) => {
                  const pct = fmtPctParticipacion(barra.monto, totalPct, false);
                  const titulo = `${barra.etiqueta}: ${fmtCx(barra.monto)}${pct ? ` (${pct}%)` : ""}`;
                  const activa = seleccionada === barra.id;
                  const pista = (
                    <div className="min-w-0 flex-1 overflow-hidden rounded-full bg-muted/35" aria-hidden>
                      <div
                        className="h-3.5 rounded-full bg-primary transition-[width] duration-200 ease-out"
                        style={{ width: `${anchoBarra(barra.monto, max)}%` }}
                      />
                    </div>
                  );
                  return (
                    <div key={barra.id} className={FILA_GRID_CLASS} style={{ height: "2rem" }}>
                      <span
                        className="min-w-0 truncate pr-0.5 text-right text-[11px] font-medium uppercase leading-tight text-foreground"
                        title={barra.etiqueta}
                      >
                        {barra.etiqueta}
                      </span>
                      <div className="flex min-w-0 items-center gap-2">
                        {onSeleccionar ? (
                          <button
                            type="button"
                            aria-pressed={activa}
                            aria-label={titulo}
                            title={titulo}
                            onClick={() => onSeleccionar(barra.id)}
                            className={cn(
                              "est-vtas-barra-btn flex min-w-0 flex-1 items-center border-0 bg-transparent p-0",
                              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-offset-1",
                              activa && "rounded-full ring-2 ring-primary/70 ring-offset-1 ring-offset-card"
                            )}
                          >
                            {pista}
                          </button>
                        ) : (
                          <div className="flex min-w-0 flex-1 items-center" role="img" aria-label={titulo} title={titulo}>
                            {pista}
                          </div>
                        )}
                        <span className={VALORES_WRAP_CLASS}>
                          <span
                            className={cn(
                              COL_PESOS_CLASS,
                              "text-[11px] text-foreground",
                              barra.monto < 0 && "text-destructive"
                            )}
                          >
                            {fmtCx(barra.monto)}
                          </span>
                          <span className={cn(COL_PCT_CLASS, "text-[11px] text-foreground")}>{pct}</span>
                        </span>
                      </div>
                    </div>
                  );
                })}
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
