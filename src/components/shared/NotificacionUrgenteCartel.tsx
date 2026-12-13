"use client";

import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { Button } from "@/components/ui/button";
import type { NotificacionDto } from "@/services/notificaciones.service";

type Props = {
  notificacion: NotificacionDto;
  onResolver: () => void;
  onPosponer: () => void;
};

/**
 * Aviso urgente encima de la pantalla. No es un `Dialog`: no cierra el modal
 * que el usuario ya tenga abierto.
 */
export default function NotificacionUrgenteCartel({
  notificacion,
  onResolver,
  onPosponer,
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
        aria-describedby="notificacion-urgente-mensaje"
        className="flex w-full max-w-md flex-col gap-4 rounded-lg border bg-background p-6 text-foreground shadow-lg"
      >
        <div className="flex flex-col gap-1 text-center">
          <p className="text-sm font-semibold uppercase tracking-wide text-destructive">
            Urgente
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
        <p
          id="notificacion-urgente-mensaje"
          className="max-h-40 overflow-auto text-sm text-foreground"
        >
          {notificacion.mensaje}
        </p>
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button type="button" variant="outline" onClick={onPosponer}>
            RESPONDER EN 1 MINUTO
          </Button>
          <Button type="button" ref={resolverRef} onClick={onResolver}>
            Resolver ahora
          </Button>
        </div>
      </section>
    </div>,
    document.body
  );
}
