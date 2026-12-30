"use client";

import { GP_ROUTES } from "@/lib/gestionProductosRoutes";
import { useState } from "react";
import { useRouter } from "next/navigation";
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
import type { PedidoHistoriaResumen } from "@/services/pedidosHistoria.service";
import PedidoHistoriaDetalleModal from "@/components/pedidos/PedidoHistoriaDetalleModal";
import PedidoHistoriaLecturaModal from "@/components/pedidos/PedidoHistoriaLecturaModal";
import PedidoHistoriaBorrarConfirmModal from "@/components/pedidos/PedidoHistoriaBorrarConfirmModal";
import FiltrosHistorialPedidos, {
  type EstadoFiltroPedido,
} from "@/components/pedidos/FiltrosHistorialPedidos";
import { Eye, PackageCheck, Plus, Trash2 } from "lucide-react";
import ToolbarActionButton from "@/components/shared/ToolbarActionButton";
import type { IvaValue } from "@/lib/validations/iva";
import { toast } from "sonner";
import { descargarPdfBase64 } from "@/lib/descargarPdfBase64";
import { descargarPdfPedidoHistoriaAction } from "@/actions/pedidosHistoria";
import { formatDdMmHhMmArgentina, toDate } from "@/lib/fechaArgentina";
type PedidoHistoriaResumenClient = Omit<PedidoHistoriaResumen, "generadoAt" | "registradoAt"> & {
  generadoAt: string;
  registradoAt: string | null;
};

interface Props {
  items: PedidoHistoriaResumenClient[];
  total: number;
  totalPaginas: number;
  paginaNum: number;
  proveedores: Array<{ id: string; nombre: string; prefijo: string; iva: IvaValue }>;
  proveedorId: string;
  sucursalCodigo: string;
  estado: EstadoFiltroPedido;
  q: string;
}

export default function HistorialPedidosPageClient({
  items,
  total,
  totalPaginas,
  paginaNum,
  proveedores,
  proveedorId,
  sucursalCodigo,
  estado,
  q,
}: Props) {
  const router = useRouter();
  const [recepcionOpen, setRecepcionOpen] = useState(false);
  const [recepcionId, setRecepcionId] = useState<string | null>(null);
  const [recepcionDirecta, setRecepcionDirecta] = useState(false);
  const [lecturaOpen, setLecturaOpen] = useState(false);
  const [lecturaId, setLecturaId] = useState<string | null>(null);
  const [borrarOpen, setBorrarOpen] = useState(false);
  const [borrarId, setBorrarId] = useState<string | null>(null);
  const [descargandoPdfId, setDescargandoPdfId] = useState<string | null>(null);

  const showingEmpty = items.length === 0;
  const COL_WIDTHS_PCT = [18, 28, 18, 14, 22] as const;

  const title = "Compras";
  const subtitle = "Recepciones Pendientes";

  function openRecepcion(id: string) {
    setRecepcionDirecta(false);
    setRecepcionId(id);
    setRecepcionOpen(true);
  }

  function openRecepcionDirecta() {
    setRecepcionId(null);
    setRecepcionDirecta(true);
    setRecepcionOpen(true);
  }

  function openLectura(id: string) {
    setLecturaId(id);
    setLecturaOpen(true);
  }

  function openBorrar(id: string) {
    setBorrarId(id);
    setBorrarOpen(true);
  }

  function irARecepcionDesdeLectura() {
    const id = lecturaId;
    if (!id) return;
    setLecturaOpen(false);
    setLecturaId(null);
    setRecepcionDirecta(false);
    setRecepcionId(id);
    setRecepcionOpen(true);
  }

  async function descargarPdfDesdeLectura() {
    if (!lecturaId) return;
    setDescargandoPdfId(lecturaId);
    try {
      const res = await descargarPdfPedidoHistoriaAction({
        pedidoHistoriaId: lecturaId,
      });
      if (!res.ok) {
        toast.error(res.error ?? "Error al generar el PDF.");
        return;
      }
      descargarPdfBase64(
        res.data.pdfBase64,
        res.data.filename
      );
      toast.success("PDF descargado.");
    } finally {
      setDescargandoPdfId(null);
    }
  }

  return (
    <ClassicFilteredTableLayout
      title={title}
      subtitle={subtitle}
      actions={
        <ToolbarActionButton
          type="button"
          icon={<Plus />}
          label="Nueva Recepción"
          onClick={openRecepcionDirecta}
        />
      }
      filters={
        <FiltrosHistorialPedidos
          proveedores={proveedores}
          proveedorId={proveedorId}
          sucursalCodigo={sucursalCodigo}
          estado={estado}
          q={q}
        />
      }>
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
                      <TableHead>ESTADO</TableHead>
                      <TableHead className="tabla-bloque-secundario-head-divider">
                        ACCIONES
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {showingEmpty ? (
                      <EmptyTableRow
                        colSpan={5}
                        message="No se encontraron pedidos."
                      />
                    ) : (
                      items.map((it) => {
                        const fecha = toDate(it.generadoAt);
                        const fechaStr = fecha ? formatDdMmHhMmArgentina(fecha) : "";
                        return (
                          <TableRow key={it.id}>
                            <TableCell className={CELDA_TABULAR_CLASS}>
                              {fechaStr}
                            </TableCell>
                            <TableCell className={CELDA_MIN_W_0_TRUNCATE_CLASS} title={it.proveedorNombre}>
                              {it.proveedorNombre}
                            </TableCell>
                            <TableCell className={CELDA_MIN_W_0_TRUNCATE_CLASS} title={it.sucursalNombre}>
                              {it.sucursalNombre}
                            </TableCell>
                            <TableCell className="celda-datos">
                              {it.estado === "RECEPCIONADO"
                                ? "RECEPCIONADO"
                                : "EMITIDO"}
                            </TableCell>
                            <TableCell className={CELDA_ACCION_DIVIDER_CLASS}>
                              <div className={cn(TABLE_ROW_CELL_ICON_ACTIONS_FLEX_CLASS, "gap-2")}>
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <Button
                                      type="button"
                                      variant="ghost"
                                      size="icon"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        openRecepcion(it.id);
                                      }}
                                      aria-label="Recepción De Mercadería"
                                      className={TABLE_ROW_ICON_BUTTON_FILLED_BRAND_CLASS}
                                    >
                                      <PackageCheck className={TABLE_ROW_ACTION_ICON_CLASS} aria-hidden />
                                    </Button>
                                  </TooltipTrigger>
                                  <TooltipContent side="top">
                                    Recepción De Mercadería
                                  </TooltipContent>
                                </Tooltip>
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <Button
                                      type="button"
                                      variant="ghost"
                                      size="icon"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        openLectura(it.id);
                                      }}
                                      aria-label="Ver Detalles"
                                      className={TABLE_ROW_ICON_BUTTON_FILLED_BRAND_CLASS}
                                    >
                                      <Eye className={TABLE_ROW_ACTION_ICON_CLASS} aria-hidden />
                                    </Button>
                                  </TooltipTrigger>
                                  <TooltipContent side="top">Ver Detalles</TooltipContent>
                                </Tooltip>
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <Button
                                      type="button"
                                      variant="ghost"
                                      size="icon"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        openBorrar(it.id);
                                      }}
                                      aria-label="Borrar Pedido"
                                      className={TABLE_ROW_ICON_BUTTON_FILLED_BRAND_CLASS}
                                    >
                                      <Trash2 className={TABLE_ROW_ACTION_ICON_CLASS} aria-hidden />
                                    </Button>
                                  </TooltipTrigger>
                                  <TooltipContent side="top">Borrar Pedido</TooltipContent>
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
              basePath={GP_ROUTES.pedidoMercaderia.recepcionPedido}
              params={{
                proveedor: proveedorId,
                sucursal: sucursalCodigo,
                estado: estado as string,
                q,
              }}
              paginaActual={paginaNum}
              totalPaginas={totalPaginas}
              total={total}
              pageSize={PAGE_SIZE}
            />
          </div>
        ) : null}
        <PedidoHistoriaDetalleModal
          key={recepcionDirecta ? "nueva-recepcion" : "pedido"}
          open={recepcionOpen}
          onOpenChange={(v) => {
            setRecepcionOpen(v);
            if (!v) {
              setRecepcionId(null);
              setRecepcionDirecta(false);
              router.refresh();
            }
          }}
          pedidoHistoriaId={recepcionDirecta ? null : recepcionId}
          recepcionDirecta={recepcionDirecta}
          proveedoresMercaderia={proveedores}
        />
        <PedidoHistoriaLecturaModal
          open={lecturaOpen}
          onOpenChange={(v) => {
            setLecturaOpen(v);
            if (!v) setLecturaId(null);
          }}
          pedidoHistoriaId={lecturaId}
          onIrARecepcion={irARecepcionDesdeLectura}
          onDescargarPdf={descargarPdfDesdeLectura}
          descargandoPdf={descargandoPdfId !== null && descargandoPdfId === lecturaId}
        />
        <PedidoHistoriaBorrarConfirmModal
          open={borrarOpen}
          onOpenChange={(v) => {
            setBorrarOpen(v);
            if (!v) setBorrarId(null);
          }}
          pedidoHistoriaId={borrarId}
        />
      </div>
    </ClassicFilteredTableLayout>
  );
}
