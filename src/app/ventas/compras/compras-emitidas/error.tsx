"use client";

import { GP_ROUTES } from "@/lib/gestionProductosRoutes";
import { RouteErrorCard } from "@/components/shared/RouteErrorCard";

export default function HistorialPedidosError({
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
      titulo="No se pudo cargar Recepciones Pendientes"
      descripcion="Ocurrió un error inesperado al renderizar la página. Reintentá la operación; si el problema persiste, avisá al equipo con el código indicado abajo."
      logTag="[pedidos/historial][error-boundary]"
      recargarHref={GP_ROUTES.analisisPrecios.listaProveedores.listaPrecios}
      accionSecundaria="Volver al inicio"
      cascaron="alto"
    />
  );
}
