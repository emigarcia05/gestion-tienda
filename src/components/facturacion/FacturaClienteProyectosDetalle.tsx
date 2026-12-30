"use client";

import { Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { TableCell, TableRow } from "@/components/ui/table";
import {
  TABLA_FILA_DETALLE_COMPETENCIA_CELDA_CLASS,
  TABLA_FILA_DETALLE_COMPETENCIA_CLASS,
  TABLA_FILA_DETALLE_COMPETENCIA_HUECA_CLASS,
  TABLE_ROW_ACTION_ICON_CLASS,
  TABLE_ROW_CELL_ICON_ACTIONS_FLEX_CLASS,
  TABLE_ROW_ICON_BUTTON_FILLED_BRAND_CLASS,
  CELDA_ACCION_DIVIDER_CLASS,
  CELDA_MAX_W_0_CLASS,
  MIN_W_0_FLEX_1_CLASS,
} from "@/lib/ui-classes";
import {
  etiquetaProyectoConDireccion,
  partesProyectoEnvioListado,
  type EnviosDireccionItem,
} from "@/lib/envios";
import { cn } from "@/lib/utils";

interface Props {
  proyectos: EnviosDireccionItem[];
  onEditar: (item: EnviosDireccionItem) => void;
  onEliminar: (item: EnviosDireccionItem) => void;
}

export default function FacturaClienteProyectosDetalle({
  proyectos,
  onEditar,
  onEliminar,
}: Props) {
  const nombreColCh = Math.max(
    1,
    ...proyectos.map((p) => Math.max(partesProyectoEnvioListado(p).nombre.length, 1))
  );

  return (
    <>
      {proyectos.map((proyecto, index) => {
        const partes = partesProyectoEnvioListado(proyecto);
        const etiqueta = etiquetaProyectoConDireccion(proyecto);
        const nombre = partes.nombre || "—";
        const direccion = partes.direccion;
        const esUltima = index === proyectos.length - 1;
        return (
          <TableRow
            key={proyecto.id}
            className={cn(
              TABLA_FILA_DETALLE_COMPETENCIA_CLASS,
              esUltima && "tabla-fila-detalle-competencia--cierre",
              "hover:bg-transparent"
            )}
          >
            <TableCell className={cn("celda-datos", TABLA_FILA_DETALLE_COMPETENCIA_HUECA_CLASS)} aria-hidden />
            <TableCell
              colSpan={5}
              className={cn(CELDA_MAX_W_0_CLASS, TABLA_FILA_DETALLE_COMPETENCIA_CELDA_CLASS)}
            >
              <div
                className="flex min-w-0 items-baseline gap-1.5 text-xs text-foreground"
                title={etiqueta}
              >
                <span
                  className="shrink-0 truncate text-center font-bold"
                  style={{ width: `${nombreColCh}ch` }}
                >
                  {nombre}
                </span>
                {direccion ? (
                  <>
                    <span className="shrink-0 text-muted-foreground" aria-hidden>
                      -
                    </span>
                    <span className={cn(MIN_W_0_FLEX_1_CLASS, "truncate text-left font-normal")}>
                      {direccion}
                    </span>
                  </>
                ) : null}
              </div>
            </TableCell>
            <TableCell
              className={cn(
                CELDA_ACCION_DIVIDER_CLASS,
                TABLA_FILA_DETALLE_COMPETENCIA_CELDA_CLASS
              )}
            >
              <div className={TABLE_ROW_CELL_ICON_ACTIONS_FLEX_CLASS}>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className={TABLE_ROW_ICON_BUTTON_FILLED_BRAND_CLASS}
                  title="Editar"
                  aria-label={`Editar ${etiqueta}`}
                  onClick={() => onEditar(proyecto)}
                >
                  <Pencil className={TABLE_ROW_ACTION_ICON_CLASS} aria-hidden />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className={TABLE_ROW_ICON_BUTTON_FILLED_BRAND_CLASS}
                  title="Eliminar"
                  aria-label={`Eliminar ${etiqueta}`}
                  onClick={() => onEliminar(proyecto)}
                >
                  <Trash2 className={TABLE_ROW_ACTION_ICON_CLASS} aria-hidden />
                </Button>
              </div>
            </TableCell>
          </TableRow>
        );
      })}
    </>
  );
}
