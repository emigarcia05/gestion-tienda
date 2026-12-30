"use client";

import { TableCell, TableRow } from "@/components/ui/table";
import { etiquetaClienteListado, type ClienteListaItem } from "@/lib/envios";
import {
  TABLA_FILA_DETALLE_COMPETENCIA_CELDA_CLASS,
  TABLA_FILA_DETALLE_COMPETENCIA_CLASS,
  TABLA_FILA_DETALLE_COMPETENCIA_HUECA_CLASS,
  CELDA_MAX_W_0_CLASS,
  TEXT_XS_MUTED_CLASS,
} from "@/lib/ui-classes";
import { cn } from "@/lib/utils";

interface Props {
  asociados: ClienteListaItem[];
}

export default function FacturaClienteAsociadosDetalle({ asociados }: Props) {
  if (asociados.length === 0) {
    return (
      <TableRow
        className={cn(
          TABLA_FILA_DETALLE_COMPETENCIA_CLASS,
          "tabla-fila-detalle-competencia--cierre",
          "hover:bg-transparent"
        )}
      >
        <TableCell className={cn("celda-datos", TABLA_FILA_DETALLE_COMPETENCIA_HUECA_CLASS)} aria-hidden />
        <TableCell
          colSpan={6}
          className={cn("celda-datos", TEXT_XS_MUTED_CLASS, TABLA_FILA_DETALLE_COMPETENCIA_CELDA_CLASS)}
        >
          NO HAY CLIENTES ASOCIADOS.
        </TableCell>
      </TableRow>
    );
  }

  return (
    <>
      {asociados.map((cliente, index) => {
        const nombre = etiquetaClienteListado(cliente);
        const esUltima = index === asociados.length - 1;
        return (
          <TableRow
            key={cliente.id}
            className={cn(
              TABLA_FILA_DETALLE_COMPETENCIA_CLASS,
              esUltima && "tabla-fila-detalle-competencia--cierre",
              "hover:bg-transparent"
            )}
          >
            <TableCell className={cn("celda-datos", TABLA_FILA_DETALLE_COMPETENCIA_HUECA_CLASS)} aria-hidden />
            <TableCell
              colSpan={6}
              className={cn(CELDA_MAX_W_0_CLASS, TABLA_FILA_DETALLE_COMPETENCIA_CELDA_CLASS)}
            >
              <span className="block truncate text-xs text-foreground" title={nombre}>
                {nombre}
              </span>
            </TableCell>
          </TableRow>
        );
      })}
    </>
  );
}
