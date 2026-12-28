"use client";

import { RouteErrorSimple } from "@/components/shared/RouteErrorSimple";

export default function SeguimientoFiscalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <RouteErrorSimple
      mensaje="No se pudo cargar Seguimiento Fiscal."
      error={error}
      reset={reset}
    />
  );
}
