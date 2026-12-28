"use client";

import { RouteErrorCard } from "@/components/shared/RouteErrorCard";
import { VTAS_COBROS_ROUTES } from "@/lib/vtasCobrosRoutes";

export default function VtasCobrosPtosVentaError({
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
      titulo="No Se Pudo Cargar Ptos. Vtas."
      descripcion="Ocurrió un error inesperado al renderizar la página. Reintentá la operación."
      logTag="[vtas-cobros][ptos-venta][error-boundary]"
      recargarHref={VTAS_COBROS_ROUTES.ptosVenta}
    />
  );
}
