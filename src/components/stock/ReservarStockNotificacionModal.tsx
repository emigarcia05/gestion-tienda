"use client";

import {
  INPUT_CANTIDAD_BORDE_MARCA_CLASS,
  TD_DATOS_DERECHA_CLASS,
  CELDA_DATOS_MIN_W_0_CLASS,
  BLOCK_TRUNCATE_CLASS,
  INPUT_CANTIDAD_REMITO_CLASS,
  BLOCK_TRUNCATE_TEXT_XS_MUTED_CLASS,
  W_8REM_TEXT_RIGHT_CLASS,
  PT_3_PB_3_CLASS,
} from "@/lib/ui-classes";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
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
  esBorradorCantidadUnDecimal,
  fmtCantidad,
  formatCantidadInputValor,
  parseCantidadUnDecimal,
  redondearCantidadUnDecimal,
} from "@/lib/cantidadUnDecimal";
import {
  marcarNotificacionLeidaApi,
  obtenerReservaStockApi,
  pedirRefrescoNotificaciones,
  reservarStockNotificacionApi,
} from "@/lib/stockTransferenciasClient";
import type { UsuarioSesion } from "@/lib/usuarioSesion";
import type { ReservaStockItem } from "@/services/notificaciones.service";
import { cn } from "@/lib/utils";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  notificacionId: string;
  usuario: UsuarioSesion;
  onReservada: () => void;
};

/**
 * Quien pidió la confirmación elige cuánto reservar de cada ítem del aviso.
 * Las cantidades mayores a 0 se suman a la transferencia desde la sucursal que corroboró.
 */
export default function ReservarStockNotificacionModal({
  open,
  onOpenChange,
  notificacionId,
  usuario,
  onReservada,
}: Props) {
  const [items, setItems] = useState<ReservaStockItem[]>([]);
  const [yaReservada, setYaReservada] = useState(false);
  const [cantidades, setCantidades] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [guardando, setGuardando] = useState(false);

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
      setItems(res.data.items);
      setYaReservada(res.data.yaReservada);
      const iniciales: Record<string, string> = {};
      for (const item of res.data.items) {
        if (item.cantidadConfirmada > 0 && !res.data.yaReservada) {
          iniciales[item.codTienda] = formatCantidadInputValor(item.cantidadConfirmada);
        }
      }
      setCantidades(iniciales);
    })();
    return () => {
      cancelado = true;
    };
  }, [notificacionId, usuario.idPersonal]);

  function ajustar(item: ReservaStockItem, delta: number) {
    const actual = parseCantidadUnDecimal(cantidades[item.codTienda] ?? "", { min: 0 }) ?? 0;
    const next = redondearCantidadUnDecimal(
      Math.min(item.cantidadConfirmada, Math.max(0, actual + delta))
    );
    setCantidades((prev) => ({
      ...prev,
      [item.codTienda]: formatCantidadInputValor(next),
    }));
  }

  const puedeReservar =
    !yaReservada && items.some((item) => item.cantidadConfirmada > 0);
  const ocupado = loading || guardando;

  async function reservar() {
    if (!puedeReservar || guardando) return;
    const lineas: Array<{ codTienda: string; cantidad: number }> = [];
    for (const item of items) {
      if (item.cantidadConfirmada <= 0) continue;
      const texto = cantidades[item.codTienda] ?? "";
      if (texto.trim() === "") continue;
      const n = parseCantidadUnDecimal(texto, { min: 0.1 });
      if (n == null) {
        toast.error(`Cantidad inválida en ${item.descripcion}. Usá un entero o un decimal (0,5).`);
        return;
      }
      if (n > item.cantidadConfirmada) {
        toast.error(
          `La reserva de ${item.descripcion} no puede superar ${fmtCantidad(item.cantidadConfirmada)}.`
        );
        return;
      }
      lineas.push({ codTienda: item.codTienda, cantidad: n });
    }
    if (lineas.length === 0) {
      toast.error("Indicá una cantidad para reservar.");
      return;
    }
    setGuardando(true);
    const res = await reservarStockNotificacionApi(notificacionId, {
      personalId: usuario.idPersonal,
      items: lineas,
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

  function cerrar() {
    if (!loading && !error && !yaReservada && items.length > 0 && !puedeReservar && !guardando) {
      void marcarNotificacionLeidaApi(notificacionId, usuario.idPersonal, { resolver: true }).then(
        (res) => {
          if (res.ok) onReservada();
        }
      );
    }
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={(siguiente) => { if (!siguiente) cerrar(); }}>
      <AppModal
        title="Reservar Stock"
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
              disabled={guardando}
              onClick={cerrar}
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
        <Table variant="compact" scrollX={false}>
          <TableHeader>
            <TableRow>
              <TableHead>DESCRIPCIÓN</TableHead>
              <TableHead className={W_8REM_TEXT_RIGHT_CLASS}>STOCK</TableHead>
              <TableHead className="w-[12rem]">CANT. RESERVAR</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <EmptyTableRow colSpan={3} message="CARGANDO…" />
            ) : error || items.length === 0 ? (
              <EmptyTableRow colSpan={3} message={error ?? "No se encontró el aviso."} />
            ) : (
              items.map((item) => {
                const valor = cantidades[item.codTienda] ?? "";
                const actual = parseCantidadUnDecimal(valor, { min: 0 }) ?? 0;
                const sinStock = item.cantidadConfirmada <= 0;
                return (
                  <TableRow key={item.codTienda}>
                    <TableCell className={CELDA_DATOS_MIN_W_0_CLASS} title={item.descripcion}>
                      <span className={BLOCK_TRUNCATE_CLASS}>{item.descripcion}</span>
                      <span className={BLOCK_TRUNCATE_TEXT_XS_MUTED_CLASS}>
                        {item.codTienda}
                      </span>
                    </TableCell>
                    <TableCell className={TD_DATOS_DERECHA_CLASS}>
                      {fmtCantidad(item.cantidadConfirmada)}
                    </TableCell>
                    <TableCell className="celda-datos">
                      {yaReservada || sinStock ? (
                        yaReservada && !sinStock ? fmtCantidad(item.cantidadConfirmada) : ""
                      ) : (
                        <div className="factura-cant-stepper">
                          <Input
                            type="text"
                            inputMode="decimal"
                            value={valor}
                            onChange={(e) => {
                              const v = e.target.value.trim();
                              if (v !== "" && !esBorradorCantidadUnDecimal(v)) return;
                              setCantidades((prev) => ({ ...prev, [item.codTienda]: v }));
                            }}
                            disabled={guardando}
                            className={cn(
                              INPUT_CANTIDAD_REMITO_CLASS,
                              INPUT_CANTIDAD_BORDE_MARCA_CLASS
                            )}
                            aria-label={`Cantidad a reservar de ${item.descripcion}`}
                          />
                          <BotoneraStepperVertical
                            onAumentar={() => ajustar(item, 1)}
                            onDisminuir={() => ajustar(item, -1)}
                            disabled={guardando}
                            disabledAumentar={actual >= item.cantidadConfirmada}
                            ariaAumentar={`Aumentar cantidad a reservar de ${item.descripcion}`}
                            ariaDisminuir={`Disminuir cantidad a reservar de ${item.descripcion}`}
                          />
                        </div>
                      )}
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
