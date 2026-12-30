"use client";

import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { FileText, Phone } from "lucide-react";
import { toast } from "sonner";
import {
  marcarEnvioEntregadoConductorPublicoAction,
  marcarEnviosFinalEntregadoAction,
} from "@/actions/envios";
import EnviosConductorDireccionesModal from "@/components/envios/EnviosConductorDireccionesModal";
import EnviosConductorMapsButton from "@/components/envios/EnviosConductorMapsButton";
import { SELECT_TRIGGER_FILTER_CLASS } from "@/components/FilterBar";
import AppModal from "@/components/shared/AppModal";
import ModalMicroLabel from "@/components/shared/ModalMicroLabel";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  compararEnvioConductor,
  esEnvioConductorAtrasado,
  etiquetaDepartamentoEnvio,
  etiquetaSucursalEnvio,
  etiquetaHorarioEnvio,
  nombreDestinatarioEnvio,
  hrefTelEnvio,
  nombrePintorAsociadoCliente,
  telefonoEnvio,
  type ClienteItem,
  type EnviosDireccionItem,
  type EnviosFinalListItem,
  type EnviosSucursalOption,
} from "@/lib/envios";
import {
  addDaysToIsoYmdArgentina,
  dateToIsoYmdArgentina,
  formatIsoYmdDdMmYyyyArgentina,
} from "@/lib/fechaArgentina";
import { cn } from "@/lib/utils";
import {
  BTN_H12_W_FULL_CLASS,
  FLEX_COL_GAP_1_CLASS,
  FLEX_COL_GAP_3_CLASS,
  FLEX_MIN_W_0_COL_GAP_1_CLASS,
  MODAL_FOOTER_ACTIONS_CLASS,
  TEXT_CENTER_SM_MUTED_CLASS,
  TEXT_SM_FOREGROUND_CLASS,
} from "@/lib/ui-classes";

const FILTRO_SUCURSAL_TODAS = "__todos__";
const FILTRO_DIA_HOY = "hoy";
const FILTRO_DIA_MANANA = "manana";

interface Props {
  envios: EnviosFinalListItem[];
  clientes: ClienteItem[];
  direcciones: EnviosDireccionItem[];
  sucursales: EnviosSucursalOption[];
  /** Token del link público (`/conductor/{token}`); sin sesión, marca entregado con ese token. */
  tokenPublico?: string;
}

export default function EnviosConductorPageClient({
  envios,
  clientes,
  direcciones,
  sucursales,
  tokenPublico,
}: Props) {
  const [abiertoId, setAbiertoId] = useState<string | null>(null);
  const [modalDireccionesOpen, setModalDireccionesOpen] = useState(false);
  const [filtroSucursal, setFiltroSucursal] = useState(FILTRO_SUCURSAL_TODAS);
  const [filtroDia, setFiltroDia] = useState(FILTRO_DIA_HOY);
  const [modalEntregar, setModalEntregar] = useState<
    { open: false } | { open: true; id: string; label: string }
  >({ open: false });
  const [entregando, setEntregando] = useState(false);
  const tarjetasRef = useRef<Map<string, HTMLElement>>(new Map());
  const router = useRouter();

  useLayoutEffect(() => {
    if (!abiertoId) return;
    const el = tarjetasRef.current.get(abiertoId);
    if (!el) return;
    const frame = requestAnimationFrame(() => {
      el.scrollIntoView({ block: "center", inline: "nearest", behavior: "smooth" });
    });
    return () => cancelAnimationFrame(frame);
  }, [abiertoId]);

  const hoyIso = dateToIsoYmdArgentina(new Date());
  const enviosVisibles = useMemo(() => {
    const diaIso =
      filtroDia === FILTRO_DIA_MANANA ? addDaysToIsoYmdArgentina(hoyIso, 1) : hoyIso;
    return envios
      .filter((item) => {
        if (filtroSucursal !== FILTRO_SUCURSAL_TODAS && item.sucursal.id !== filtroSucursal) {
          return false;
        }
        return (
          esEnvioConductorAtrasado(item.fechaEnvioIso, hoyIso) ||
          item.fechaEnvioIso === diaIso
        );
      })
      .sort((a, b) => compararEnvioConductor(a, b, hoyIso));
  }, [envios, filtroSucursal, filtroDia, hoyIso]);

  async function handleConfirmarEntrega() {
    if (!modalEntregar.open || entregando) return;
    setEntregando(true);
    try {
      const res = tokenPublico
        ? await marcarEnvioEntregadoConductorPublicoAction({ token: tokenPublico, id: modalEntregar.id })
        : await marcarEnviosFinalEntregadoAction({ id: modalEntregar.id, entregado: true });
      if (!res.ok) {
        toast.error(res.error ?? "No se pudo marcar como entregado.");
        return;
      }
      toast.success("Envío marcado como entregado.");
      setModalEntregar({ open: false });
      setAbiertoId(null);
      router.refresh();
    } finally {
      setEntregando(false);
    }
  }

  return (
    <div className="flex h-full min-h-0 justify-center">
      <div className={cn("h-full w-[24rem] min-h-0 p-4", FLEX_COL_GAP_3_CLASS)}>
        <h1 className="text-center text-sm font-semibold uppercase tracking-wide text-foreground">
          CONDUCTOR
        </h1>
        <Button
          type="button"
          className={BTN_H12_W_FULL_CLASS}
          onClick={() => setModalDireccionesOpen(true)}
        >
          DIRECCIONES
        </Button>
        <div className="grid grid-cols-2 gap-3">
          <div className={FLEX_MIN_W_0_COL_GAP_1_CLASS}>
            <ModalMicroLabel align="center">SUCURSAL</ModalMicroLabel>
            <Select value={filtroSucursal} onValueChange={setFiltroSucursal}>
              <SelectTrigger className={SELECT_TRIGGER_FILTER_CLASS}>
                <SelectValue placeholder="SUCURSAL" />
              </SelectTrigger>
              <SelectContent className="select-content-filtro" position="popper" side="bottom" align="start">
                <SelectItem value={FILTRO_SUCURSAL_TODAS}>TODAS</SelectItem>
                {sucursales.map((s) => (
                  <SelectItem key={s.id} value={s.id}>
                    {etiquetaSucursalEnvio(s)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className={FLEX_MIN_W_0_COL_GAP_1_CLASS}>
            <ModalMicroLabel align="center">DÍA</ModalMicroLabel>
            <Select value={filtroDia} onValueChange={setFiltroDia}>
              <SelectTrigger className={SELECT_TRIGGER_FILTER_CLASS}>
                <SelectValue placeholder="DÍA" />
              </SelectTrigger>
              <SelectContent className="select-content-filtro" position="popper" side="bottom" align="start">
                <SelectItem value={FILTRO_DIA_HOY}>HOY</SelectItem>
                <SelectItem value={FILTRO_DIA_MANANA}>MAÑANA</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        <EnviosConductorDireccionesModal
          open={modalDireccionesOpen}
          onOpenChange={setModalDireccionesOpen}
          clientes={clientes}
          direcciones={direcciones}
        />
        <Dialog
          open={modalEntregar.open}
          onOpenChange={(open) => {
            if (!open && !entregando) setModalEntregar({ open: false });
          }}
        >
          <AppModal
            title="Entregado"
            size="sm"
            actions={
              <div className={MODAL_FOOTER_ACTIONS_CLASS}>
                <Button
                  type="button"
                  variant="outline"
                  disabled={entregando}
                  onClick={() => setModalEntregar({ open: false })}
                >
                  Cancelar
                </Button>
                <Button
                  type="button"
                  disabled={entregando}
                  onClick={() => void handleConfirmarEntrega()}
                >
                  Entregar
                </Button>
              </div>
            }
          >
            <p className={TEXT_SM_FOREGROUND_CLASS}>
              ¿Confirmás la entrega
              {modalEntregar.open && modalEntregar.label !== ""
                ? ` a ${modalEntregar.label}`
                : ""}
              ?
            </p>
          </AppModal>
        </Dialog>
        <div className="min-h-0 flex-1 overflow-y-auto">
          {enviosVisibles.length === 0 ? (
            <p className={cn("py-8", TEXT_CENTER_SM_MUTED_CLASS)}>
              NO HAY ENVÍOS PENDIENTES.
            </p>
          ) : (
            <div className={FLEX_COL_GAP_3_CLASS}>
              {enviosVisibles.map((item) => {
                const abierto = abiertoId === item.id;
                const atrasado = esEnvioConductorAtrasado(item.fechaEnvioIso, hoyIso);
                const maps = item.direccion.urlMaps.trim();
                const tel = telefonoEnvio(item);
                const telHref = tel !== "" ? hrefTelEnvio(tel) : "";
                const lineaCalle = item.direccion.direccion.trim();
                const distrito = item.direccion.distrito.trim();
                const departamento = etiquetaDepartamentoEnvio(item.direccion.departamento).trim();
                const referencia = item.direccion.referencia.trim();
                const lineaDistrito = [distrito, departamento].filter(Boolean).join(", ");
                const nombreDestinatario = nombreDestinatarioEnvio(item);
                const nombrePintorAsociado = item.clienteFinal
                  ? nombrePintorAsociadoCliente(item.clienteFinal)
                  : null;
                return (
                  <article
                    key={item.id}
                    ref={(node) => {
                      if (node) tarjetasRef.current.set(item.id, node);
                      else tarjetasRef.current.delete(item.id);
                    }}
                    className={cn(
                      FLEX_COL_GAP_3_CLASS,
                      "rounded-lg border bg-card p-4 shadow-sm",
                      atrasado ? "border-destructive" : "border-border"
                    )}
                  >
                    <div className={FLEX_COL_GAP_1_CLASS}>
                      <p className="font-semibold text-foreground">
                        <span>{nombreDestinatario}</span>
                        {nombrePintorAsociado ? (
                          <span className="font-normal">{` - Cliente de ${nombrePintorAsociado}`}</span>
                        ) : null}
                      </p>
                      <p
                        className={cn(
                          "text-sm tabular-nums",
                          atrasado ? "font-semibold text-destructive" : "text-muted-foreground"
                        )}
                      >
                        {atrasado ? "ATRASADO · " : null}
                        {formatIsoYmdDdMmYyyyArgentina(item.fechaEnvioIso)}
                        {" · "}
                        {etiquetaHorarioEnvio(item.horaDesde, item.horaHasta)}
                      </p>
                      {item.observacionEnvio.trim() !== "" ? (
                        <p className={cn("whitespace-pre-wrap", TEXT_SM_FOREGROUND_CLASS)}>
                          {item.observacionEnvio.trim()}
                        </p>
                      ) : null}
                    </div>
                    <Button
                      type="button"
                      className={BTN_H12_W_FULL_CLASS}
                      variant={abierto ? "outline" : "default"}
                      aria-expanded={abierto}
                      onClick={() => setAbiertoId(abierto ? null : item.id)}
                    >
                      {abierto ? "Cerrar" : "Ver"}
                    </Button>
                    {abierto ? (
                      <div className={FLEX_COL_GAP_3_CLASS}>
                        <div className={TEXT_SM_FOREGROUND_CLASS}>
                          {lineaCalle !== "" ? (
                            <p className="font-semibold">{lineaCalle}.</p>
                          ) : null}
                          {lineaDistrito !== "" ? (
                            <p className="font-semibold">{lineaDistrito}.</p>
                          ) : null}
                          {referencia !== "" ? (
                            <p className="font-normal">({referencia})</p>
                          ) : null}
                        </div>
                        <EnviosConductorMapsButton url={maps} />
                        {telHref !== "" ? (
                          <Button asChild className={BTN_H12_W_FULL_CLASS}>
                            <a href={telHref}>
                              <Phone className="h-4 w-4 shrink-0" aria-hidden />
                              Llamar
                            </a>
                          </Button>
                        ) : (
                          <Button type="button" className={BTN_H12_W_FULL_CLASS} disabled>
                            <Phone className="h-4 w-4 shrink-0" aria-hidden />
                            Llamar
                          </Button>
                        )}
                        {item.tienePdf ? (
                          <Button asChild className={BTN_H12_W_FULL_CLASS}>
                            <a
                              href={`/api/envios/${item.id}/comprobante`}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              <FileText className="h-4 w-4 shrink-0" aria-hidden />
                              PDF
                            </a>
                          </Button>
                        ) : (
                          <Button type="button" className={BTN_H12_W_FULL_CLASS} disabled>
                            <FileText className="h-4 w-4 shrink-0" aria-hidden />
                            PDF
                          </Button>
                        )}
                        <Button
                          type="button"
                          className={BTN_H12_W_FULL_CLASS}
                          onClick={() =>
                            setModalEntregar({
                              open: true,
                              id: item.id,
                              label: nombreDestinatario,
                            })
                          }
                        >
                          ENTREGADO
                        </Button>
                      </div>
                    ) : null}
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
