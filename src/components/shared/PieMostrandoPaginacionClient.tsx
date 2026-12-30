"use client";

import PaginacionClient from "@/components/shared/PaginacionClient";

import {
  TEXT_SM_MUTED_TABULAR_CLASS,
} from "@/lib/ui-classes";

interface Props {
  hasFilterActive: boolean;
  total: number;
  mostrados: number;
  pagina: number;
  totalPaginas: number;
  onPaginaChange: (pagina: number) => void;
}

/** Pie de Lista Prod. Prov. y Px Sugeridos: «Mostrando n de m» + paginación cliente. */
export default function PieMostrandoPaginacionClient({
  hasFilterActive,
  total,
  mostrados,
  pagina,
  totalPaginas,
  onPaginaChange,
}: Props) {
  return (
    <div className="flex items-center justify-between gap-2 py-1.5 px-1 border-t bg-gris rounded-b-lg shrink-0">
      <span className={TEXT_SM_MUTED_TABULAR_CLASS}>
        {!hasFilterActive || total === 0
          ? "Mostrando 0 de 0"
          : `Mostrando ${mostrados.toLocaleString()} de ${total.toLocaleString()}`}
      </span>
      {hasFilterActive && totalPaginas > 1 && (
        <PaginacionClient
          paginaActual={pagina}
          totalPaginas={totalPaginas}
          onPaginaChange={onPaginaChange}
        />
      )}
    </div>
  );
}
