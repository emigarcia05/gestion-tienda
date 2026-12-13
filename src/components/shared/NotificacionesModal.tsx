"use client";

import { useState } from "react";
import { ListTodo } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import AppModal from "@/components/shared/AppModal";
import {
  EmptyTableRow,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatDdMmHhMmArgentina } from "@/lib/fechaArgentina";
import { fmtCelda } from "@/lib/format";
import { marcarNotificacionLeidaApi } from "@/lib/stockTransferenciasClient";
import type { UsuarioSesion } from "@/lib/usuarioSesion";
import type {
  NotificacionDto,
  NotificacionesSucursal,
} from "@/services/notificaciones.service";
import {
  TABLE_ROW_ACTION_ICON_CLASS,
  TABLE_ROW_ICON_BUTTON_FILLED_BRAND_CLASS,
} from "@/lib/ui-classes";
import { cn } from "@/lib/utils";

function ParteSucursalUsuario({
  sucursal,
  usuario,
  leida,
}: {
  sucursal: string;
  usuario: string;
  leida: boolean;
}) {
  return (
    <div className="flex min-w-0 flex-col gap-0.5">
      <span className={cn("font-semibold uppercase", !leida && "text-foreground")}>
        {fmtCelda(sucursal)}
      </span>
      {usuario.trim() ? (
        <span className="text-xs font-medium text-muted-foreground">{usuario.trim()}</span>
      ) : null}
    </div>
  );
}

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  usuario: UsuarioSesion;
  data: NotificacionesSucursal | null;
  onCambio: () => void;
  onAbrirTransferencia: (transferenciaId: string) => void;
  onAbrirConfirmarStock: (notificacionId: string) => void;
  onAbrirReservarStock: (notificacionId: string) => void;
}

/**
 * Lista de notificaciones:
 * **FECHA** | **SUC. & USUARIO EMITE** | **NOTIFICACIÓN** | **TAREA** | **SUC. & USUARIO** | **ACCIONES** (`ListTodo`).
 */
export default function NotificacionesModal({
  open,
  onOpenChange,
  usuario,
  data,
  onCambio,
  onAbrirTransferencia,
  onAbrirConfirmarStock,
  onAbrirReservarStock,
}: Props) {
  const [marcando, setMarcando] = useState<string | null>(null);
  const items = data?.items ?? [];

  async function marcarLeida(n: NotificacionDto) {
    setMarcando(n.id);
    const res = await marcarNotificacionLeidaApi(n.id, usuario.idPersonal);
    setMarcando(null);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    onCambio();
  }

  function abrir(n: NotificacionDto) {
    if (!n.transferenciaId) return;
    if (!n.leida && !n.accionable) void marcarLeida(n);
    onAbrirTransferencia(n.transferenciaId);
  }

  function esRespuestaStock(tipo: NotificacionDto["tipo"]) {
    return tipo === "STOCK_CONFIRMADO" || tipo === "STOCK_CORREGIDO";
  }

  function acceder(n: NotificacionDto) {
    if (n.tipo === "STOCK_CONFIRMAR" && n.codTienda) {
      onAbrirConfirmarStock(n.id);
      return;
    }
    if (n.tipo === "STOCK_RESERVAR" && n.transferenciaId) {
      onAbrirTransferencia(n.transferenciaId);
      return;
    }
    if (esRespuestaStock(n.tipo) && n.codTienda) {
      if (!n.leida) void marcarLeida(n);
      if (n.transferenciaId) onAbrirTransferencia(n.transferenciaId);
      else onAbrirReservarStock(n.id);
      return;
    }
    if (n.transferenciaId) abrir(n);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <AppModal
        size="xl"
        className="h-[90vh] max-w-[min(49.152rem,calc(100%-2rem))]"
        title="Notificaciones"
        actions={
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cerrar
          </Button>
        }
      >
        <div className="contenedor-tabla-gestion">
          <Table variant="compact">
            <colgroup>
              <col className="w-[12%]" />
              <col className="w-[22%]" />
              <col className="w-[14%]" />
              <col className="w-[18%]" />
              <col className="w-[22%]" />
              <col className="w-[12%]" />
            </colgroup>
            <TableHeader>
              <TableRow>
                <TableHead>FECHA</TableHead>
                <TableHead>SUC. & USUARIO EMITE</TableHead>
                <TableHead>NOTIFICACIÓN</TableHead>
                <TableHead>TAREA</TableHead>
                <TableHead>SUC. & USUARIO</TableHead>
                <TableHead className="text-center">ACCIONES</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.length === 0 ? (
                <EmptyTableRow colSpan={6} message="No hay notificaciones." />
              ) : (
                items.map((n) => (
                  <TableRow key={n.id}>
                    <TableCell
                      className={cn(
                        "celda-datos tabular-nums text-left",
                        n.leida && "text-muted-foreground"
                      )}
                    >
                      {formatDdMmHhMmArgentina(new Date(n.createdAtIso))}
                    </TableCell>
                    <TableCell className={cn("celda-datos text-left", n.leida && "text-muted-foreground")}>
                      <ParteSucursalUsuario
                        sucursal={n.emiteSucursal}
                        usuario={n.emiteUsuario}
                        leida={n.leida}
                      />
                    </TableCell>
                    <TableCell
                      className={cn(
                        "celda-datos text-left font-semibold uppercase",
                        n.leida && "text-muted-foreground"
                      )}
                    >
                      {fmtCelda(n.notificacionEtiqueta)}
                    </TableCell>
                    <TableCell
                      className={cn(
                        "celda-datos text-left font-semibold uppercase",
                        n.leida && "text-muted-foreground"
                      )}
                    >
                      <div className="flex min-w-0 flex-col items-start gap-1">
                        <span>{fmtCelda(n.tareaEtiqueta)}</span>
                        {n.urgente && !n.leida ? (
                          <Badge variant="destructive" className="w-fit">
                            URGENTE
                          </Badge>
                        ) : null}
                      </div>
                    </TableCell>
                    <TableCell className={cn("celda-datos text-left", n.leida && "text-muted-foreground")}>
                      <ParteSucursalUsuario
                        sucursal={n.recibeSucursal}
                        usuario={n.recibeUsuario}
                        leida={n.leida}
                      />
                    </TableCell>
                    <TableCell className="celda-datos text-center">
                      {n.transferenciaId || n.codTienda ? (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className={TABLE_ROW_ICON_BUTTON_FILLED_BRAND_CLASS}
                          disabled={marcando === n.id}
                          onClick={() => acceder(n)}
                          aria-label={`Acceder: ${n.tareaEtiqueta}`}
                          title={n.tareaEtiqueta}
                        >
                          <ListTodo className={TABLE_ROW_ACTION_ICON_CLASS} aria-hidden />
                        </Button>
                      ) : (
                        ""
                      )}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </AppModal>
    </Dialog>
  );
}
