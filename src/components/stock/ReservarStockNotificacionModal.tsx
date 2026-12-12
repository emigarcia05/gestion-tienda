"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import AppModal from "@/components/shared/AppModal";
import { BotoneraStepperVertical } from "@/components/shared/EnteroStepperInput";
import { Input } from "@/components/ui/input";
import {
  esBorradorCantidadUnDecimal,
  fmtCantidad,
  formatCantidadInputValor,
  parseCantidadUnDecimal,
  redondearCantidadUnDecimal,
} from "@/lib/cantidadUnDecimal";
import {
  obtenerReservaStockApi,
  pedirRefrescoNotificaciones,
  reservarStockNotificacionApi,
} from "@/lib/stockTransferenciasClient";
import type { UsuarioSesion } from "@/lib/usuarioSesion";
import type { ReservaStockNotificacion } from "@/services/notificaciones.service";
import { cn } from "@/lib/utils";

const inputBorderClassName = "border-[#0072bb] focus-visible:ring-[#0072bb]";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  notificacionId: string;
  usuario: UsuarioSesion;
  onReservada: () => void;
};

/**
 * Quien pidió la confirmación elige cuánto reservar.
 * Esa cantidad se suma a la transferencia desde la sucursal que corroboró el stock.
 */
export default function ReservarStockNotificacionModal({
  open,
  onOpenChange,
  notificacionId,
  usuario,
  onReservada,
}: Props) {
  const [detalle, setDetalle] = useState<ReservaStockNotificacion | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [cantidad, setCantidad] = useState("");

  useEffect(() => {
    let cancelado = false;
    void (async () => {
      const res = await obtenerReservaStockApi(notificacionId, usuario.idPersonal);
      if (cancelado) return;
      setLoading(false);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setDetalle(res.data);
      if (res.data.cantidadConfirmada > 0 && !res.data.yaReservada) {
        setCantidad(formatCantidadInputValor(res.data.cantidadConfirmada));
      }
    })();
    return () => {
      cancelado = true;
    };
  }, [notificacionId, usuario.idPersonal]);

  function ajustar(delta: number) {
    if (!detalle) return;
    const actual = parseCantidadUnDecimal(cantidad, { min: 0 }) ?? 0;
    const next = redondearCantidadUnDecimal(
      Math.min(detalle.cantidadConfirmada, Math.max(0, actual + delta))
    );
    setCantidad(formatCantidadInputValor(next));
  }

  async function reservar() {
    if (!detalle || guardando || detalle.yaReservada) return;
    const n = parseCantidadUnDecimal(cantidad, { min: 0.1 });
    if (n == null) {
      toast.error("Cantidad inválida. Usá un entero o un decimal (0,5).");
      return;
    }
    if (n > detalle.cantidadConfirmada) {
      toast.error(`La reserva no puede superar ${fmtCantidad(detalle.cantidadConfirmada)}.`);
      return;
    }
    setGuardando(true);
    const res = await reservarStockNotificacionApi(notificacionId, {
      personalId: usuario.idPersonal,
      cantidad: n,
    });
    setGuardando(false);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    toast.success(
      res.data.actualizada
        ? `Se sumó a la transferencia pendiente N° ${res.data.numero}.`
        : `Se reservó en la transferencia N° ${res.data.numero}. Queda pendiente hasta que ${res.data.confirmaNombre} la acepte.`
    );
    pedirRefrescoNotificaciones();
    onReservada();
    onOpenChange(false);
  }

  const puedeReservar =
    detalle != null && detalle.cantidadConfirmada > 0 && !detalle.yaReservada;
  const ocupado = loading || guardando;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <AppModal
        title="Reservar Stock"
        size="lg"
        headerClassName="pt-3 pb-3"
        footerClassName="py-3"
        padding="sm"
        actions={
          <>
            <Button
              type="button"
              variant="outline"
              disabled={guardando}
              onClick={() => onOpenChange(false)}
            >
              Cerrar
            </Button>
            {puedeReservar ? (
              <Button
                type="button"
                className="disabled:cursor-not-allowed"
                disabled={ocupado}
                onClick={() => void reservar()}
              >
                Reservar Stock
              </Button>
            ) : null}
          </>
        }
      >
        {loading ? (
          <p className="text-center text-sm text-muted-foreground">CARGANDO…</p>
        ) : error || !detalle ? (
          <p className="text-center text-sm text-muted-foreground">
            {error ?? "No se encontró el aviso."}
          </p>
        ) : (
          <div className="flex flex-col gap-4">
            <p className="text-center text-sm font-medium text-foreground">
              {detalle.descripcion}
              <span className="mt-1 block text-xs font-normal text-muted-foreground">
                {detalle.codTienda} · {detalle.sucursalStockNombre}
              </span>
            </p>
            <p className="text-center text-sm tabular-nums text-foreground">
              Stock confirmado: {fmtCantidad(detalle.cantidadConfirmada)}
            </p>
            {detalle.yaReservada ? (
              <p className="text-center text-sm text-muted-foreground">
                Este stock ya se reservó en una transferencia.
              </p>
            ) : detalle.cantidadConfirmada <= 0 ? (
              <p className="text-center text-sm text-muted-foreground">
                No hay stock para reservar.
              </p>
            ) : (
              <div className="flex items-center justify-center gap-2">
                <span className="text-xs font-semibold uppercase text-muted-foreground">
                  A reservar
                </span>
                <div className="flex items-center gap-1">
                  <Input
                    type="text"
                    inputMode="decimal"
                    value={cantidad}
                    onChange={(e) => {
                      const v = e.target.value.trim();
                      if (v !== "" && !esBorradorCantidadUnDecimal(v)) return;
                      setCantidad(v);
                    }}
                    disabled={guardando}
                    className={cn(
                      "h-[1.75rem] w-[2.75rem] max-w-[2.75rem] shrink-0 px-0.5 text-center tabular-nums",
                      inputBorderClassName
                    )}
                    aria-label="Cantidad a reservar"
                  />
                  <BotoneraStepperVertical
                    onAumentar={() => ajustar(1)}
                    onDisminuir={() => ajustar(-1)}
                    disabled={guardando}
                    disabledAumentar={
                      (parseCantidadUnDecimal(cantidad, { min: 0 }) ?? 0) >=
                      detalle.cantidadConfirmada
                    }
                    ariaAumentar="Aumentar cantidad a reservar"
                    ariaDisminuir="Disminuir cantidad a reservar"
                  />
                </div>
              </div>
            )}
          </div>
        )}
      </AppModal>
    </Dialog>
  );
}
