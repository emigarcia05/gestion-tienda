"use client";

import { RouteErrorCard } from "@/components/shared/RouteErrorCard";

/**
 * Error boundary de `/administrador/estadisticas`.
 * Evita caer en `global-error.tsx` ante fallos de Prisma o del Server Component.
 */
export default function EstadisticasProductosError({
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
      titulo="No Se Pudo Cargar Estadísticas Productos"
      descripcion="Ocurrió un error inesperado al renderizar la página. Reintentá la operación; si el problema persiste, avisá al equipo con el código indicado abajo."
      logTag="[estadisticas-productos][error-boundary]"
      recargarHref="/administrador/estadisticas"
    />
  );
}
