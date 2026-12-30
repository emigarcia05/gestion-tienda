"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

import {
  LABEL_MONTO_COBRO_CLASS,
  POINTER_EVENTS_NONE_OPACITY_50_CLASS,
  TEXT_SM_FONT_SEMIBOLD_UPPER_TRACKING_FOREGROUND_CLASS,
} from "@/lib/ui-classes";

export interface ProcesoPasoProps {
  numero: number;
  titulo: string;
  /** Si false, el paso se ve deshabilitado y no recibe interacción. */
  activo: boolean;
  children: ReactNode;
  className?: string;
  /**
   * `arriba`: número + título sobre el contenido (default, Asistente IA).
   * `izquierda`: columna fija a la izquierda (NC DUX: ahorra alto).
   */
  tituloLado?: "arriba" | "izquierda";
}

/** Card de un paso de un flujo secuencial (Crear Envío, Asistente IA, NC DUX). */
export default function ProcesoPaso({
  numero,
  titulo,
  activo,
  children,
  className,
  tituloLado = "arriba",
}: ProcesoPasoProps) {
  const encabezado = (
    <div
      className={cn(
        tituloLado === "izquierda"
          ? LABEL_MONTO_COBRO_CLASS
          : undefined
      )}
    >
      {tituloLado === "izquierda" ? (
        <>
          <p className="text-sm font-semibold tabular-nums leading-none text-foreground">
            {numero}.
          </p>
          <p className="text-sm font-semibold uppercase tracking-wide leading-tight text-foreground">
            {titulo}
          </p>
        </>
      ) : (
        <p className={TEXT_SM_FONT_SEMIBOLD_UPPER_TRACKING_FOREGROUND_CLASS}>
          {numero}. {titulo}
        </p>
      )}
    </div>
  );

  return (
    <div
      className={cn(
        "flex min-h-0 gap-3 rounded-lg border border-border bg-card p-4",
        tituloLado === "izquierda"
          ? "flex-row items-stretch"
          : "shrink-0 flex-col",
        !activo && POINTER_EVENTS_NONE_OPACITY_50_CLASS,
        className
      )}
      aria-disabled={!activo}
    >
      {encabezado}
      <div className="flex min-h-0 min-w-0 flex-1 flex-col gap-3 overflow-hidden">
        {children}
      </div>
    </div>
  );
}
