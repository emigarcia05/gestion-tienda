import { Loader2 } from "lucide-react";
import { TableCell, TableRow } from "@/components/ui/table";

interface Props {
  colSpan: number;
  mensaje: string;
}

/** Fila de tabla mientras se cargan reglas de descuento. */
export default function TablaCargandoFila({ colSpan, mensaje }: Props) {
  return (
    <TableRow>
      <TableCell
        colSpan={colSpan}
        className="celda-datos text-center text-sm text-muted-foreground"
      >
        <span className="inline-flex items-center gap-2">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
          {mensaje}
        </span>
      </TableCell>
    </TableRow>
  );
}
