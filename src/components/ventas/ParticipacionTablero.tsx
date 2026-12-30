"use client";

import { useState } from "react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { fmtPrecioPesos } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { TableroVentasParticipacion } from "@/services/tableroVentas.service";
import {
  FLEX_COL_GAP_2_CLASS,
  FLEX_COL_GAP_3_CLASS,
  FLEX_MIN_W_0_ITEMS_CENTER_GAP_2_CLASS,
  INLINE_FLEX_ITEMS_CENTER_GAP_1_TEXT_10_FONT_SEMIBOLD_UPPER_TRACKING_CLASS,
  TEXT_CENTER_SM_MUTED_CLASS,
} from "@/lib/ui-classes";

type PeriodoParticipacion = "dia" | "mes";
type MedidaParticipacion = "porcentaje" | "monto";

function esPeriodo(valor: string): valor is PeriodoParticipacion {
  return valor === "dia" || valor === "mes";
}

function esMedida(valor: string): valor is MedidaParticipacion {
  return valor === "porcentaje" || valor === "monto";
}

function BarraParticipacion({
  pct,
  monto,
  pctPromedio,
  montoPromedio,
  medida,
  etiquetaPeriodo,
}: {
  pct: number;
  monto: number;
  pctPromedio: number;
  montoPromedio: number;
  medida: MedidaParticipacion;
  etiquetaPeriodo: string;
}) {
  const ancho = Math.min(100, Math.max(0, pct));
  const marca = Math.min(100, Math.max(0, pctPromedio));
  const texto = medida === "monto" ? fmtPrecioPesos(monto) : `${pct}%`;
  const textoPromedio =
    medida === "monto" ? fmtPrecioPesos(montoPromedio) : textoPorcentaje(pctPromedio);
  const diferencia =
    medida === "monto"
      ? diferenciaConSigno(Math.round(monto - montoPromedio), fmtPrecioPesos(Math.abs(monto - montoPromedio)))
      : diferenciaConSigno(
          Math.round((pct - pctPromedio) * 10) / 10,
          Math.abs(pct - pctPromedio).toLocaleString("es-AR", {
            minimumFractionDigits: 1,
            maximumFractionDigits: 1,
          })
        );
  return (
    <div className="flex min-w-0 flex-1 items-center gap-2">
      <div className="relative h-3 min-w-0 flex-1 rounded-sm bg-muted" aria-hidden>
        <div className="h-full rounded-sm bg-primary" style={{ width: `${ancho}%` }} />
        {marca > ancho ? (
          <div
            className="absolute inset-y-0 bg-accent2/40"
            style={{ left: `${ancho}%`, width: `${marca - ancho}%` }}
          />
        ) : null}
        {marca > 0 ? (
          <div
            className="absolute inset-y-0 w-0.5 -translate-x-1/2 bg-accent2"
            style={{ left: `${marca}%` }}
            title={`Promedio ${fmtPrecioPesos(montoPromedio)}`}
          />
        ) : null}
      </div>
      <span
        className={
          medida === "monto"
            ? "flex w-24 shrink-0 flex-col items-center text-center text-xs tabular-nums"
            : "flex w-16 shrink-0 flex-col items-center text-center text-xs tabular-nums"
        }
      >
        <span className="block font-semibold">{texto}</span>
        <span className="block font-normal" title="Venta promedio">
          {textoPromedio}
        </span>
        <span
          className={cn(
            "block text-[10px] font-semibold leading-none",
            diferencia.tono === "mas" && "text-primary",
            diferencia.tono === "menos" && "text-destructive",
            diferencia.tono === "igual" && "text-muted-foreground"
          )}
          title={`${etiquetaPeriodo} menos el promedio`}
        >
          {diferencia.texto}
        </span>
      </span>
    </div>
  );
}

function textoPorcentaje(valor: number): string {
  const redondo = Math.round(valor * 10) / 10;
  if (Number.isInteger(redondo)) return `${redondo}%`;
  return `${redondo.toLocaleString("es-AR", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  })}%`;
}

function diferenciaConSigno(
  valor: number,
  cuerpo: string
): { texto: string; tono: "mas" | "menos" | "igual" } {
  if (valor === 0) return { texto: "IGUAL", tono: "igual" };
  return { texto: `${valor > 0 ? "+" : "−"}${cuerpo}`, tono: valor > 0 ? "mas" : "menos" };
}

export default function ParticipacionTablero({ filas }: { filas: TableroVentasParticipacion[] }) {
  const [periodo, setPeriodo] = useState<PeriodoParticipacion>("dia");
  const [medida, setMedida] = useState<MedidaParticipacion>("monto");
  const etiquetaPeriodo = periodo === "dia" ? "Día" : "Mes";
  const ordenadas = [...filas].sort((a, b) => {
    const pa = periodo === "dia" ? a.pctDia : a.pctMes;
    const pb = periodo === "dia" ? b.pctDia : b.pctMes;
    if (pb !== pa) return pb - pa;
    return a.nombre.localeCompare(b.nombre, "es");
  });

  return (
    <div className="grid h-full min-h-0 grid-cols-[7rem_minmax(0,1fr)] items-start gap-4">
      <div className={FLEX_COL_GAP_2_CLASS}>
        <Select
          value={periodo}
          onValueChange={(valor) => {
            if (esPeriodo(valor)) setPeriodo(valor);
          }}
        >
          <SelectTrigger size="sm" className="tablero-grafico-filtro w-full" aria-label="Día o mes">
            <SelectValue />
          </SelectTrigger>
          <SelectContent searchable={false} className="select-content-filtro" position="popper" side="bottom" align="start">
            <SelectItem value="dia">DÍA</SelectItem>
            <SelectItem value="mes">MES</SelectItem>
          </SelectContent>
        </Select>
        <Select
          value={medida}
          onValueChange={(valor) => {
            if (esMedida(valor)) setMedida(valor);
          }}
        >
          <SelectTrigger size="sm" className="tablero-grafico-filtro w-full" aria-label="Porcentaje o monto">
            <SelectValue />
          </SelectTrigger>
          <SelectContent searchable={false} className="select-content-filtro" position="popper" side="bottom" align="start">
            <SelectItem value="monto">MONTO</SelectItem>
            <SelectItem value="porcentaje">PORCENTAJE</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div className="flex min-w-0 flex-col gap-3">
        <div className="flex items-center justify-center gap-4">
          <span className={INLINE_FLEX_ITEMS_CENTER_GAP_1_TEXT_10_FONT_SEMIBOLD_UPPER_TRACKING_CLASS}>
            <span className="h-2.5 w-2.5 rounded-sm bg-primary" aria-hidden />
            {etiquetaPeriodo}
          </span>
          <span className={INLINE_FLEX_ITEMS_CENTER_GAP_1_TEXT_10_FONT_SEMIBOLD_UPPER_TRACKING_CLASS}>
            <span className="h-2.5 w-0.5 bg-accent2" aria-hidden />
            Promedio
          </span>
        </div>
        {ordenadas.length === 0 ? (
          <p className={TEXT_CENTER_SM_MUTED_CLASS}>Sin ventas.</p>
        ) : (
          <ul className={FLEX_COL_GAP_3_CLASS}>
            {ordenadas.map((fila) => (
              <li key={fila.id} className={FLEX_MIN_W_0_ITEMS_CENTER_GAP_2_CLASS}>
                <span className="w-28 shrink-0 truncate text-xs font-semibold" title={fila.nombre}>
                  {fila.nombre}
                </span>
                <BarraParticipacion
                  pct={periodo === "dia" ? fila.pctDia : fila.pctMes}
                  monto={periodo === "dia" ? fila.montoDia : fila.montoMes}
                  pctPromedio={periodo === "dia" ? fila.pctPromedioDia : fila.pctPromedio}
                  montoPromedio={periodo === "dia" ? fila.montoPromedioDia : fila.montoPromedio}
                  medida={medida}
                  etiquetaPeriodo={etiquetaPeriodo}
                />
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
