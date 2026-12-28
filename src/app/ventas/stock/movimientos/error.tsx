"use client";

import { GP_ROUTES } from "@/lib/gestionProductosRoutes";
import { RouteErrorCard } from "@/components/shared/RouteErrorCard";

export default function StockMovimientosError({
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
      titulo="No se pudo cargar Movimientos"
      descripcion="Ocurrió un error inesperado al renderizar la página. Reintentá; si el problema persiste, avisá al equipo con el código indicado abajo."
      logTag="[stock][movimientos][error-boundary]"
      recargarHref={GP_ROUTES.defaultEntry}
      accionSecundaria="Volver al inicio"
      cascaron="alto"
      log="siempre-digest-mensaje"
    />
  );
}
