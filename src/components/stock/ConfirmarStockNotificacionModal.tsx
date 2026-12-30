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
  INPUT_CANTIDAD_BORDE_MARCA_CLASS,
  TABLE_ROW_ACTION_ICON_CLASS,
  TABLE_ROW_CELL_ICON_ACTIONS_FLEX_CLASS,
  TABLE_ROW_ICON_BUTTON_FILLED_BRAND_CLASS,
  CELDA_TABULAR_CLASS,
  FONT_MEDIUM_FOREGROUND_CLASS,
  INPUT_CANTIDAD_REMITO_CLASS,
  TRANSITION_COLORS_DURATION_100_CLASS,
  CELDA_MIN_W_0_TRUNCATE_CLASS,
  CELDA_BLOQUE_SECUNDARIO_DIVIDER_CLASS,
  PT_3_PB_3_CLASS,
  W_15_TABLA_BLOQUE_HEAD_DIVIDER_CLASS,
} from "@/lib/ui-classes";
import type { UsuarioSesion } from "@/lib/usuarioSesion";
import { cn } from "@/lib/utils";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  notificacionId: string;
  usuario: UsuarioSesion;
  onConfirmada: () => void;
};

type FilaConfirmacion = {
  codTienda: string;
  descripcion: string;
  stock: number;
  cantConfirmada: number | null;
  verificado: boolean;
};

/**
 * Confirmar el saldo de los ítems de un pedido (uno o varios, la misma notificación).
 * Cada fila: OK acepta el STOCK, Editar carga otra cantidad y el cesto la deja en 0.
 * Confirmar Stock deja el ledger de todas las filas en esas cantidades.
 */
export default function ConfirmarStockNotificacionModal({
  open,
  onOpenChange,
  notificacionId,
  usuario,
  onConfirmada,
}: Props) {
  const [filas, setFilas] = useState<FilaConfirmacion[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [editandoCod, setEditandoCod] = useState<string | null>(null);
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
      setFilas(
        res.data.items.map((item) => ({
          codTienda: item.codTienda,
          descripcion: item.descripcion,
          stock: item.stock,
          cantConfirmada: null,
          verificado: false,
        }))
      );
    })();
    return () => {
      cancelado = true;
    };
  }, [notificacionId, usuario.idPersonal]);

  function handleOpenChange(next: boolean) {
    if (!next && editandoCod) {
      toast.info("Confirmá la cantidad con el ícono de verificación antes de continuar.");
      return;
    }
    onOpenChange(next);
  }

  function aceptarCantidad(codTienda: string, cantidad: number) {
    setFilas((prev) =>
      prev.map((fila) =>
        fila.codTienda === codTienda
          ? {
              ...fila,
              cantConfirmada: redondearCantidadUnDecimal(cantidad),
              verificado: true,
            }
          : fila
      )
    );
    setEditandoCod(null);
    setEditingValue("");
  }

  function onClickOk(fila: FilaConfirmacion) {
    if (fila.verificado || guardando || editandoCod) return;
    aceptarCantidad(fila.codTienda, fila.stock);
  }

  function onClickCesto(fila: FilaConfirmacion) {
    if (guardando || editandoCod) return;
    aceptarCantidad(fila.codTienda, 0);
  }

  function onClickEditar(fila: FilaConfirmacion) {
    if (guardando || editandoCod) return;
    const base = Math.max(0, fila.stock);
    setFilas((prev) =>
      prev.map((row) =>
        row.codTienda === fila.codTienda
          ? { ...row, verificado: false, cantConfirmada: null }
          : row
      )
    );
    setEditandoCod(fila.codTienda);
    setEditingValue(formatCantidadInputValor(base));
    queueMicrotask(() => editingInputRef.current?.focus());
  }

  function ajustarEditingValue(delta: number) {
    const actual = parseCantidadUnDecimal(editingValue, { min: 0 }) ?? 0;
    const next = redondearCantidadUnDecimal(Math.max(0, actual + delta));
    setEditingValue(formatCantidadInputValor(next));
  }

  function confirmarEdicion() {
    if (!editandoCod) return;
    const n = parseCantidadUnDecimal(editingValue, { min: 0 });
    if (n == null) {
      toast.error("Cantidad inválida. Usá un entero o un decimal (0,5).");
      return;
    }
    aceptarCantidad(editandoCod, n);
  }

  const todasVerificadas = filas.length > 0 && filas.every((fila) => fila.verificado);

  async function confirmar() {
    if (!todasVerificadas || editandoCod || guardando) return;
    const items = filas.flatMap((fila) =>
      fila.cantConfirmada == null
        ? []
        : [{ codTienda: fila.codTienda, cantidad: fila.cantConfirmada }]
    );
    if (items.length !== filas.length) return;
    setGuardando(true);
    const res = await confirmarStockNotificacionApi(notificacionId, {
      personalId: usuario.idPersonal,
      items,
    });
    setGuardando(false);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    toast.success(filas.length > 1 ? "Stock confirmado de los ítems." : "Stock confirmado.");
    pedirRefrescoNotificaciones();
    onConfirmada();
    onOpenChange(false);
  }

  const ocupado = loading || guardando;
  const editando = editandoCod != null;

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <AppModal
        title="Confirmar Stock"
        size="xl"
        className="max-w-[56rem]"
        headerClassName={PT_3_PB_3_CLASS}
        footerClassName="py-3"
        padding="sm"
        actions={
          <>
            <Button
              type="button"
              variant="outline"
              disabled={editando || guardando}
              onClick={() => handleOpenChange(false)}
            >
              Cerrar
            </Button>
            <Button
              type="button"
              className="disabled:cursor-not-allowed"
              disabled={!todasVerificadas || editando || ocupado}
              onClick={() => void confirmar()}
            >
              Confirmar Stock
            </Button>
          </>
        }
      >
        <Table variant="compact" className="tabla-recepcion-pedido" scrollX={false}>
          <TableHeader inert={editando ? true : undefined}>
            <TableRow>
              <TablaControlItemHead />
              <TableHead className="w-[48%]">DESCRIPCIÓN</TableHead>
              <TableHead className="w-[12%]">STOCK</TableHead>
              <TableHead className="w-[20%]">CANT.</TableHead>
              <TableHead className={W_15_TABLA_BLOQUE_HEAD_DIVIDER_CLASS}>
                ACCIONES
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <EmptyTableRow colSpan={5} message="CARGANDO…" />
            ) : error || filas.length === 0 ? (
              <EmptyTableRow colSpan={5} message={error ?? "No se encontró el ítem."} />
            ) : (
              filas.map((fila) => {
                const estaEditando = editandoCod === fila.codTienda;
                const cantVisible =
                  fila.verificado && fila.cantConfirmada != null
                    ? fmtCantidad(fila.cantConfirmada)
                    : "";
                return (
                  <TableRow
                    key={fila.codTienda}
                    className={cn(
                      TRANSITION_COLORS_DURATION_100_CLASS,
                      fila.verificado ? "recepcion-fila-verificada" : "recepcion-fila-activa"
                    )}
                  >
                    <TablaControlItemCelda
                      verificado={fila.verificado}
                      placeholderTitle="Verificá con OK, Editar o Cesto en la columna ACCIONES."
                    />
                    <TableCell
                      className={cn(
                        CELDA_MIN_W_0_TRUNCATE_CLASS,
                        fila.verificado && FONT_MEDIUM_FOREGROUND_CLASS
                      )}
                      title={`${fila.codTienda} — ${fila.descripcion}`}
                    >
                      {fila.descripcion}
                    </TableCell>
                    <TableCell
                      className={cn(
                        CELDA_TABULAR_CLASS,
                        fila.verificado && "text-foreground"
                      )}
                    >
                      {fmtCantidad(fila.stock)}
                    </TableCell>
                    <TableCell
                      className={cn(
                        CELDA_TABULAR_CLASS,
                        fila.verificado && !estaEditando && "text-foreground"
                      )}
                    >
                      {estaEditando ? (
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
                              INPUT_CANTIDAD_REMITO_CLASS,
                              INPUT_CANTIDAD_BORDE_MARCA_CLASS
                            )}
                            aria-label={`Cantidad de ${fila.descripcion}`}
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
                      className={CELDA_BLOQUE_SECUNDARIO_DIVIDER_CLASS}
                      inert={editando ? true : undefined}
                    >
                      <div className={TABLE_ROW_CELL_ICON_ACTIONS_FLEX_CLASS}>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => onClickOk(fila)}
                          disabled={ocupado || fila.verificado || editando}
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
                          onClick={() => onClickEditar(fila)}
                          disabled={ocupado || editando}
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
                          onClick={() => onClickCesto(fila)}
                          disabled={ocupado || editando}
                          className={TABLE_ROW_ICON_BUTTON_FILLED_BRAND_CLASS}
                          aria-label="Cesto De Basura"
                          title="Cesto De Basura"
                        >
                          <Trash2 className={TABLE_ROW_ACTION_ICON_CLASS} aria-hidden />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </AppModal>
    </Dialog>
  );
}
