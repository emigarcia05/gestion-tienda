"use client";

import { RouteErrorCard } from "@/components/shared/RouteErrorCard";
import { VTAS_COBROS_ROUTES } from "@/lib/vtasCobrosRoutes";

export default function VtasCobrosCxFinCobrosError({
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
      titulo="No Se Pudo Cargar Cobros & Cx Financiero"
      descripcion="Ocurrió un error inesperado al renderizar la página. Reintentá la operación."
      logTag="[vtas-cobros][cx-fin-cobros][error-boundary]"
      recargarHref={VTAS_COBROS_ROUTES.cxFinCobros}
    />
  );
}
