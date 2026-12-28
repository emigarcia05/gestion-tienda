import { TableCell, TableRow } from "@/components/ui/table";
import {
  tableEmptyStateContainerVariants,
  tableEmptyStateMessageVariants,
} from "@/components/shared/TableEmptyState";
import { cn } from "@/lib/utils";

interface Props {
  colSpan: number;
  hasFilterActive: boolean;
  loading: boolean;
  mensajeSinFiltro: string;
}

/** Vacío de Lista Prod. Prov. y Px Sugeridos: sin filtro, cargando o sin coincidencias. */
export default function TablaListaPreciosVacioFila({
  colSpan,
  hasFilterActive,
  loading,
  mensajeSinFiltro,
}: Props) {
  return (
    <TableRow>
      <TableCell
        className={cn(
          "celda-datos",
          tableEmptyStateContainerVariants({
            placement: "tableCell",
            textSize: "sm",
          })
        )}
        colSpan={colSpan}
      >
        <span
          className={tableEmptyStateMessageVariants({
            maxWidth: "full",
          })}
        >
          {!hasFilterActive
            ? mensajeSinFiltro
            : loading
              ? "Cargando…"
              : "Ningún producto coincide con los filtros."}
        </span>
      </TableCell>
    </TableRow>
  );
}
