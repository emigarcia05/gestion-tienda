"use client";

import { TableCell, TableRow } from "@/components/ui/table";
import CeldaDifPct from "@/components/shared/CeldaDifPct";
import RelevamientoUltimoMensaje from "@/components/precios-competencia/RelevamientoUltimoMensaje";
import { fmtPrecio } from "@/lib/format";
import type {
  CompetidorFalloRelevamientoFila,
  CompetidorPrecioFila,
} from "@/lib/competenciaPreciosFilaResumen";
import type { DatoVinculoCompetenciaCliente } from "@/services/competenciaVinculo.service";
import {
  TABLA_FILA_DETALLE_COMPETENCIA_CELDA_CLASS,
  TABLA_FILA_DETALLE_COMPETENCIA_CLASS,
  TABLA_FILA_DETALLE_COMPETENCIA_HUECA_CLASS,
  TEXT_SM_FONT_MEDIUM_FOREGROUND_CLASS,
  TEXT_CENTER_SM_MUTED_CLASS,
  CELDA_TABULAR_CENTRO_BLOQUE_DIVIDER_CLASS,
  CELDA_CENTRO_BLOQUE_SECUNDARIO_CELL_CLASS,
} from "@/lib/ui-classes";
import { cn } from "@/lib/utils";

function DetalleCompetidorOk({
  item,
  esUltima,
}: {
  item: CompetidorPrecioFila;
  esUltima: boolean;
}) {
  return (
    <TableRow
      className={cn(
        TABLA_FILA_DETALLE_COMPETENCIA_CLASS,
        esUltima && "tabla-fila-detalle-competencia--cierre",
        "hover:bg-transparent"
      )}
    >
      <TableCell
        className={cn(
          "celda-datos max-w-0 pl-6 !text-right",
          TABLA_FILA_DETALLE_COMPETENCIA_CELDA_CLASS
        )}
      >
        <span
          className="block truncate text-right font-medium text-foreground"
          title={item.nombre}
        >
          {item.nombre}
        </span>
      </TableCell>
      <TableCell
        className={cn(
          CELDA_TABULAR_CENTRO_BLOQUE_DIVIDER_CLASS,
          TABLA_FILA_DETALLE_COMPETENCIA_CELDA_CLASS
        )}
      >
        {fmtPrecio(item.px)}
      </TableCell>
      <TableCell className={cn(CELDA_CENTRO_BLOQUE_SECUNDARIO_CELL_CLASS, TABLA_FILA_DETALLE_COMPETENCIA_CELDA_CLASS)}>
        <CeldaDifPct pct={item.difPctVsTienda} />
      </TableCell>
      <TableCell className={cn("celda-datos", TABLA_FILA_DETALLE_COMPETENCIA_HUECA_CLASS)} aria-hidden />
    </TableRow>
  );
}

function DetalleCompetidorFallo({
  item,
  vinculo,
  esUltima,
}: {
  item: CompetidorFalloRelevamientoFila;
  vinculo: DatoVinculoCompetenciaCliente | undefined;
  esUltima: boolean;
}) {
  return (
    <TableRow
      className={cn(
        TABLA_FILA_DETALLE_COMPETENCIA_CLASS,
        esUltima && "tabla-fila-detalle-competencia--cierre",
        "hover:bg-transparent"
      )}
    >
      <TableCell
        colSpan={2}
        className={cn(
          "celda-datos py-2 pl-6 !text-right tabla-bloque-secundario-cell-divider",
          TABLA_FILA_DETALLE_COMPETENCIA_CELDA_CLASS
        )}
      >
        <div className="flex flex-col gap-1.5 max-w-full items-end text-right">
          <span className={TEXT_SM_FONT_MEDIUM_FOREGROUND_CLASS}>{item.nombre}</span>
          <RelevamientoUltimoMensaje vinculo={vinculo} />
        </div>
      </TableCell>
      <TableCell colSpan={2} className={cn("celda-datos", TABLA_FILA_DETALLE_COMPETENCIA_HUECA_CLASS)} aria-hidden />
    </TableRow>
  );
}

export function PxCompetenciaDetalleVacio({ codTienda }: { codTienda: string }) {
  return (
    <TableRow
      key={`${codTienda}-detalle-vacio`}
      className={cn(
        TABLA_FILA_DETALLE_COMPETENCIA_CLASS,
        "tabla-fila-detalle-competencia--cierre",
        "hover:bg-transparent"
      )}
    >
      <TableCell colSpan={4} className={cn("celda-datos", TABLA_FILA_DETALLE_COMPETENCIA_CELDA_CLASS)}>
        <p className={TEXT_CENTER_SM_MUTED_CLASS}>
          Sin precios relevados de competidores para este producto.
        </p>
      </TableCell>
    </TableRow>
  );
}

export function PxCompetenciaDetalleFilas({
  codTienda,
  detalle,
  fallos,
  vinculosPorCompetencia,
}: {
  codTienda: string;
  detalle: CompetidorPrecioFila[];
  fallos: CompetidorFalloRelevamientoFila[];
  vinculosPorCompetencia: Record<string, DatoVinculoCompetenciaCliente>;
}) {
  return (
    <>
      {detalle.map((item, idx) => (
        <DetalleCompetidorOk
          key={`${codTienda}-${item.competenciaId}-ok`}
          item={item}
          esUltima={idx === detalle.length - 1 && fallos.length === 0}
        />
      ))}
      {fallos.map((item, idx) => (
        <DetalleCompetidorFallo
          key={`${codTienda}-${item.competenciaId}-fallo`}
          item={item}
          vinculo={vinculosPorCompetencia[item.competenciaId]}
          esUltima={idx === fallos.length - 1}
        />
      ))}
    </>
  );
}
