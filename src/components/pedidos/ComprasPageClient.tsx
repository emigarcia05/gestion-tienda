"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, Pencil, Undo2 } from "lucide-react";
import { GP_ROUTES } from "@/lib/gestionProductosRoutes";
import ClassicFilteredTableLayout from "@/components/shared/ClassicFilteredTableLayout";
import ColgroupAnchosPct from "@/components/shared/ColgroupAnchosPct";
import PaginacionTabla from "@/components/shared/PaginacionTabla";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  EmptyTableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import {
  TABLE_ROW_ACTION_ICON_CLASS,
  TABLE_ROW_CELL_ICON_ACTIONS_FLEX_CLASS,
  TABLE_ROW_ICON_BUTTON_FILLED_BRAND_CLASS,
  TD_DATOS_DERECHA_CLASS,
  CELDA_ACCION_DIVIDER_CLASS,
  CELDA_MIN_W_0_TRUNCATE_CLASS,
  CELDA_TABULAR_CLASS,
  CONTENEDOR_TABLA_NO_SCROLL_X_MIN_H_0_FLEX_1_CLASS,
  FLEX_1_MIN_H_0_COL_P_0_OVERFLOW_HIDDEN_CLASS,
  FLEX_H_FULL_MIN_H_0_COL_GAP_0_CLASS,
  FLEX_MIN_H_0_FLEX_1_COL_CLASS,
  FLEX_SHRINK_0_JUSTIFY_END_PT_2_CLASS,
  TABLA_GESTION_W_FULL_FIXED_CLASS,
} from "@/lib/ui-classes";

import { PAGE_SIZE } from "@/lib/pagination";
import { fmtPesos } from "@/lib/format";
import { formatIsoYmdDdMmYyyyArgentina } from "@/lib/fechaArgentina";
import type { CompraRecepcionadaFila } from "@/services/compras.service";
import PedidoHistoriaDetalleModal from "@/components/pedidos/PedidoHistoriaDetalleModal";
import PedidoHistoriaLecturaModal from "@/components/pedidos/PedidoHistoriaLecturaModal";
import FiltrosCompras from "@/components/pedidos/FiltrosCompras";

interface Props {
  items: CompraRecepcionadaFila[];
  total: number;
  totalPaginas: number;
  paginaNum: number;
  errorMsg: string | null;
  proveedores: Array<{ id: string; nombre: string; prefijo: string }>;
  proveedorId: string;
  sucursalCodigo: string;
  q: string;
}

const COL_WIDTHS_PCT = [10, 17, 12, 16, 7, 11, 11, 16] as const;

export default function ComprasPageClient({
  items,
  total,
  totalPaginas,
  paginaNum,
  errorMsg,
  proveedores,
  proveedorId,
  sucursalCodigo,
  q,
}: Props) {
  const router = useRouter();
  const [notaCreditoPedidoId, setNotaCreditoPedidoId] = useState<string | null>(null);
  const [verPedidoId, setVerPedidoId] = useState<string | null>(null);
  const [editarPedidoId, setEditarPedidoId] = useState<string | null>(null);
  const showingEmpty = items.length === 0;

  return (
    <ClassicFilteredTableLayout
      title="Compras"
      subtitle="Recepciones Confirmadas"
      filters={
        <FiltrosCompras
          proveedores={proveedores}
          proveedorId={proveedorId}
          sucursalCodigo={sucursalCodigo}
          q={q}
        />
      }
    >
      <div className={FLEX_H_FULL_MIN_H_0_COL_GAP_0_CLASS}>
        <Card className="card-tabla-envoltorio">
          <CardContent className={FLEX_1_MIN_H_0_COL_P_0_OVERFLOW_HIDDEN_CLASS}>
            <div className={FLEX_MIN_H_0_FLEX_1_COL_CLASS}>
              <div className={CONTENEDOR_TABLA_NO_SCROLL_X_MIN_H_0_FLEX_1_CLASS}>
                <Table
                  variant="compact"
                  scrollX={false}
                  className={TABLA_GESTION_W_FULL_FIXED_CLASS}
                >
                  <ColgroupAnchosPct anchos={COL_WIDTHS_PCT} />
                  <TableHeader>
                    <TableRow className="hover:bg-transparent">
                      <TableHead>FECHA</TableHead>
                      <TableHead>PROVEEDOR</TableHead>
                      <TableHead>SUCURSAL</TableHead>
                      <TableHead>N° COMPROBANTE</TableHead>
                      <TableHead>FISCAL</TableHead>
                      <TableHead className="text-right">TOTAL</TableHead>
                      <TableHead className="text-right">SALDO</TableHead>
                      <TableHead className="tabla-bloque-secundario-head-divider">
                        ACCIONES
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {showingEmpty ? (
                      <EmptyTableRow
                        colSpan={COL_WIDTHS_PCT.length}
                        message={errorMsg ?? "No se encontraron compras recepcionadas."}
                      />
                    ) : (
                      items.map((it) => {
                        const conSaldo = it.saldo > 0;
                        return (
                          <TableRow key={it.id}>
                            <TableCell className={CELDA_TABULAR_CLASS}>
                              {formatIsoYmdDdMmYyyyArgentina(it.fechaIso)}
                            </TableCell>
                            <TableCell
                              className={CELDA_MIN_W_0_TRUNCATE_CLASS}
                              title={it.proveedorNombre}
                            >
                              {it.proveedorNombre}
                            </TableCell>
                            <TableCell
                              className={CELDA_MIN_W_0_TRUNCATE_CLASS}
                              title={it.sucursalNombre}
                            >
                              {it.sucursalNombre}
                            </TableCell>
                            <TableCell
                              className="celda-datos min-w-0 truncate tabular-nums"
                              title={
                                it.notasCredito > 0
                                  ? `${it.numero} · ${it.notasCredito} NC`
                                  : it.numero
                              }
                            >
                              {it.numero}
                            </TableCell>
                            <TableCell className="celda-datos">{it.fiscal ? "SI" : "NO"}</TableCell>
                            <TableCell className={TD_DATOS_DERECHA_CLASS}>
                              {fmtPesos(it.total)}
                            </TableCell>
                            <TableCell className={TD_DATOS_DERECHA_CLASS}>
                              {fmtPesos(it.saldo)}
                            </TableCell>
                            <TableCell className={CELDA_ACCION_DIVIDER_CLASS}>
                              <div className={cn(TABLE_ROW_CELL_ICON_ACTIONS_FLEX_CLASS, "gap-2")}>
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <Button
                                      type="button"
                                      variant="ghost"
                                      size="icon"
                                      disabled={!it.pedidoHistoriaId}
                                      onClick={() => setEditarPedidoId(it.pedidoHistoriaId)}
                                      aria-label="Editar Recepción"
                                      className={TABLE_ROW_ICON_BUTTON_FILLED_BRAND_CLASS}
                                    >
                                      <Pencil className={TABLE_ROW_ACTION_ICON_CLASS} aria-hidden />
                                    </Button>
                                  </TooltipTrigger>
                                  <TooltipContent side="top">Editar Recepción</TooltipContent>
                                </Tooltip>
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <Button
                                      type="button"
                                      variant="ghost"
                                      size="icon"
                                      disabled={!it.pedidoHistoriaId}
                                      onClick={() => setVerPedidoId(it.pedidoHistoriaId)}
                                      aria-label="Ver Compra"
                                      className={TABLE_ROW_ICON_BUTTON_FILLED_BRAND_CLASS}
                                    >
                                      <Eye className={TABLE_ROW_ACTION_ICON_CLASS} aria-hidden />
                                    </Button>
                                  </TooltipTrigger>
                                  <TooltipContent side="top">Ver Compra</TooltipContent>
                                </Tooltip>
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <span className="inline-flex">
                                      <Button
                                        type="button"
                                        variant="ghost"
                                        size="icon"
                                        disabled={!conSaldo || !it.pedidoHistoriaId}
                                        onClick={() => setNotaCreditoPedidoId(it.pedidoHistoriaId)}
                                        aria-label="Nota de Crédito"
                                        className={cn(
                                          TABLE_ROW_ICON_BUTTON_FILLED_BRAND_CLASS,
                                          "disabled:cursor-not-allowed"
                                        )}
                                      >
                                        <Undo2 className={TABLE_ROW_ACTION_ICON_CLASS} aria-hidden />
                                      </Button>
                                    </span>
                                  </TooltipTrigger>
                                  <TooltipContent side="top">
                                    {conSaldo ? "Nota de Crédito" : "Nota de Crédito (sin saldo)"}
                                  </TooltipContent>
                                </Tooltip>
                              </div>
                            </TableCell>
                          </TableRow>
                        );
                      })
                    )}
                  </TableBody>
                </Table>
              </div>
            </div>
          </CardContent>
        </Card>
        {!showingEmpty && totalPaginas > 1 ? (
          <div className={FLEX_SHRINK_0_JUSTIFY_END_PT_2_CLASS}>
            <PaginacionTabla
              basePath={GP_ROUTES.pedidoMercaderia.compras}
              params={{ proveedor: proveedorId, sucursal: sucursalCodigo, q }}
              paginaActual={paginaNum}
              totalPaginas={totalPaginas}
              total={total}
              pageSize={PAGE_SIZE}
            />
          </div>
        ) : null}
        <PedidoHistoriaDetalleModal
          key={editarPedidoId ?? "editar-recepcion"}
          open={editarPedidoId != null}
          onOpenChange={(v) => {
            if (!v) {
              setEditarPedidoId(null);
              router.refresh();
            }
          }}
          pedidoHistoriaId={editarPedidoId}
          correccionAlAbrir
        />
        <PedidoHistoriaDetalleModal
          variante="nota-credito"
          open={notaCreditoPedidoId != null}
          onOpenChange={(v) => {
            if (!v) {
              setNotaCreditoPedidoId(null);
              router.refresh();
            }
          }}
          pedidoHistoriaId={notaCreditoPedidoId}
        />
        <PedidoHistoriaLecturaModal
          variante="compra"
          open={verPedidoId != null}
          onOpenChange={(v) => {
            if (!v) setVerPedidoId(null);
          }}
          pedidoHistoriaId={verPedidoId}
        />
      </div>
    </ClassicFilteredTableLayout>
  );
}
