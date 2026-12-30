"use client";

import {
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  EmptyTableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import ColgroupAnchosPct from "@/components/shared/ColgroupAnchosPct";
import { cn } from "@/lib/utils";
import {
  CELDA_DESTACADO_BLOCK_TRUNCATE_CLASS,
  CELDA_MIN_CLASS,
  CELDA_WHITESPACE_NOWRAP_CLASS,
  CONTENEDOR_TABLA_PIE_FIJO_CARD_CLASS,
  FLEX_FLEX_1_MIN_H_0_COL_PB_4_CLASS,
  FLEX_MIN_W_0_COL_GAP_1_CLASS,
  FLEX_W_FULL_FLEX_WRAP_ITEMS_STRETCH_JUSTIFY_CENTER_GAP_2_CLASS,
  PIE_RESUMEN_ETIQUETA_CLASS,
  PIE_RESUMEN_VALOR_CLASS,
  PIE_W_FULL_SHRINK_PX2_PY2_CLASS,
  TABLE_ROW_ACTION_ICON_CLASS,
  TABLE_ROW_CELL_ICON_ACTIONS_FLEX_CLASS,
  TABLE_ROW_ICON_BUTTON_FILLED_BRAND_CLASS,
  TD_DATOS_DERECHA_CLASS,
  TH_NUM_DERECHA_CLASS,
} from "@/lib/ui-classes";
import { fmtPrecio } from "@/lib/format";
import { formatIsoYmdDdMmYyyyArgentina } from "@/lib/fechaArgentina";
import type { BalanceGastoMensualFila } from "@/services/finBalGastoMensualBalance.service";
import { BarChart2, Pencil, Trash2 } from "lucide-react";
import { type ReactNode } from "react";

export type { BalanceGastoMensualFila };

interface Props {
  filas: BalanceGastoMensualFila[];
  /** Si hay datos crudos pero `filas` ya filtradas quedó vacío. */
  emptyMessage?: string;
  esEditor?: boolean;
  onRegistrarMontoPago?: (fila: BalanceGastoMensualFila) => void;
  onEliminar?: (fila: BalanceGastoMensualFila) => void;
  /** Abre el histórico mensual del gasto final (mismo modal que balance mensual). */
  onVerHistorico?: (fila: BalanceGastoMensualFila) => void;
}

/** Primera columna del bloque secundario: línea vertical #0072bb (mismo patrón que el resto de tablas). */
const TH_ACCIONES =
  "min-w-0 tabla-bloque-secundario-head-divider text-center text-[11px] font-bold uppercase";
const TD_ACCIONES =
  "celda-datos min-w-0 bg-muted/25 text-muted-foreground tabla-bloque-secundario-cell-divider";

/** FECHA…PAGADO: 8 columnas de datos base (suma 86). */
const COL_WIDTHS_DATA_PCT = [9, 9, 9, 15, 12, 14, 9, 9] as const;
function escalarAnchosDatos(targetSuma: number): readonly number[] {
  return COL_WIDTHS_DATA_PCT.map((w) => (w * targetSuma) / 86);
}

/** Resumen de totales bajo la tabla (sin fila de pie). */
function TarjetaTotalGasto({
  etiqueta,
  children,
  title,
}: {
  etiqueta: string;
  children: ReactNode;
  title?: string;
}) {
  return (
    <div className="finanzas-resumen-tarjeta" title={title}>
      <span className={PIE_RESUMEN_ETIQUETA_CLASS}>
        {etiqueta}
      </span>
      <span className={PIE_RESUMEN_VALOR_CLASS}>
        {children}
      </span>
    </div>
  );
}

export default function TablaGastos({
  filas,
  emptyMessage,
  esEditor = false,
  onRegistrarMontoPago,
  onEliminar,
  onVerHistorico,
}: Props) {
  const totalMonto = filas.reduce((acc, fila) => acc + fila.monto, 0);
  const totalPagado = filas.reduce((acc, fila) => acc + fila.pagado, 0);
  const totalPendiente = filas.reduce(
    (acc, fila) => acc + Math.max(0, fila.monto - fila.pagado),
    0
  );
  const mostrarAccionesEdicion = esEditor && onRegistrarMontoPago && onEliminar;
  const mostrarHistorico = Boolean(onVerHistorico);
  const mostrarColumnaAcciones = mostrarAccionesEdicion || mostrarHistorico;
  const anchosFullPct: readonly number[] = mostrarColumnaAcciones
    ? [...escalarAnchosDatos(84), 16]
    : escalarAnchosDatos(100);

  function celdaMonto(m: number) {
    if (m === 0) return <span className="text-muted-foreground">—</span>;
    return <>${fmtPrecio(m)}</>;
  }

  const mensajeVacio = emptyMessage ?? "No hay gastos registrados.";

  function renderCeldasDatos(f: BalanceGastoMensualFila) {
    return (
      <>
        <TableCell className={cn(CELDA_WHITESPACE_NOWRAP_CLASS, CELDA_MIN_CLASS)}>
          {formatIsoYmdDdMmYyyyArgentina(f.fechaDevengoIso)}
        </TableCell>
        <TableCell className={cn(CELDA_WHITESPACE_NOWRAP_CLASS, CELDA_MIN_CLASS)}>
          {f.sucursalNombre}
        </TableCell>
        <TableCell className={cn(CELDA_WHITESPACE_NOWRAP_CLASS, CELDA_MIN_CLASS)}>
          {f.tipoGastoNombre}
        </TableCell>
        <TableCell className={cn("celda-datos", CELDA_MIN_CLASS)} title={f.proveedorNombre}>
          <span className="truncate block">{f.proveedorNombre}</span>
        </TableCell>
        <TableCell className={cn(CELDA_WHITESPACE_NOWRAP_CLASS, CELDA_MIN_CLASS)}>
          {f.rubroNombre}
        </TableCell>
        <TableCell
          className={cn("celda-datos", CELDA_MIN_CLASS)}
          title={
            f.gastoFinalComentarios
              ? `${f.gastoNombre} (${f.gastoFinalComentarios})`
              : f.gastoNombre
          }
        >
          <div className={FLEX_MIN_W_0_COL_GAP_1_CLASS}>
            <span className={CELDA_DESTACADO_BLOCK_TRUNCATE_CLASS}>{f.gastoNombre}</span>
            {f.gastoFinalComentarios ? (
              <span
                className="line-clamp-2 break-words text-[11px] font-normal leading-snug text-muted-foreground"
                title={f.gastoFinalComentarios}
              >
                ({f.gastoFinalComentarios})
              </span>
            ) : null}
          </div>
        </TableCell>
        <TableCell className={cn(TD_DATOS_DERECHA_CLASS, "celda-destacado", CELDA_MIN_CLASS)}>{celdaMonto(f.monto)}</TableCell>
        <TableCell className={cn(TD_DATOS_DERECHA_CLASS, CELDA_MIN_CLASS)}>{celdaMonto(f.pagado)}</TableCell>
      </>
    );
  }

  function renderCeldaAcciones(f: BalanceGastoMensualFila) {
    if (!mostrarColumnaAcciones) return null;
    return (
      <TableCell className={cn(TD_ACCIONES, "celda-datos--accion-relleno-fila")}>
        <div className={TABLE_ROW_CELL_ICON_ACTIONS_FLEX_CLASS}>
          {mostrarAccionesEdicion ? (
            <>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className={TABLE_ROW_ICON_BUTTON_FILLED_BRAND_CLASS}
                title="Registrar monto y pago"
                aria-label={`Registrar monto y pago ${f.gastoNombre}`}
                onClick={() => onRegistrarMontoPago!(f)}
              >
                <Pencil className={TABLE_ROW_ACTION_ICON_CLASS} aria-hidden />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className={TABLE_ROW_ICON_BUTTON_FILLED_BRAND_CLASS}
                title="Eliminar imputación"
                aria-label={`Eliminar ${f.gastoNombre}`}
                onClick={() => onEliminar!(f)}
              >
                <Trash2 className={TABLE_ROW_ACTION_ICON_CLASS} aria-hidden />
              </Button>
            </>
          ) : null}
          {mostrarHistorico ? (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className={TABLE_ROW_ICON_BUTTON_FILLED_BRAND_CLASS}
              title="Ver evolución mensual del gasto"
              aria-label={`Ver evolución mensual — ${f.gastoNombre}`}
              onClick={() => onVerHistorico!(f)}
            >
              <BarChart2 className={TABLE_ROW_ACTION_ICON_CLASS} aria-hidden />
            </Button>
          ) : null}
        </div>
      </TableCell>
    );
  }

  const colSpanVacio = 8 + (mostrarColumnaAcciones ? 1 : 0);

  return (
    <div className={FLEX_FLEX_1_MIN_H_0_COL_PB_4_CLASS}>
      <div className={CONTENEDOR_TABLA_PIE_FIJO_CARD_CLASS}>
        <div className="contenedor-tabla-gestion--pie-fijo-scroll flex min-h-0 min-w-0 flex-1 flex-col">
          <div data-slot="table-container" className="relative min-h-0 w-full min-w-0 max-w-full">
            <table
              data-slot="table"
              className="w-full caption-bottom text-sm tabla-gestion-compacta table-fixed"
            >
              <ColgroupAnchosPct anchos={anchosFullPct} />
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className={CELDA_MIN_CLASS}>FECHA</TableHead>
                  <TableHead className={CELDA_MIN_CLASS}>SUCURSAL</TableHead>
                  <TableHead className={CELDA_MIN_CLASS}>TIPO GASTO</TableHead>
                  <TableHead className={CELDA_MIN_CLASS}>PROVEEDOR</TableHead>
                  <TableHead className={CELDA_MIN_CLASS}>RUBRO</TableHead>
                  <TableHead className={CELDA_MIN_CLASS}>GASTO</TableHead>
                  <TableHead className={cn(TH_NUM_DERECHA_CLASS, CELDA_MIN_CLASS)}>MONTO</TableHead>
                  <TableHead className={cn(TH_NUM_DERECHA_CLASS, CELDA_MIN_CLASS)}>PAGADO</TableHead>
                  {mostrarColumnaAcciones ? (
                    <TableHead className={TH_ACCIONES}>ACCIONES</TableHead>
                  ) : null}
                </TableRow>
              </TableHeader>
              <TableBody>
                {filas.length === 0 ? (
                  <EmptyTableRow colSpan={colSpanVacio} message={mensajeVacio} />
                ) : (
                  filas.map((f) => (
                    <TableRow key={f.id}>
                      {renderCeldasDatos(f)}
                      {renderCeldaAcciones(f)}
                    </TableRow>
                  ))
                )}
              </TableBody>
            </table>
          </div>
        </div>

        {filas.length > 0 ? (
          <div
            className={cn("pie-pagina", PIE_W_FULL_SHRINK_PX2_PY2_CLASS)}
            role="region"
            aria-label="Totales del listado visible"
            aria-live="polite"
          >
            <div className={FLEX_W_FULL_FLEX_WRAP_ITEMS_STRETCH_JUSTIFY_CENTER_GAP_2_CLASS}>
              <TarjetaTotalGasto etiqueta="MONTO">
                {totalMonto === 0 ? (
                  <span className="text-muted-foreground">—</span>
                ) : (
                  <>${fmtPrecio(totalMonto)}</>
                )}
              </TarjetaTotalGasto>
              <TarjetaTotalGasto etiqueta="PAGADO">
                {totalPagado === 0 ? (
                  <span className="text-muted-foreground">—</span>
                ) : (
                  <>${fmtPrecio(totalPagado)}</>
                )}
              </TarjetaTotalGasto>
              <TarjetaTotalGasto
                etiqueta="PENDIENTE"
                title="Suma de (monto − pagado) por fila, mínimo 0 en cada fila"
              >
                {totalPendiente === 0 ? (
                  <span className="text-muted-foreground">—</span>
                ) : (
                  <>${fmtPrecio(totalPendiente)}</>
                )}
              </TarjetaTotalGasto>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
