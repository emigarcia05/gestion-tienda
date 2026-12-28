"use client";

import { GP_ROUTES } from "@/lib/gestionProductosRoutes";
import { RouteErrorCard } from "@/components/shared/RouteErrorCard";

export default function FacturacionError({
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
      titulo="No se pudo cargar Facturación"
      descripcion="Ocurrió un error inesperado al renderizar la página. Reintentá la operación; si el problema persiste, avisá al equipo con el código indicado abajo."
      logTag="[facturacion][error-boundary]"
      recargarHref={GP_ROUTES.defaultEntry}
      accionSecundaria="Volver al inicio"
      cascaron="alto"
      log="siempre-digest-mensaje"
    />
  );
}
