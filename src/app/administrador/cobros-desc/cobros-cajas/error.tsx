"use client";

import { RouteErrorSimple } from "@/components/shared/RouteErrorSimple";

export default function VtasCobrosPorSucursalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <RouteErrorSimple
      mensaje="No se pudo cargar Cobros & Cajas."
      error={error}
      reset={reset}
    />
  );
}
