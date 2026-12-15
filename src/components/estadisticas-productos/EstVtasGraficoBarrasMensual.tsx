"use client";

import { etiquetaMesCortoEstPorProd } from "@/lib/estPorProdPeriodo";
import type { EstVtasPuntoMensual } from "@/lib/estVtasTypes";
import { cn } from "@/lib/utils";

interface Props {
  puntos: EstVtasPuntoMensual[];
  /** Año de la serie (del filtro FECHA). */
  anio: number | null;
  /** Mes del filtro FECHA (1–12); se marca en el eje X. */
  mesMarca?: number | null;
  /**
   * Mensaje cuando faltan selecciones en gráficos padre.
   * Si no hay, se usan los vacíos de ventas/filtros.
   */
  vacioPorDependencia?: string | null;
  sinVentasCargadas?: boolean;
  /** Título de la píldora, sin el año. */
  titulo?: string;
  /** Texto de la leyenda, bajo el gráfico. */
  leyenda?: string;
  /** Cómo se imprime el eje Y, la cifra sobre la barra y el tooltip. */
  formatearValor?: (n: number) => string;
  /** Arranque del eje Y. El default alcanza para unidades; los pesos necesitan más. */
  padLeft?: number;
  /** Nombre de la serie en el aria-label. */
  etiquetaSerie?: string;
  mensajeSinCargadas?: string;
  className?: string;
}

const PAD = { top: 22, right: 12, bottom: 28, left: 44 };
const VIEW_W = 560;
const VIEW_H = 240;
/** Fracción del slot mensual ocupada por la barra (el resto es aire). */
const BAR_SLOT_RATIO = 0.58;

function fmtUnidades(n: number): string {
  return n.toLocaleString("es-AR", {
    maximumFractionDigits: 2,
    minimumFractionDigits: 0,
  });
}

function ticksEjeY(maxVal: number): number[] {
  if (!Number.isFinite(maxVal) || maxVal <= 0) return [0];
  const rough = maxVal / 4;
  const mag = 10 ** Math.floor(Math.log10(rough));
  const norm = rough / mag;
  const step =
    (norm <= 1 ? 1 : norm <= 2 ? 2 : norm <= 5 ? 5 : 10) * mag;
  const hi = Math.ceil(maxVal / step) * step;
  const ticks: number[] = [];
  for (let v = 0; v <= hi + step * 1e-9; v += step) {
    ticks.push(v);
  }
  return ticks;
}

/**
 * Barras verticales temporales: eje X = 12 meses del año, eje Y = Un. vendidas
 * (filtradas por categorías de los gráficos 1 y 2).
 */
export default function EstVtasGraficoBarrasMensual({
  puntos,
  anio,
  mesMarca = null,
  vacioPorDependencia = null,
  sinVentasCargadas = false,
  titulo = "Un. Vendidas Por Mes",
  leyenda = "Un. Vendidas",
  formatearValor = fmtUnidades,
  padLeft = PAD.left,
  etiquetaSerie = "Unidades vendidas",
  mensajeSinCargadas = "No hay unidades vendidas cargadas.",
  className,
}: Props) {
  const serie =
    puntos.length === 12
      ? puntos
      : Array.from({ length: 12 }, (_, i) => {
          const mes = i + 1;
          return puntos.find((p) => p.mes === mes) ?? { mes, unidades: 0 };
        });

  const maxData = serie.reduce((m, p) => Math.max(m, p.unidades), 0);
  const yTicks = ticksEjeY(maxData);
  const yMax = yTicks[yTicks.length - 1] ?? 1;
  const plotW = VIEW_W - padLeft - PAD.right;
  const plotH = VIEW_H - PAD.top - PAD.bottom;
  const slotW = plotW / 12;
  const barW = slotW * BAR_SLOT_RATIO;

  const xCenter = (mes: number) => padLeft + (mes - 0.5) * slotW;
  const yPx = (u: number) => PAD.top + plotH - (u / yMax) * plotH;

  const bloqueado = Boolean(vacioPorDependencia);
  const sinDatos = !bloqueado && maxData <= 0;

  return (
    <section
      className={cn(
        "flex min-h-[22rem] min-w-0 flex-col gap-2 rounded-lg border border-border bg-card p-4 shadow-sm",
        className
      )}
      aria-label={
        anio ? `${etiquetaSerie} por mes — ${anio}` : `${etiquetaSerie} por mes`
      }
    >
      <header className="flex shrink-0 flex-col items-center gap-0.5">
        <h2 className="est-vtas-titulo-pildora">
          {titulo}
          {anio != null ? ` · ${anio}` : ""}
        </h2>
      </header>

      <div className="flex min-h-0 flex-1 flex-col">
        {bloqueado || (sinDatos && sinVentasCargadas) ? (
          <div className="flex min-h-[14rem] flex-1 items-center justify-center border-l border-b border-border">
            <p className="max-w-[18rem] px-2 text-center text-xs text-muted-foreground">
              {vacioPorDependencia
                ? vacioPorDependencia
                : sinVentasCargadas
                  ? mensajeSinCargadas
                  : "No hay ventas para los filtros o el periodo seleccionados."}
            </p>
          </div>
        ) : (
          <div className="relative min-h-[14rem] flex-1">
            <svg
              viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
              className="h-full w-full"
              role="img"
              aria-label={
                anio
                  ? `Barras mensuales de ${etiquetaSerie.toLocaleLowerCase("es-AR")} en ${anio}`
                  : `Barras mensuales de ${etiquetaSerie.toLocaleLowerCase("es-AR")}`
              }
            >
              {yTicks.map((t) => (
                <g key={`y-${t}`}>
                  <line
                    x1={padLeft}
                    x2={VIEW_W - PAD.right}
                    y1={yPx(t)}
                    y2={yPx(t)}
                    className="stroke-border"
                    strokeWidth={1}
                    strokeDasharray={t === 0 ? undefined : "3 3"}
                  />
                  <text
                    x={padLeft - 6}
                    y={yPx(t)}
                    textAnchor="end"
                    dominantBaseline="middle"
                    className="fill-foreground"
                    fontSize={9}
                  >
                    {formatearValor(t)}
                  </text>
                </g>
              ))}

              {serie.map((p) => {
                const marcado = mesMarca === p.mes;
                const cx = xCenter(p.mes);
                const barH =
                  p.unidades > 0
                    ? Math.max((p.unidades / yMax) * plotH, 2)
                    : 0;
                const barY = PAD.top + plotH - barH;
                const barX = cx - barW / 2;

                return (
                  <g key={`mes-${p.mes}`}>
                    {barH > 0 ? (
                      <>
                        <rect
                          x={barX}
                          y={barY}
                          width={barW}
                          height={barH}
                          rx={3}
                          ry={3}
                          className={
                            marcado ? "fill-primary" : "fill-primary/75"
                          }
                        >
                          <title>
                            {etiquetaMesCortoEstPorProd(p.mes)}
                            {anio != null ? ` ${anio}` : ""}:{" "}
                            {formatearValor(p.unidades)}
                          </title>
                        </rect>
                        <text
                          x={cx}
                          y={barY - 4}
                          textAnchor="middle"
                          dominantBaseline="auto"
                          className="fill-foreground"
                          fontSize={9}
                          fontWeight={600}
                        >
                          {formatearValor(p.unidades)}
                        </text>
                      </>
                    ) : null}
                    <text
                      x={cx}
                      y={VIEW_H - 8}
                      textAnchor="middle"
                      className={
                        marcado
                          ? "fill-foreground font-semibold"
                          : "fill-foreground"
                      }
                      fontSize={9}
                    >
                      {etiquetaMesCortoEstPorProd(p.mes)}
                    </text>
                  </g>
                );
              })}
            </svg>
            {sinDatos ? (
              <p className="pointer-events-none absolute inset-0 flex items-center justify-center px-4 text-center text-xs text-muted-foreground">
                Sin ventas en este año para la selección actual.
              </p>
            ) : null}
          </div>
        )}
        <div className="mt-1.5 flex shrink-0 items-center justify-center gap-1.5">
          <span
            className="inline-block h-2.5 w-1.5 rounded-sm bg-primary"
            aria-hidden
          />
          <span className="text-[9px] font-medium uppercase tracking-wide text-muted-foreground">
            {leyenda}
          </span>
        </div>
      </div>
    </section>
  );
}
