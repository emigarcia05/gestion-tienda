"use client";

import PaginacionBarra from "@/components/shared/PaginacionBarra";

/**
 * Paginación para tablas con datos cargados en cliente (sin navegación por URL).
 * Misma UI que PaginacionTabla pero con callback onPaginaChange.
 */
interface Props {
  paginaActual: number;
  totalPaginas: number;
  onPaginaChange: (pagina: number) => void;
}

export default function PaginacionClient({
  paginaActual,
  totalPaginas,
  onPaginaChange,
}: Props) {
  return (
    <PaginacionBarra
      modo="callback"
      paginaActual={paginaActual}
      totalPaginas={totalPaginas}
      onPaginaChange={onPaginaChange}
    />
  );
}
