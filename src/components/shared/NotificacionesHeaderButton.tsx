"use client";

import { useCallback, useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { Bell } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import NotificacionUrgenteCartel from "@/components/shared/NotificacionUrgenteCartel";
import NotificacionesModal from "@/components/shared/NotificacionesModal";
import ConfirmarStockNotificacionModal from "@/components/stock/ConfirmarStockNotificacionModal";
import ReservarStockNotificacionModal from "@/components/stock/ReservarStockNotificacionModal";
import StockTransferenciaModal from "@/components/stock/StockTransferenciaModal";
import { esNotificacionResultadoTransferencia } from "@/lib/notificacionesTipo";
import { HEADER_ACCIONES_TRIGGER_CLASS } from "@/lib/ui-classes";
import {
  EVENTO_NOTIFICACIONES_REFRESCAR,
  listarNotificacionesApi,
  marcarNotificacionLeidaApi,
} from "@/lib/stockTransferenciasClient";
import {
  EVENTO_USUARIO_SESION,
  leerUsuarioSesion,
  type UsuarioSesion,
} from "@/lib/usuarioSesion";
import type {
  NotificacionDto,
  NotificacionesSucursal,
} from "@/services/notificaciones.service";
import { cn } from "@/lib/utils";

const POLL_MS = 60_000;
/** Espera el cierre animado de la lista antes de abrir el detalle (no apilar `Dialog`). */
const CAMBIO_DIALOG_MS = 450;
const POSPONER_MS = 60_000;
const POSPONER_STORAGE_KEY = "gp.notificaciones.urgentes.posponer";

function leerPospuestas(): Record<string, number> {
  if (typeof sessionStorage === "undefined") return {};
  try {
    const raw = sessionStorage.getItem(POSPONER_STORAGE_KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return {};
    const ahora = Date.now();
    const vigentes: Record<string, number> = {};
    for (const [id, hasta] of Object.entries(parsed)) {
      if (typeof hasta === "number" && hasta > ahora) vigentes[id] = hasta;
    }
    return vigentes;
  } catch {
    return {};
  }
}

function guardarPospuestas(pospuestas: Record<string, number>) {
  try {
    sessionStorage.setItem(POSPONER_STORAGE_KEY, JSON.stringify(pospuestas));
  } catch {
    /* El minuto sigue en memoria si el navegador bloquea sessionStorage. */
  }
}

function cartelParaMostrar(
  items: NotificacionDto[],
  pospuestas: Record<string, number>,
  ahora: number
): NotificacionDto | null {
  const candidatas = items
    .filter((n) => {
      if (n.prioridad === "urgente") return (pospuestas[n.id] ?? 0) <= ahora;
      return !n.leida;
    })
    .sort((a, b) => a.createdAtIso.localeCompare(b.createdAtIso));
  return candidatas[0] ?? null;
}

/**
 * Botón **NOTIFICACIONES** del header (`PageSectionHeader`), centrado.
 * Destinatario = sucursal del usuario de pestaña. Polling 60 s + al cambiar de ruta
 * + `EVENTO_NOTIFICACIONES_REFRESCAR`. Sin usuario, sin permiso (403) o sin
 * avisos sin resolver, el botón no se muestra.
 * Lista, transferencia y confirmar stock no se apilan: se abre uno a la vez.
 * Urgente: el cartel vuelve cada minuto hasta resolver la tarea.
 * Importante: marcarlo leído saca el cartel; sigue en la campana hasta resolverlo.
 */
export default function NotificacionesHeaderButton() {
  const pathname = usePathname();
  const [usuario, setUsuario] = useState<UsuarioSesion | null>(null);
  const [data, setData] = useState<NotificacionesSucursal | null>(null);
  const [visible, setVisible] = useState(false);
  const [listaOpen, setListaOpen] = useState(false);
  const [transferenciaId, setTransferenciaId] = useState<string | null>(null);
  const [stockNotificacionId, setStockNotificacionId] = useState<string | null>(null);
  const [reservaNotificacionId, setReservaNotificacionId] = useState<string | null>(null);
  const [pospuestas, setPospuestas] = useState<Record<string, number>>({});
  const [pospuestasListas, setPospuestasListas] = useState(false);
  const [ahoraMs, setAhoraMs] = useState(0);

  useEffect(() => {
    queueMicrotask(() => {
      setPospuestas(leerPospuestas());
      setPospuestasListas(true);
      setAhoraMs(Date.now());
    });
  }, []);

  useEffect(() => {
    const sync = () => setUsuario(leerUsuarioSesion());
    queueMicrotask(sync);
    window.addEventListener(EVENTO_USUARIO_SESION, sync);
    return () => window.removeEventListener(EVENTO_USUARIO_SESION, sync);
  }, []);

  const sucursal = usuario?.sucursalPorDefecto ?? null;

  const cargar = useCallback(async () => {
    if (!sucursal) return;
    if (document.visibilityState === "hidden") return;
    const res = await listarNotificacionesApi(sucursal);
    if (res.ok) {
      setData(res.data);
      setVisible(true);
    } else if (res.status === 401 || res.status === 403) {
      setVisible(false);
    }
  }, [sucursal]);

  useEffect(() => {
    if (!sucursal) return;
    queueMicrotask(() => void cargar());
    const timer = window.setInterval(() => void cargar(), POLL_MS);
    const onRefrescar = () => void cargar();
    window.addEventListener(EVENTO_NOTIFICACIONES_REFRESCAR, onRefrescar);
    document.addEventListener("visibilitychange", onRefrescar);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener(EVENTO_NOTIFICACIONES_REFRESCAR, onRefrescar);
      document.removeEventListener("visibilitychange", onRefrescar);
    };
  }, [sucursal, cargar, pathname]);

  useEffect(() => {
    const ahora = Date.now();
    const proximas = Object.values(pospuestas).filter((hasta) => hasta > ahora);
    if (proximas.length === 0) return;
    const espera = Math.min(...proximas) - ahora;
    const timer = window.setTimeout(() => setAhoraMs(Date.now()), espera + 50);
    return () => window.clearTimeout(timer);
  }, [pospuestas, ahoraMs]);

  if (!usuario || !visible) return null;
  const sesion = usuario;

  const noLeidas = data?.noLeidas ?? 0;
  const hayParaMostrar = (data?.items.length ?? 0) > 0;
  const dialogAbierto =
    listaOpen ||
    transferenciaId != null ||
    stockNotificacionId != null ||
    reservaNotificacionId != null;
  if (!hayParaMostrar && !dialogAbierto) return null;

  const tareaAbierta =
    transferenciaId != null || stockNotificacionId != null || reservaNotificacionId != null;
  const cartel =
    pospuestasListas && !tareaAbierta
      ? cartelParaMostrar(data?.items ?? [], pospuestas, ahoraMs)
      : null;

  function posponerUrgente(id: string) {
    const ahora = Date.now();
    const siguientes: Record<string, number> = {};
    for (const [clave, hasta] of Object.entries(pospuestas)) {
      if (hasta > ahora) siguientes[clave] = hasta;
    }
    siguientes[id] = ahora + POSPONER_MS;
    guardarPospuestas(siguientes);
    setAhoraMs(ahora);
    setPospuestas(siguientes);
  }

  async function marcarLeida(n: NotificacionDto) {
    const res = await marcarNotificacionLeidaApi(n.id, sesion.idPersonal);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    void cargar();
  }

  async function resolverUrgente(n: NotificacionDto) {
    if (tareaAbierta) {
      toast.info("Cerrá el modal abierto para resolver esta notificación.");
      return;
    }
    const esRespuesta =
      (n.tipo === "STOCK_CONFIRMADO" || n.tipo === "STOCK_CORREGIDO") && n.codTienda;
    const esResultado = esNotificacionResultadoTransferencia(n.tipo);
    if (esResultado) {
      const res = await marcarNotificacionLeidaApi(n.id, sesion.idPersonal, { resolver: true });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      void cargar();
    }
    const abrir = () => {
      if (n.tipo === "STOCK_CONFIRMAR" && n.codTienda) {
        setStockNotificacionId(n.id);
        return;
      }
      if (esRespuesta) {
        if (n.transferenciaId) setTransferenciaId(n.transferenciaId);
        else setReservaNotificacionId(n.id);
        return;
      }
      if (n.transferenciaId) setTransferenciaId(n.transferenciaId);
    };
    if (listaOpen) {
      setListaOpen(false);
      window.setTimeout(abrir, CAMBIO_DIALOG_MS);
      return;
    }
    abrir();
  }

  return (
    <>
      {hayParaMostrar ? (
        <Button
          type="button"
          variant="default"
          className={cn(HEADER_ACCIONES_TRIGGER_CLASS, "gap-2")}
          onClick={() => setListaOpen(true)}
          aria-label={
            noLeidas > 0 ? `Notificaciones: ${noLeidas} sin leer` : "Notificaciones"
          }
        >
          <Bell className="size-4" aria-hidden />
          NOTIFICACIONES
          {noLeidas > 0 ? (
            <Badge variant="destructive" className="min-w-5 px-1.5 tabular-nums">
              {noLeidas > 99 ? "99+" : noLeidas}
            </Badge>
          ) : null}
        </Button>
      ) : null}

      <NotificacionesModal
        open={listaOpen}
        onOpenChange={setListaOpen}
        usuario={usuario}
        data={data}
        onCambio={() => void cargar()}
        onAbrirTransferencia={(id) => {
          setListaOpen(false);
          window.setTimeout(() => setTransferenciaId(id), CAMBIO_DIALOG_MS);
        }}
        onAbrirConfirmarStock={(id) => {
          setListaOpen(false);
          window.setTimeout(() => setStockNotificacionId(id), CAMBIO_DIALOG_MS);
        }}
        onAbrirReservarStock={(id) => {
          setListaOpen(false);
          window.setTimeout(() => setReservaNotificacionId(id), CAMBIO_DIALOG_MS);
        }}
      />

      {stockNotificacionId ? (
        <ConfirmarStockNotificacionModal
          key={stockNotificacionId}
          open
          notificacionId={stockNotificacionId}
          usuario={usuario}
          onOpenChange={(open) => {
            if (!open) setStockNotificacionId(null);
          }}
          onConfirmada={() => void cargar()}
        />
      ) : null}

      {reservaNotificacionId ? (
        <ReservarStockNotificacionModal
          key={reservaNotificacionId}
          open
          notificacionId={reservaNotificacionId}
          usuario={usuario}
          onOpenChange={(open) => {
            if (!open) setReservaNotificacionId(null);
          }}
          onReservada={() => void cargar()}
        />
      ) : null}

      {cartel ? (
        <NotificacionUrgenteCartel
          notificacion={cartel}
          onResolver={() => void resolverUrgente(cartel)}
          onPosponer={() => posponerUrgente(cartel.id)}
          onMarcarLeida={() => void marcarLeida(cartel)}
        />
      ) : null}

      {transferenciaId ? (
        <StockTransferenciaModal
          open={transferenciaId !== null}
          onOpenChange={(open) => {
            if (!open) setTransferenciaId(null);
          }}
          transferenciaId={transferenciaId}
          usuario={usuario}
          onResuelta={() => void cargar()}
        />
      ) : null}
    </>
  );
}
