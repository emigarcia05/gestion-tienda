"use client";

import { useState } from "react";
import { ClipboardCheck } from "lucide-react";
import { toast } from "sonner";
import { pedirConfirmacionStockSucursalAction } from "@/actions/factura";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  EmptyTableRow,
} from "@/components/ui/table";
import AppModal from "@/components/shared/AppModal";
import ModalMicroLabel from "@/components/shared/ModalMicroLabel";
import { fmtCantidad } from "@/lib/format";
import { evaluarCoberturaStock } from "@/lib/facturaStockCobertura";
import { leerUsuarioSesion } from "@/lib/usuarioSesion";
import {
  MODAL_SECCION_TITULO_CLASS,
  TABLE_ROW_ACTION_ICON_CLASS,
  TABLE_ROW_ICON_BUTTON_FILLED_BRAND_CLASS,
  TD_DATOS_DERECHA_CLASS,
  CELDA_CENTRO_CLASS,
  CELDA_TEXT_LEFT_CLASS,
  FACTURA_COBRO_TABLA_SCROLL_CLASS,
  FLEX_COL_GAP_1_CLASS,
  FLEX_COL_GAP_4_CLASS,
  FONT_SEMIBOLD_UPPER_CLASS,
  MODAL_SECCION_FORM_GAP_2_CLASS,
  TABLE_W_FULL_FIXED_CLASS,
  TEXT_SM_FONT_SEMIBOLD_UPPER_FOREGROUND_CLASS,
  TEXT_SM_FONT_SEMIBOLD_UPPER_LEADING_SNUG_FOREGROUND_CLASS,
  TEXT_SM_FOREGROUND_CLASS,
  W_12_TEXT_CENTER_CLASS,
  W_8REM_TEXT_RIGHT_CLASS,
} from "@/lib/ui-classes";
import { cn } from "@/lib/utils";
import type { ProductoFacturaBusquedaItem } from "@/services/facturaProductos.service";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  producto: ProductoFacturaBusquedaItem | null;
  /** Sucursal de la sesión. Su fila se destaca del resto. */
  sucursalCodigo: string | null;
  /**
   * Cantidad de la línea del remito. Si viene, el modal muestra SOLICITADO
   * y, si la sucursal activa no alcanza, MOVIMIENTOS.
   */
  cantidadSolicitada?: number | null;
}

function mismoCodigo(a: string, b: string): boolean {
  return a.trim().toLowerCase() === b.trim().toLowerCase();
}

/**
 * Detalle de stock por sucursal (ícono Store del typeahead y del remito).
 * Tres secciones: SOLICITADO, STOCK y MOVIMIENTOS (solo si la sucursal activa no cubre).
 */
export default function FacturaProductoStockModal({
  open,
  onOpenChange,
  producto,
  sucursalCodigo,
  cantidadSolicitada = null,
}: Props) {
  const [pidiendoCodigo, setPidiendoCodigo] = useState<string | null>(null);
  const nombreItem = producto?.descripcion?.trim() ?? "";
  const filas = producto?.stockPorSucursal ?? [];
  const cobertura =
    cantidadSolicitada == null
      ? null
      : evaluarCoberturaStock({
          cantidad: cantidadSolicitada,
          sucursalCodigo,
          stockPorSucursal: filas,
        });
  const activa =
    sucursalCodigo != null
      ? (filas.find((f) => mismoCodigo(f.codigo, sucursalCodigo)) ?? null)
      : null;
  const otras = filas.filter((f) => activa == null || !mismoCodigo(f.codigo, activa.codigo));
  const mostrarMovimientos = cobertura != null && cobertura.estado !== "sucursal_activa";
  const unidadesTrasladar = cobertura
    ? cobertura.aportes.reduce((acc, a) => acc + a.aTraer, 0)
    : 0;

  async function pedirConfirmacion(codigo: string, nombre: string) {
    const codTienda = producto?.codTienda?.trim() ?? "";
    if (!codTienda) return;
    const usuario = leerUsuarioSesion();
    if (!usuario) {
      toast.error("Elegí un usuario en el menú de sesión.");
      return;
    }
    setPidiendoCodigo(codigo);
    const res = await pedirConfirmacionStockSucursalAction({
      codTienda,
      sucursalCodigo: codigo,
      personalId: usuario.idPersonal,
    });
    setPidiendoCodigo(null);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    toast.success(
      res.data.agrupada
        ? `Se sumó al pedido de stock de ${nombre}.`
        : `Se pidió confirmar el stock en ${nombre}.`
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <AppModal
        size="md"
        padding="sm"
        title="STOCK POR SUCURSALES"
        actions={
          <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
            Cerrar
          </Button>
        }
      >
        <div className={FLEX_COL_GAP_4_CLASS}>
          <section className={MODAL_SECCION_FORM_GAP_2_CLASS}>
            <h3 className={MODAL_SECCION_TITULO_CLASS}>SOLICITADO</h3>
            <div className="flex flex-col items-center gap-0.5 text-center">
              <p className={TEXT_SM_FONT_SEMIBOLD_UPPER_LEADING_SNUG_FOREGROUND_CLASS}>
                {nombreItem}
              </p>
              {cobertura ? (
                <>
                  <ModalMicroLabel align="center">CANT. SOLICITADA</ModalMicroLabel>
                  <p className="text-sm font-bold tabular-nums text-foreground">
                    {fmtCantidad(cobertura.cantidad)}
                  </p>
                </>
              ) : null}
            </div>
          </section>

          <section className={MODAL_SECCION_FORM_GAP_2_CLASS}>
            <h3 className={MODAL_SECCION_TITULO_CLASS}>STOCK</h3>
            {activa ? (
              <div
                className={cn(
                  "flex min-h-10 items-center justify-between gap-3 rounded-md border border-primary bg-primary/10 px-3"
                )}
              >
                <span className="min-w-0 truncate text-sm font-semibold uppercase text-foreground">
                  {activa.nombre.toLocaleUpperCase("es")}
                </span>
                <span className="shrink-0 text-sm font-bold tabular-nums text-foreground">
                  {fmtCantidad(activa.stock)}
                </span>
              </div>
            ) : null}
            <div className={FACTURA_COBRO_TABLA_SCROLL_CLASS}>
              <Table className={TABLE_W_FULL_FIXED_CLASS}>
                <TableHeader>
                  <TableRow>
                    <TableHead>SUCURSAL</TableHead>
                    <TableHead className={W_8REM_TEXT_RIGHT_CLASS}>STOCK</TableHead>
                    <TableHead className={W_12_TEXT_CENTER_CLASS}>
                      <span className="sr-only">Confirmar stock</span>
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {otras.length === 0 ? (
                    <EmptyTableRow
                      colSpan={3}
                      message={
                        activa ? "Sin otras sucursales." : "Sin sucursales con depósito."
                      }
                    />
                  ) : (
                    otras.map((f) => (
                      <TableRow key={f.codigo}>
                        <TableCell className={CELDA_TEXT_LEFT_CLASS}>
                          {f.nombre.toLocaleUpperCase("es")}
                        </TableCell>
                        <TableCell className={TD_DATOS_DERECHA_CLASS}>
                          {fmtCantidad(f.stock)}
                        </TableCell>
                        <TableCell className={CELDA_CENTRO_CLASS}>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className={TABLE_ROW_ICON_BUTTON_FILLED_BRAND_CLASS}
                            aria-label={`Confirmar stock en ${f.nombre}`}
                            title="Confirmar stock"
                            disabled={pidiendoCodigo === f.codigo}
                            onClick={() => void pedirConfirmacion(f.codigo, f.nombre)}
                          >
                            <ClipboardCheck
                              className={TABLE_ROW_ACTION_ICON_CLASS}
                              aria-hidden
                            />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </section>

          {mostrarMovimientos && cobertura ? (
            <section className={MODAL_SECCION_FORM_GAP_2_CLASS}>
              <h3 className={MODAL_SECCION_TITULO_CLASS}>MOVIMIENTOS</h3>
              <p className={TEXT_SM_FOREGROUND_CLASS}>
                <span className={FONT_SEMIBOLD_UPPER_CLASS}>Unidades a comprar: </span>
                <span className="font-bold tabular-nums">{fmtCantidad(cobertura.faltanteTotal)}</span>
              </p>
              <p className={TEXT_SM_FOREGROUND_CLASS}>
                <span className={FONT_SEMIBOLD_UPPER_CLASS}>Unidades a trasladar: </span>
                <span className="font-bold tabular-nums">{fmtCantidad(unidadesTrasladar)}</span>
              </p>
              {cobertura.aportes.length > 0 ? (
                <div className={FLEX_COL_GAP_1_CLASS}>
                  <p className={TEXT_SM_FONT_SEMIBOLD_UPPER_FOREGROUND_CLASS}>Traslados</p>
                  {cobertura.aportes.map((a) => (
                    <div
                      key={a.codigo}
                      className="flex items-center justify-between gap-3 text-sm text-foreground"
                    >
                      <span className="min-w-0 truncate uppercase">{a.nombre}</span>
                      <span className="shrink-0 font-bold tabular-nums">{fmtCantidad(a.aTraer)}</span>
                    </div>
                  ))}
                </div>
              ) : null}
            </section>
          ) : null}
        </div>
      </AppModal>
    </Dialog>
  );
}
