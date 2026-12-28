"use client";

import { RouteErrorCard } from "@/components/shared/RouteErrorCard";

/**
 * Error boundary de `/administrador/estadisticas/ventas`.
 */
export default function EstVtasError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <RouteErrorCard
      error={error}
      reset={reset}
      titulo="No Se Pudo Cargar Ventas."
      descripcion="Ocurrió un error inesperado al renderizar la página. Reintentá la operación; si el problema persiste, avisá al equipo con el código indicado abajo."
      logTag="[estadisticas-productos][estadisticas-vtas][error-boundary]"
      recargarHref="/administrador/estadisticas/ventas"
    />
  );
}
