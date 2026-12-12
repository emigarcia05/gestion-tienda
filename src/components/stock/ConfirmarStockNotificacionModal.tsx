"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog } from "@/components/ui/dialog";
import {
  EmptyTableRow,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import AppModal from "@/components/shared/AppModal";
import { BotoneraStepperVertical } from "@/components/shared/EnteroStepperInput";
import {
  TablaControlItemCelda,
  TablaControlItemHead,
} from "@/components/shared/TablaControlItem";
import {
  esBorradorCantidadUnDecimal,
  fmtCantidad,
  formatCantidadInputValor,
  parseCantidadUnDecimal,
  redondearCantidadUnDecimal,
} from "@/lib/cantidadUnDecimal";
import {
  confirmarStockNotificacionApi,
  obtenerConfirmacionStockApi,
  pedirRefrescoNotificaciones,
} from "@/lib/stockTransferenciasClient";
import {
  TABLE_ROW_ACTION_ICON_CLASS,
  TABLE_ROW_CELL_ICON_ACTIONS_FLEX_CLASS,
  TABLE_ROW_ICON_BUTTON_FILLED_BRAND_CLASS,
} from "@/lib/ui-classes";
import type { UsuarioSesion } from "@/lib/usuarioSesion";
import type { ConfirmacionStockNotificacion } from "@/services/notificaciones.service";
import { cn } from "@/lib/utils";

const inputBorderClassName = "border-[#0072bb] focus-visible:ring-[#0072bb]";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  notificacionId: string;
  usuario: UsuarioSesion;
  onConfirmada: () => void;
};

/**
 * Confirmar el saldo de un ítem pedido por otra sucursal.
 * Misma fila que Recepción de Compra: OK acepta el STOCK, Editar carga otra cantidad
 * y el cesto la deja en 0. Confirmar Stock deja el ledger en esa cantidad.
 */
export default function ConfirmarStockNotificacionModal({
  open,
  onOpenChange,
  notificacionId,
  usuario,
  onConfirmada,
}: Props) {
  const [detalle, setDetalle] = useState<ConfirmacionStockNotificacion | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [cantConfirmada, setCantConfirmada] = useState<number | null>(null);
  const [verificado, setVerificado] = useState(false);
  const [editing, setEditing] = useState(false);
  const [editingValue, setEditingValue] = useState("");
  const editingInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let cancelado = false;
    void (async () => {
      const res = await obtenerConfirmacionStockApi(notificacionId, usuario.idPersonal);
      if (cancelado) return;
      setLoading(false);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setDetalle(res.data);
    })();
    return () => {
      cancelado = true;
    };
  }, [notificacionId, usuario.idPersonal]);

  function handleOpenChange(next: boolean) {
    if (!next && editing) {
      toast.info("Confirmá la cantidad con el ícono de verificación antes de continuar.");
      return;
    }
    onOpenChange(next);
  }

  function aceptarCantidad(cantidad: number) {
    setCantConfirmada(redondearCantidadUnDecimal(cantidad));
    setVerificado(true);
    setEditing(false);
    setEditingValue("");
  }

  function onClickOk() {
    if (!detalle || verificado || guardando) return;
    aceptarCantidad(detalle.stock);
  }

  function onClickCesto() {
    if (!detalle || guardando) return;
    aceptarCantidad(0);
  }

  function onClickEditar() {
    if (!detalle || guardando) return;
    const base = Math.max(0, detalle.stock);
    setVerificado(false);
    setCantConfirmada(null);
    setEditing(true);
    setEditingValue(formatCantidadInputValor(base));
    queueMicrotask(() => editingInputRef.current?.focus());
  }

  function ajustarEditingValue(delta: number) {
    const actual = parseCantidadUnDecimal(editingValue, { min: 0 }) ?? 0;
    const next = redondearCantidadUnDecimal(Math.max(0, actual + delta));
    setEditingValue(formatCantidadInputValor(next));
  }

  function confirmarEdicion() {
    const n = parseCantidadUnDecimal(editingValue, { min: 0 });
    if (n == null) {
      toast.error("Cantidad inválida. Usá un entero o un decimal (0,5).");
      return;
    }
    aceptarCantidad(n);
  }

  async function confirmar() {
    if (!detalle || cantConfirmada == null || !verificado || editing || guardando) return;
    setGuardando(true);
    const res = await confirmarStockNotificacionApi(notificacionId, {
      personalId: usuario.idPersonal,
      cantidad: cantConfirmada,
    });
    setGuardando(false);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    toast.success("Stock confirmado.");
    pedirRefrescoNotificaciones();
    onConfirmada();
    onOpenChange(false);
  }

  const cantVisible =
    verificado && cantConfirmada != null ? fmtCantidad(cantConfirmada) : "";
  const ocupado = loading || guardando;

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <AppModal
        title="Confirmar Stock"
        size="xl"
        className="max-w-[56rem]"
        headerClassName="pt-3 pb-3"
        footerClassName="py-3"
        padding="sm"
        actions={
          <>
            <Button
              type="button"
              variant="outline"
              disabled={editing || guardando}
              onClick={() => handleOpenChange(false)}
            >
              Cerrar
            </Button>
            <Button
              type="button"
              className="disabled:cursor-not-allowed"
              disabled={!verificado || editing || ocupado || !detalle}
              onClick={() => void confirmar()}
            >
              Confirmar Stock
            </Button>
          </>
        }
      >
        <Table variant="compact" className="tabla-recepcion-pedido" scrollX={false}>
          <TableHeader inert={editing ? true : undefined}>
            <TableRow>
              <TablaControlItemHead />
              <TableHead className="w-[48%]">DESCRIPCIÓN</TableHead>
              <TableHead className="w-[12%]">STOCK</TableHead>
              <TableHead className="w-[20%]">CANT.</TableHead>
              <TableHead className="w-[15%] tabla-bloque-secundario-head-divider">
                ACCIONES
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <EmptyTableRow colSpan={5} message="CARGANDO…" />
            ) : error || !detalle ? (
              <EmptyTableRow colSpan={5} message={error ?? "No se encontró el ítem."} />
            ) : (
              <TableRow
                className={cn(
                  "transition-colors duration-100",
                  verificado ? "recepcion-fila-verificada" : "recepcion-fila-activa"
                )}
              >
                <TablaControlItemCelda
                  verificado={verificado}
                  placeholderTitle="Verificá con OK, Editar o Cesto en la columna ACCIONES."
                />
                <TableCell
                  className={cn(
                    "celda-datos min-w-0 truncate",
                    verificado && "font-medium text-foreground"
                  )}
                  title={`${detalle.codTienda} — ${detalle.descripcion}`}
                >
                  {detalle.descripcion}
                </TableCell>
                <TableCell
                  className={cn(
                    "celda-datos tabular-nums",
                    verificado && "text-foreground"
                  )}
                >
                  {fmtCantidad(detalle.stock)}
                </TableCell>
                <TableCell
                  className={cn(
                    "celda-datos tabular-nums",
                    verificado && !editing && "text-foreground"
                  )}
                >
                  {editing ? (
                    <div className="factura-cant-stepper">
                      <Input
                        ref={editingInputRef}
                        type="text"
                        inputMode="decimal"
                        value={editingValue}
                        onChange={(e) => {
                          const v = e.target.value.trim();
                          if (v !== "" && !esBorradorCantidadUnDecimal(v)) return;
                          setEditingValue(v);
                        }}
                        onBlur={() => {
                          toast.info("Confirmá la cantidad con el ícono de verificación.");
                          queueMicrotask(() => editingInputRef.current?.focus());
                        }}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            confirmarEdicion();
                          }
                        }}
                        disabled={guardando}
                        className={cn(
                          "h-[1.75rem] w-[2.75rem] max-w-[2.75rem] shrink-0 px-0.5 text-center tabular-nums",
                          inputBorderClassName
                        )}
                        aria-label={`Cantidad de ${detalle.descripcion}`}
                      />
                      <BotoneraStepperVertical
                        onAumentar={() => ajustarEditingValue(1)}
                        onDisminuir={() => ajustarEditingValue(-1)}
                        disabled={guardando}
                        ariaAumentar="Aumentar cantidad"
                        ariaDisminuir="Disminuir cantidad"
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={confirmarEdicion}
                        disabled={guardando}
                        className={TABLE_ROW_ICON_BUTTON_FILLED_BRAND_CLASS}
                        aria-label="Confirmar Edición"
                        title="Confirmar Edición"
                      >
                        <Check className={TABLE_ROW_ACTION_ICON_CLASS} aria-hidden />
                      </Button>
                    </div>
                  ) : (
                    cantVisible
                  )}
                </TableCell>
                <TableCell
                  className="celda-datos tabla-bloque-secundario-cell-divider"
                  inert={editing ? true : undefined}
                >
                  <div className={TABLE_ROW_CELL_ICON_ACTIONS_FLEX_CLASS}>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={onClickOk}
                      disabled={ocupado || verificado}
                      className={TABLE_ROW_ICON_BUTTON_FILLED_BRAND_CLASS}
                      aria-label="OK"
                      title="OK"
                    >
                      <Check className={TABLE_ROW_ACTION_ICON_CLASS} aria-hidden />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={onClickEditar}
                      disabled={ocupado}
                      className={TABLE_ROW_ICON_BUTTON_FILLED_BRAND_CLASS}
                      aria-label="Editar"
                      title="Editar"
                    >
                      <Pencil className={TABLE_ROW_ACTION_ICON_CLASS} aria-hidden />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={onClickCesto}
                      disabled={ocupado}
                      className={TABLE_ROW_ICON_BUTTON_FILLED_BRAND_CLASS}
                      aria-label="Cesto De Basura"
                      title="Cesto De Basura"
                    >
                      <Trash2 className={TABLE_ROW_ACTION_ICON_CLASS} aria-hidden />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </AppModal>
    </Dialog>
  );
}
