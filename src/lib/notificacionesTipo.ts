import type { NotificacionTipo } from "@prisma/client";

/** Resultado de transferencia: al acceder se marca leída y se resuelve. */
export function esNotificacionResultadoTransferencia(tipo: NotificacionTipo): boolean {
  return (
    tipo === "TRANSF_ACEPTADA" ||
    tipo === "TRANSF_RECHAZADA" ||
    tipo === "TRANSF_CANCELADA"
  );
}
