"use client";

import type { ReactNode } from "react";
import { Maximize2, Minimize2, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { etiquetaMesCortoEstPorProd } from "@/lib/estPorProdPeriodo";
import { textoNetoComprobantes, type BarraEjeTiempo } from "@/lib/estVtasIva";
import type { EstVtasPuntoMensual } from "@/lib/estVtasTypes";
import { cn } from "@/lib/utils";

/** Contorno punteado de lo proyectado, sin relleno: laterales y superior, como el tablero de ventas. */
function ContornoProyectado({
  x,
  y,
  width,
  height,
  titulo,
}: {
  x: number;
  y: number;
  width: number;
  height: number;
  titulo: string;
}) {
  if (!(height > 0) || !(width > 0)) return null;
  const inset = 1;
  const left = x + inset;
  const right = x + width - inset;
  const top = y + inset;
  const bottom = y + height;
  return (
    <path
      d={`M ${left} ${bottom} L ${left} ${top} L ${right} ${top} L ${right} ${bottom}`}
      fill="none"
      className="stroke-foreground"
      strokeWidth={2}
      strokeDasharray="2 2"
    >
      <title>{titulo}</title>
    </path>
  );
}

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
  /** Si viene, reemplaza los 12 meses (eje de tiempo de Vtas, Ptos y Cobros). */
  barras?: readonly BarraEjeTiempo[];
  ejes?: readonly { id: string; etiqueta: string }[];
  ejeId?: string;
  onEjeChange?: (id: string) => void;
  /** SIN DESGLOSE y las dimensiones. Cada parte es una barra aparte, no un tramo. */
  desgloses?: readonly { id: string; etiqueta: string }[];
  desgloseId?: string;
  onDesgloseChange?: (id: string) => void;
  /** Agranda el gráfico a la fila de los tres gráficos. */
  onExpandir?: () => void;
  /** Botón del borde izquierdo de la fila del título (cambia de gráfico). */
  accionTitulo?: ReactNode;
  /** Control del borde derecho de la fila del título. */
  accionDerecha?: ReactNode;
  expandido?: boolean;
  className?: string;
}

const SELECT_EJE_CLASS =
  "est-vtas-select-titulo est-vtas-titulo-pildora h-auto max-w-none rounded-full border-0 bg-primary px-3 text-[11px] font-bold uppercase tracking-wide text-primary-foreground shadow-sm hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring/40 [&_svg]:size-3 [&_svg]:opacity-100 [&_svg]:text-primary-foreground";

const SELECT_DESGLOSE_CLASS =
  "est-vtas-select-desglose h-auto w-auto max-w-full gap-1 rounded-md border border-primary/40 bg-transparent px-2 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground shadow-none hover:bg-primary/5 focus-visible:ring-1 focus-visible:ring-ring/40 [&_svg]:size-3 [&_svg]:opacity-70";

const CAPAS_FILL = ["fill-primary", "fill-primary/70", "fill-primary/45", "fill-primary/25"] as const;
const CAPAS_BG = ["bg-primary", "bg-primary/70", "bg-primary/45", "bg-primary/25"] as const;

function tresLetras(etiqueta: string): string {
  const letras = etiqueta.replace(/[^0-9A-Za-zÁÉÍÓÚÜÑáéíóúüñ]/g, "");
  const base = (letras.length > 0 ? letras : etiqueta.trim()).slice(0, 3);
  return base.toLocaleUpperCase("es-AR");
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

function parteVisible(n: number | undefined): number {
  return n != null && Number.isFinite(n) && n > 0 ? n : 0;
}

function barraPartida(p: BarraEjeTiempo): boolean {
  return p.historico != null || p.proyectado != null;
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
 * Barras verticales temporales. En Est. Vtas el eje X son los 12 meses.
 * En Vtas, Ptos y Cobros el eje lo elige la píldora (default: meses).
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
  barras,
  ejes,
  ejeId,
  onEjeChange,
  desgloses,
  desgloseId = "ninguno",
  onDesgloseChange,
  onExpandir,
  accionTitulo,
  accionDerecha,
  expandido = false,
  className,
}: Props) {
  const serieMensual =
    puntos.length === 12
      ? puntos
      : Array.from({ length: 12 }, (_, i) => {
          const mes = i + 1;
          return puntos.find((p) => p.mes === mes) ?? { mes, unidades: 0 };
        });
  const serie: BarraEjeTiempo[] = barras
    ? [...barras]
    : serieMensual.map((p) => ({
        clave: p.mes,
        etiqueta: etiquetaMesCortoEstPorProd(p.mes),
        valor: p.unidades,
        marcado: mesMarca === p.mes,
      }));

  const ordenHijos = (() => {
    const mapa = new Map<string, { etiqueta: string; valor: number }>();
    for (const punto of serie) {
      for (const hijo of punto.hijos ?? []) {
        const actual = mapa.get(hijo.id) ?? { etiqueta: hijo.etiqueta, valor: 0 };
        actual.valor += hijo.valor;
        mapa.set(hijo.id, actual);
      }
    }
    return [...mapa.entries()]
      .filter(([, hijo]) => hijo.valor !== 0)
      .sort(
        (a, b) =>
          b[1].valor - a[1].valor ||
          a[1].etiqueta.localeCompare(b[1].etiqueta, "es", { sensitivity: "base" })
      )
      .map(([id, hijo], indice) => ({ id, etiqueta: hijo.etiqueta, indice }));
  })();
  const conDesglose = ordenHijos.length > 0;
  const capaDe = new Map(ordenHijos.map((hijo) => [hijo.id, hijo.indice]));

  const maxData = conDesglose
    ? serie.reduce((m, p) => {
        const local = (p.hijos ?? []).reduce((mm, hijo) => {
          const visible =
            hijo.historico != null || hijo.proyectado != null
              ? parteVisible(hijo.historico) + parteVisible(hijo.proyectado)
              : hijo.valor;
          return Math.max(mm, visible);
        }, 0);
        return Math.max(m, local);
      }, 0)
    : serie.reduce((m, p) => {
        const visible = barraPartida(p)
          ? parteVisible(p.historico) + parteVisible(p.proyectado)
          : p.valor;
        return Math.max(m, visible);
      }, 0);
  const haySeriePartida = serie.some(barraPartida);
  const yTicks = ticksEjeY(maxData);
  const yMax = yTicks[yTicks.length - 1] ?? 1;
  const plotW = VIEW_W - padLeft - PAD.right;
  const plotH = VIEW_H - PAD.top - PAD.bottom;
  const slotW = plotW / Math.max(serie.length, 1);
  const barW = slotW * BAR_SLOT_RATIO;
  const mostrarCifra = serie.length <= 14;
  const fontEjeX = serie.length > 18 ? 7 : serie.length > 14 ? 8 : 9;

  const xCenter = (indice: number) => padLeft + (indice + 0.5) * slotW;
  const yPx = (u: number) => PAD.top + plotH - (u / yMax) * plotH;

  const bloqueado = Boolean(vacioPorDependencia);
  const sinDatos = !bloqueado && maxData <= 0;

  return (
    <section
      className={cn(
        "relative flex min-h-[22rem] min-w-0 flex-col gap-2 rounded-lg border border-border bg-card p-4 shadow-sm",
        className
      )}
      aria-label={
        anio ? `${etiquetaSerie} por mes — ${anio}` : `${etiquetaSerie} por mes`
      }
    >
      <header className="grid w-full shrink-0 grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-start gap-y-0.5">
        <div className="flex justify-start">{accionTitulo}</div>
        <div className="flex min-w-0 flex-col items-center gap-0.5">
        {ejes && ejeId && onEjeChange ? (
          <Select value={ejeId} onValueChange={onEjeChange}>
            <SelectTrigger size="sm" className={SELECT_EJE_CLASS} aria-label="Dimensión del eje X">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {ejes.map((eje) => (
                <SelectItem key={eje.id} value={eje.id}>
                  {eje.etiqueta}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        ) : (
          <h2 className="est-vtas-titulo-pildora">
            {titulo}
            {anio != null ? ` · ${anio}` : ""}
          </h2>
        )}
        {desgloses && onDesgloseChange ? (
          <div className="flex items-center gap-1">
            <Select value={desgloseId} onValueChange={onDesgloseChange}>
              <SelectTrigger size="sm" className={SELECT_DESGLOSE_CLASS} aria-label="Desglose del gráfico de tiempo">
                <SelectValue placeholder="SIN DESGLOSE" />
              </SelectTrigger>
              <SelectContent>
                {desgloses.map((opcion) => (
                  <SelectItem key={opcion.id} value={opcion.id}>
                    {opcion.etiqueta}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {desgloseId !== "ninguno" ? (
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
        <div className="flex justify-end">{accionDerecha}</div>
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

              {serie.map((p, indice) => {
                const cx = xCenter(indice);
                const barH =
                  p.valor > 0 ? Math.max((p.valor / yMax) * plotH, 2) : 0;
                const barY = PAD.top + plotH - barH;
                const barX = cx - barW / 2;
                const etiquetaBarra = `${p.etiqueta}${
                  anio != null && serie.length === 12 ? ` ${anio}` : ""
                }`;
                const tituloBarra = barraPartida(p)
                  ? `${etiquetaBarra}: histórico ${formatearValor(p.historico ?? 0)} · proyectado ${formatearValor(p.proyectado ?? 0)}`
                  : p.facturas != null && p.notasCredito != null
                    ? textoNetoComprobantes(etiquetaBarra, p.facturas, p.notasCredito)
                    : `${etiquetaBarra}: ${formatearValor(p.valor)}`;

                const nDesglose = ordenHijos.length;
                const hueco = nDesglose > 1 ? 1.5 : 0;
                const grupoW = slotW * (nDesglose <= 1 ? BAR_SLOT_RATIO : 0.9);
                const eachW = Math.max((grupoW - hueco * Math.max(nDesglose - 1, 0)) / Math.max(nDesglose, 1), 1.2);
                const grupoLeft = cx - (eachW * nDesglose + hueco * Math.max(nDesglose - 1, 0)) / 2;
                const mostrarCadaCifra = mostrarCifra && nDesglose <= 3 && eachW >= 16;

                return (
                  <g key={`t-${p.clave}`}>
                    {conDesglose ? (
                      ordenHijos.map((cat, i) => {
                        const hijo = (p.hijos ?? []).find((item) => item.id === cat.id);
                        const partido = hijo?.historico != null || hijo?.proyectado != null;
                        const historicoHijo = parteVisible(hijo?.historico);
                        const proyectadoHijo = parteVisible(hijo?.proyectado);
                        const valor = partido
                          ? historicoHijo + proyectadoHijo
                          : (hijo?.valor ?? 0);
                        if (valor <= 0) return null;
                        const alto = Math.max((valor / yMax) * plotH, 1.5);
                        const x = grupoLeft + i * (eachW + hueco);
                        const y = PAD.top + plotH - alto;
                        const capa = capaDe.get(cat.id) ?? 0;
                        const radio = eachW >= 6 ? 2 : 0;
                        const altoHist = partido ? (historicoHijo / valor) * alto : 0;
                        const altoProy = partido ? alto - altoHist : 0;
                        return (
                          <g key={cat.id}>
                            {partido ? (
                              <>
                                {altoHist > 0 ? (
                                  <rect
                                    x={x}
                                    y={PAD.top + plotH - altoHist}
                                    width={eachW}
                                    height={altoHist}
                                    rx={altoProy > 0 ? 0 : radio}
                                    ry={altoProy > 0 ? 0 : radio}
                                    className="fill-primary"
                                  />
                                ) : null}
                                {altoProy > 0 ? (
                                  <ContornoProyectado
                                    x={x}
                                    y={y}
                                    width={eachW}
                                    height={alto}
                                    titulo={`${p.etiqueta} · ${hijo?.etiqueta ?? cat.etiqueta}: histórico ${formatearValor(hijo?.historico ?? 0)} · proyectado ${formatearValor(hijo?.proyectado ?? 0)}`}
                                  />
                                ) : null}
                              </>
                            ) : (
                              <rect
                                x={x}
                                y={y}
                                width={eachW}
                                height={alto}
                                rx={radio}
                                ry={radio}
                                className={CAPAS_FILL[capa % CAPAS_FILL.length]}
                              />
                            )}
                            <title>
                              {partido
                                ? `${p.etiqueta} · ${hijo?.etiqueta ?? cat.etiqueta}: histórico ${formatearValor(hijo?.historico ?? 0)} · proyectado ${formatearValor(hijo?.proyectado ?? 0)}`
                                : desgloseId !== "catMonto" &&
                                    desgloseId !== "iva" &&
                                    hijo?.facturas != null &&
                                    hijo.notasCredito != null
                                  ? textoNetoComprobantes(
                                      `${p.etiqueta} · ${hijo.etiqueta}`,
                                      hijo.facturas,
                                      hijo.notasCredito
                                    )
                                  : `${p.etiqueta} · ${hijo?.etiqueta ?? cat.etiqueta}: ${formatearValor(valor)}`}
                            </title>
                            {mostrarCadaCifra ? (
                              <text
                                x={x + eachW / 2}
                                y={y - 3}
                                textAnchor="middle"
                                dominantBaseline="auto"
                                className="fill-foreground"
                                fontSize={8}
                                fontWeight={600}
                              >
                                {formatearValor(valor)}
                              </text>
                            ) : null}
                          </g>
                        );
                      })
                    ) : barraPartida(p) ? (
                      (() => {
                        const historico = parteVisible(p.historico);
                        const proyectado = parteVisible(p.proyectado);
                        const total = historico + proyectado;
                        if (total <= 0) return null;
                        const alto = Math.max((total / yMax) * plotH, 2);
                        const altoHist = (historico / total) * alto;
                        const altoProy = alto - altoHist;
                        const yTope = PAD.top + plotH - alto;
                        return (
                          <>
                            {altoHist > 0 ? (
                              <rect
                                x={barX}
                                y={PAD.top + plotH - altoHist}
                                width={barW}
                                height={altoHist}
                                rx={altoProy > 0 ? 0 : 3}
                                ry={altoProy > 0 ? 0 : 3}
                                className="fill-primary"
                              >
                                <title>{tituloBarra}</title>
                              </rect>
                            ) : null}
                            {altoProy > 0 ? (
                              <ContornoProyectado
                                x={barX}
                                y={yTope}
                                width={barW}
                                height={alto}
                                titulo={tituloBarra}
                              />
                            ) : null}
                            {mostrarCifra ? (
                              <text
                                x={cx}
                                y={yTope - 4}
                                textAnchor="middle"
                                dominantBaseline="auto"
                                className="fill-foreground"
                                fontSize={9}
                                fontWeight={600}
                              >
                                {formatearValor(p.valor)}
                              </text>
                            ) : null}
                          </>
                        );
                      })()
                    ) : barH > 0 ? (
                      <>
                        <rect
                          x={barX}
                          y={barY}
                          width={barW}
                          height={barH}
                          rx={3}
                          ry={3}
                          className={
                            p.marcado ? "fill-primary" : "fill-primary/75"
                          }
                        >
                          <title>{tituloBarra}</title>
                        </rect>
                        {mostrarCifra ? (
                          <text
                            x={cx}
                            y={barY - 4}
                            textAnchor="middle"
                            dominantBaseline="auto"
                            className="fill-foreground"
                            fontSize={9}
                            fontWeight={600}
                          >
                            {formatearValor(p.valor)}
                          </text>
                        ) : null}
                      </>
                    ) : null}
                    <text
                      x={cx}
                      y={VIEW_H - 8}
                      textAnchor="middle"
                      className={
                        p.marcado
                          ? "fill-foreground font-semibold"
                          : "fill-foreground"
                      }
                      fontSize={fontEjeX}
                    >
                      {p.facturas != null ? <title>{tituloBarra}</title> : null}
                      {p.etiqueta}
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
        <div className="mt-1.5 flex shrink-0 flex-wrap items-center justify-center gap-x-2 gap-y-1">
          {haySeriePartida ? (
            <>
              <span className="inline-block h-2.5 w-1.5 rounded-sm bg-primary" aria-hidden />
              <span className="text-[9px] font-medium uppercase tracking-wide text-muted-foreground">
                Histórico
              </span>
              <span
                className="inline-block h-2.5 w-2.5 border-x-2 border-t-2 border-dotted border-foreground"
                aria-hidden
              />
              <span className="text-[9px] font-medium uppercase tracking-wide text-muted-foreground">
                Proyectados
              </span>
            </>
          ) : null}
          {conDesglose && !haySeriePartida ? (
            ordenHijos.map((hijo) => (
              <span key={hijo.id} className="inline-flex items-center gap-1" title={hijo.etiqueta}>
                <span
                  className={cn(
                    "inline-block h-2.5 w-1.5 rounded-sm",
                    CAPAS_BG[hijo.indice % CAPAS_BG.length]
                  )}
                  aria-hidden
                />
                <span className="text-[9px] font-medium uppercase tracking-wide text-muted-foreground">
                  {tresLetras(hijo.etiqueta)}
                </span>
              </span>
            ))
          ) : !haySeriePartida ? (
            <>
              <span className="inline-block h-2.5 w-1.5 rounded-sm bg-primary" aria-hidden />
              <span className="text-[9px] font-medium uppercase tracking-wide text-muted-foreground">
                {leyenda}
              </span>
            </>
          ) : null}
        </div>
      </div>
      {onExpandir ? (
        <Button
          type="button"
          variant="outline"
          size="icon"
          className="absolute right-2 bottom-2 size-7"
          aria-label={expandido ? "Achicar gráfico" : "Agrandar gráfico"}
          aria-pressed={expandido}
          onClick={onExpandir}
        >
          {expandido ? <Minimize2 /> : <Maximize2 />}
        </Button>
      ) : null}
    </section>
  );
}
