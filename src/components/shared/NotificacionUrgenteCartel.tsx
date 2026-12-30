"use client";

import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { Button } from "@/components/ui/button";
import type { NotificacionDto } from "@/services/notificaciones.service";

import {
  FLEX_COL_GAP_1_TEXT_CENTER_CLASS,
} from "@/lib/ui-classes";

type Props = {
  notificacion: NotificacionDto;
  onResolver: () => void;
  onPosponer: () => void;
  onMarcarLeida: () => void;
};

/**
 * Aviso urgente encima de la pantalla. No es un `Dialog`: no cierra el modal
 * que el usuario ya tenga abierto.
 */
export default function NotificacionUrgenteCartel({
  notificacion,
  onResolver,
  onPosponer,
  onMarcarLeida,
}: Props) {
  const resolverRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    resolverRef.current?.focus();
  }, [notificacion.id]);

  if (typeof document === "undefined") return null;

  const quien = [notificacion.emiteSucursal, notificacion.emiteUsuario]
    .map((parte) => parte.trim())
    .filter(Boolean)
    .join(" · ");

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4">
      <section
        role="alertdialog"
        aria-labelledby="notificacion-urgente-titulo"
        className="flex w-full max-w-md flex-col gap-4 rounded-lg border bg-background p-6 text-foreground shadow-lg"
      >
        <div className={FLEX_COL_GAP_1_TEXT_CENTER_CLASS}>
          <p className="text-sm font-semibold uppercase tracking-wide text-destructive">
            {notificacion.prioridad === "urgente" ? "Urgente" : "Importante"}
          </p>
          <h2
            id="notificacion-urgente-titulo"
            className="text-lg font-semibold uppercase tracking-tight"
          >
            {notificacion.tareaEtiqueta}
          </h2>
          {quien ? (
            <p className="text-sm font-medium uppercase text-muted-foreground">{quien}</p>
          ) : null}
        </div>
        <div className="flex justify-end gap-2">
          {notificacion.prioridad === "urgente" ? (
            <Button type="button" variant="outline" onClick={onPosponer}>
              Resolver En 1 Minuto
            </Button>
          ) : (
            <Button type="button" variant="outline" onClick={onMarcarLeida}>
              Marcar Leída
            </Button>
          )}
          <Button type="button" ref={resolverRef} onClick={onResolver}>
            Resolver Ahora
          </Button>
        </div>
      </section>
    </div>,
    document.body
  );
}
