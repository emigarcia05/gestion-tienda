"use client";

import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import AppModal from "@/components/shared/AppModal";
import PaginacionClient from "@/components/shared/PaginacionClient";
import FiltrosTransfDepositos, {
  type FiltroTransferenciaTransf,
  type FiltrosTransfDepositosCambio,
} from "@/components/stock/FiltrosTransfDepositos";
import TablaTransfDepositos, {
  type TablaTransfDepositosHandle,
} from "@/components/stock/TablaTransfDepositos";
import {
  actualizarTransferenciaApi,
  crearTransferenciaApi,
  listarCatalogoTransfDepositosApi,
  pedirRefrescoNotificaciones,
} from "@/lib/stockTransferenciasClient";
import { parTransfIncluyeSucursalUsuario } from "@/lib/transfDepositosControl";
import type { BorradorTransfDepositos } from "@/lib/transfDepositosControl";
import {
  TRANSF_DEPOSITOS_DATA_VACIO,
  type SucursalTransf,
  type TransfDepositosData,
} from "@/lib/transfDepositosTypes";
import { leerUsuarioSesion } from "@/lib/usuarioSesion";

import {
  CONTENEDOR_TABLA_NO_SCROLL_X_MIN_H_0_FLEX_1_CLASS,
  FLEX_MIN_H_0_FLEX_1_COL_GAP_2_CLASS,
  PT_3_PB_3_CLASS,
} from "@/lib/ui-classes";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  modo: "crear" | "editar";
  transferenciaId?: string;
  origenInicial?: SucursalTransf | null;
  destinoInicial?: SucursalTransf | null;
  cantidadesIniciales?: BorradorTransfDepositos;
  onGuardada?: () => void;
}

/**
 * Catálogo + cantidades de Trans. Depósitos. Crear o editar una versión abierta.
 */
export default function CrearTransferenciaModal({
  open,
  onOpenChange,
  modo,
  transferenciaId,
  origenInicial = null,
  destinoInicial = null,
  cantidadesIniciales,
  onGuardada,
}: Props) {
  const tablaRef = useRef<TablaTransfDepositosHandle>(null);
  const [origen, setOrigen] = useState<SucursalTransf | null>(origenInicial);
  const [destino, setDestino] = useState<SucursalTransf | null>(destinoInicial);
  const [q, setQ] = useState("");
  const [marca, setMarca] = useState("");
  const [rubro, setRubro] = useState("");
  const [transferencia, setTransferencia] =
    useState<FiltroTransferenciaTransf>("");
  const [pagina, setPagina] = useState(1);
  const [data, setData] = useState<TransfDepositosData>(TRANSF_DEPOSITOS_DATA_VACIO);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    if (!open) return;
    queueMicrotask(() => {
      const usuario = leerUsuarioSesion();
      if (modo === "editar") {
        setOrigen(origenInicial);
        setDestino(destinoInicial);
      } else {
        setOrigen(origenInicial ?? usuario?.sucursalPorDefecto ?? null);
        setDestino(destinoInicial);
      }
      setQ("");
      setMarca("");
      setRubro("");
      setTransferencia("");
      setPagina(1);
      setData(TRANSF_DEPOSITOS_DATA_VACIO);
    });
  }, [open, modo, origenInicial, destinoInicial]);

  useEffect(() => {
    if (!open || !origen) {
      return;
    }
    let cancelado = false;
    void (async () => {
      const res = await listarCatalogoTransfDepositosApi({
        origen,
        destino,
        q,
        marca,
        rubro,
        pagina,
      });
      if (cancelado) return;
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      setData(res.data);
    })();
    return () => {
      cancelado = true;
    };
  }, [open, origen, destino, q, marca, rubro, pagina]);

  const onCambiarFiltros = useCallback((next: FiltrosTransfDepositosCambio) => {
    setOrigen(next.origen);
    setDestino(next.destino);
    setQ(next.q);
    setMarca(next.marca);
    setRubro(next.rubro);
    setTransferencia(next.transferencia);
    setPagina(1);
  }, []);
  const soloConTransferencia = transferencia === "si";

  function guardar() {
    const usuario = leerUsuarioSesion();
    if (!usuario) {
      toast.error("Elegí un usuario.");
      return;
    }
    if (!origen) {
      toast.error("Elegí sucursal origen.");
      return;
    }
    if (!destino) {
      toast.error("Elegí origen y destino distintos.");
      return;
    }
    if (
      !parTransfIncluyeSucursalUsuario(
        origen,
        destino,
        usuario.sucursalPorDefecto
      )
    ) {
      toast.error("Origen o destino debe ser tu sucursal.");
      return;
    }
    const items = tablaRef.current?.getItemsConCantidad() ?? [];
    if (items.length === 0) {
      toast.error("Cargá al menos una cantidad.");
      return;
    }
    const payload = {
      origenCodigo: origen,
      destinoCodigo: destino,
      personalId: usuario.idPersonal,
      items: items.map((item) => ({
        codItem: item.codTienda,
        cantidad: item.cantidad,
      })),
    };
    startTransition(async () => {
      if (modo === "editar" && transferenciaId) {
        const res = await actualizarTransferenciaApi(transferenciaId, payload);
        if (!res.ok) {
          toast.error(res.error);
          return;
        }
        pedirRefrescoNotificaciones();
        onGuardada?.();
        onOpenChange(false);
        toast.success(`Transferencia N° ${res.data.numero} actualizada.`);
        return;
      }

      const res = await crearTransferenciaApi(payload);
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      tablaRef.current?.clearCantidades();
      pedirRefrescoNotificaciones();
      onGuardada?.();
      onOpenChange(false);
      toast.success(
        res.data.actualizada
          ? `Se sumó a la transferencia pendiente N° ${res.data.numero}.`
          : `Transferencia N° ${res.data.numero} enviada.`,
        { description: `Queda pendiente hasta que ${res.data.confirmaNombre} la acepte.` }
      );
    });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <AppModal
        title={modo === "editar" ? "EDITAR TRANSFERENCIA" : "CREAR TRANSFERENCIA"}
        scrollBody={false}
        size="xl"
        className="max-w-[min(96rem,calc(100%-2rem))] h-[95vh] max-h-[95vh]"
        bodyShellClassName="p-0"
        padding="sm"
        headerClassName={PT_3_PB_3_CLASS}
        footerClassName="py-3"
        bodyClassName="flex min-h-0 flex-1 flex-col overflow-hidden py-2.5"
        actions={
          <>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isPending}
            >
              Cerrar
            </Button>
            <Button type="button" onClick={guardar} disabled={isPending}>
              {modo === "editar" ? "Guardar Cambios" : "Crear Transferencia"}
            </Button>
          </>
        }
      >
        <div className={FLEX_MIN_H_0_FLEX_1_COL_GAP_2_CLASS}>
          <FiltrosTransfDepositos
            data={data}
            origenActual={origen}
            destinoActual={destino}
            qActual={q}
            marcaActual={marca}
            rubroActual={rubro}
            transferenciaActual={transferencia}
            onCambiar={onCambiarFiltros}
            parFijo={modo === "editar"}
          />
          <div className={CONTENEDOR_TABLA_NO_SCROLL_X_MIN_H_0_FLEX_1_CLASS}>
            <TablaTransfDepositos
              key={`${modo}:${transferenciaId ?? "nueva"}:${origen ?? ""}:${destino ?? ""}`}
              ref={tablaRef}
              data={data}
              origen={origen}
              destino={destino}
              persistirBorrador={modo === "crear"}
              cantidadesIniciales={
                modo === "editar" ? cantidadesIniciales : undefined
              }
              soloConTransferencia={soloConTransferencia}
              q={q}
              marca={marca}
              rubro={rubro}
            />
          </div>
          {origen && !soloConTransferencia && data.totalPaginas > 1 ? (
            <div className="flex shrink-0 justify-end">
              <PaginacionClient
                paginaActual={pagina}
                totalPaginas={data.totalPaginas}
                onPaginaChange={setPagina}
              />
            </div>
          ) : null}
        </div>
      </AppModal>
    </Dialog>
  );
}
