"use client";

import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import {
  enviarTextoWhatsappPruebaAction,
  listarChatsWhatsappPruebaAction,
  listarMensajesWhatsappPruebaAction,
  sugerirRespuestaWhatsappIaAction,
} from "@/actions/whatsappPrueba";
import ClassicFilteredTableLayout from "@/components/shared/ClassicFilteredTableLayout";
import ModalMicroLabel from "@/components/shared/ModalMicroLabel";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatInstanteDdMmYyHhMmArgentina } from "@/lib/fechaArgentina";
import {
  BORDER_INPUT_PLACEHOLDER_MUTED_FOCUS_VISIBLE_CLASS,
  CALLOUT_WARNING_CLASS,
  CHAT_DOS_COLUMNAS_GRID_CLASS,
  CHAT_PANEL_CLASS,
  CHAT_PANEL_TITULO_CLASS,
  FLEX_COL_GAP_1_CLASS,
  FLEX_MIN_H_0_FLEX_1_COL_GAP_2_OVERFLOW_Y_AUTO_P_4_CLASS,
  FOCUS_VISIBLE_RING_3_DISABLED_OPACITY_50_CLASS,
  MIN_H_0_FLEX_1_OVERFLOW_Y_AUTO_P_2_CLASS,
  M_AUTO_TEXT_SM_MUTED_CLASS,
  PX_2_PY_6_TEXT_CENTER_SM_MUTED_CLASS,
  SELF_END_BG_SIDEBAR_TEXT_SIDEBAR_FOREGROUND_CLASS,
  SELF_START_BORDER_BG_MUTED_TEXT_FOREGROUND_CLASS,
  TEXT_XS_TABULAR_CLASS,
  WHITESPACE_PRE_WRAP_TEXT_SM_CLASS,
} from "@/lib/ui-classes";
import { cn } from "@/lib/utils";
import { claveChatWhatsapp } from "@/lib/whatsapp/telefono";
import type { WhatsappPruebaChatItem, WhatsappPruebaMensajeItem } from "@/lib/whatsapp/tipos";
import { telefonoWhatsappSchema } from "@/lib/validations/whatsappPrueba";

const ETIQUETA_ESTADO: Record<WhatsappPruebaMensajeItem["estado"], string> = {
  RECIBIDO: "Recibido",
  ACEPTADO: "Aceptado",
  ENVIADO: "Enviado",
  ENTREGADO: "Entregado",
  LEIDO: "Leído",
  FALLIDO: "Fallido",
};

function mismoChat(a: string, b: string): boolean {
  const claveA = claveChatWhatsapp(a);
  const claveB = claveChatWhatsapp(b);
  return claveA != null && claveA === claveB;
}

export default function WhatsappPruebaPageClient() {
  const [telefonoNuevo, setTelefonoNuevo] = useState("");
  const [seleccionado, setSeleccionado] = useState<string | null>(null);
  const [body, setBody] = useState("");
  const [sugerenciaActiva, setSugerenciaActiva] = useState(false);
  const [borradorPrevio, setBorradorPrevio] = useState("");
  const [chats, setChats] = useState<WhatsappPruebaChatItem[]>([]);
  const [filas, setFilas] = useState<WhatsappPruebaMensajeItem[]>([]);
  const [pending, startTransition] = useTransition();
  const [redactando, startRedaccion] = useTransition();
  const pedidoChats = useRef(0);
  const pedidoMensajes = useRef(0);
  const pedidoSugerencia = useRef(0);
  const hiloRef = useRef<HTMLDivElement>(null);
  const mensajeRef = useRef<HTMLTextAreaElement>(null);
  const telefonoNuevoValido = telefonoWhatsappSchema.safeParse(telefonoNuevo).success;

  const cargarChats = useCallback(async (avisar: boolean) => {
    const n = pedidoChats.current + 1;
    pedidoChats.current = n;
    const res = await listarChatsWhatsappPruebaAction();
    if (n !== pedidoChats.current) return;
    if (!res.ok) {
      if (avisar) toast.error(res.error);
      return;
    }
    setChats(res.data);
  }, []);

  const cargarMensajes = useCallback(async (telefono: string, avisar: boolean) => {
    const n = pedidoMensajes.current + 1;
    pedidoMensajes.current = n;
    const res = await listarMensajesWhatsappPruebaAction({ telefono });
    if (n !== pedidoMensajes.current) return;
    if (!res.ok) {
      if (avisar) toast.error(res.error);
      return;
    }
    setFilas(res.data);
  }, []);

  useEffect(() => {
    const inicial = window.setTimeout(() => {
      void cargarChats(false);
    }, 0);
    const id = window.setInterval(() => {
      void cargarChats(false);
    }, 15000);
    return () => {
      window.clearTimeout(inicial);
      window.clearInterval(id);
    };
  }, [cargarChats]);

  useEffect(() => {
    if (!seleccionado) return;
    const telefono = seleccionado;
    const inicial = window.setTimeout(() => {
      void cargarMensajes(telefono, false);
    }, 0);
    const id = window.setInterval(() => {
      void cargarMensajes(telefono, false);
    }, 15000);
    return () => {
      window.clearTimeout(inicial);
      window.clearInterval(id);
    };
  }, [seleccionado, cargarMensajes]);

  useEffect(() => {
    const nodo = hiloRef.current;
    if (!nodo) return;
    nodo.scrollTop = nodo.scrollHeight;
  }, [filas, seleccionado]);

  function limpiarBorrador() {
    pedidoSugerencia.current += 1;
    setSugerenciaActiva(false);
    setBorradorPrevio("");
    setBody("");
  }

  function elegirChat(telefono: string) {
    if (seleccionado != null && mismoChat(telefono, seleccionado)) return;
    limpiarBorrador();
    setSeleccionado(telefono);
  }

  function abrirTelefonoNuevo() {
    if (!telefonoNuevoValido) {
      toast.error("El teléfono tiene que empezar con + y el código de país.");
      return;
    }
    if (seleccionado != null && mismoChat(telefonoNuevo, seleccionado)) return;
    limpiarBorrador();
    setSeleccionado(telefonoNuevo);
    setFilas([]);
  }

  function enviar() {
    if (!seleccionado) return;
    const destino = seleccionado;
    if (!telefonoWhatsappSchema.safeParse(destino).success) {
      toast.error("Este chat todavía no tiene un teléfono para responder.");
      return;
    }
    startTransition(async () => {
      const res = await enviarTextoWhatsappPruebaAction({ to: destino, body });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success("Meta aceptó el mensaje.");
      setSugerenciaActiva(false);
      setBorradorPrevio("");
      setBody("");
      await cargarMensajes(destino, true);
      await cargarChats(false);
    });
  }

  function sugerir() {
    if (!seleccionado || redactando || pending) return;
    const destino = seleccionado;
    const n = pedidoSugerencia.current + 1;
    pedidoSugerencia.current = n;
    const previo = body;
    startRedaccion(async () => {
      const res = await sugerirRespuestaWhatsappIaAction({ telefono: destino });
      if (n !== pedidoSugerencia.current) return;
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      setBorradorPrevio(previo);
      setBody(res.data.texto);
      setSugerenciaActiva(true);
      mensajeRef.current?.focus();
    });
  }

  function descartarSugerencia() {
    setBody(borradorPrevio);
    setSugerenciaActiva(false);
    setBorradorPrevio("");
  }

  const chatActivo = chats.find((chat) => seleccionado != null && mismoChat(chat.telefono, seleccionado));
  const tituloChat = chatActivo?.nombre ?? seleccionado;
  const ultimoEntrante = filas[filas.length - 1]?.direccion === "ENTRANTE";

  return (
    <ClassicFilteredTableLayout title="Administrador" subtitle="Prueba" contentWidth="full">
      <div className={CHAT_DOS_COLUMNAS_GRID_CLASS}>
        <section className={CHAT_PANEL_CLASS}>
          <h2 className={CHAT_PANEL_TITULO_CLASS}>
            Chats
          </h2>
          <form
            className="flex shrink-0 items-end gap-2 border-b border-border p-3"
            onSubmit={(event) => {
              event.preventDefault();
              abrirTelefonoNuevo();
            }}
          >
            <label className="flex min-w-0 flex-1 flex-col gap-1.5">
              <ModalMicroLabel>Teléfono</ModalMicroLabel>
              <Input
                value={telefonoNuevo}
                onChange={(event) => setTelefonoNuevo(event.target.value.trim())}
                placeholder="+5492610000000"
                autoComplete="off"
                aria-label="Teléfono"
              />
            </label>
            <Button type="submit" variant="outline">
              Abrir
            </Button>
          </form>
          <div className={MIN_H_0_FLEX_1_OVERFLOW_Y_AUTO_P_2_CLASS}>
            {chats.length === 0 ? (
              <p className={PX_2_PY_6_TEXT_CENTER_SM_MUTED_CLASS}>NO HAY CHATS.</p>
            ) : (
              <ul className={FLEX_COL_GAP_1_CLASS}>
                {chats.map((chat) => {
                  const activo = seleccionado != null && mismoChat(chat.telefono, seleccionado);
                  return (
                    <li key={claveChatWhatsapp(chat.telefono) ?? chat.telefono}>
                      <button
                        type="button"
                        onClick={() => elegirChat(chat.telefono)}
                        className={cn(
                          "flex w-full flex-col gap-0.5 rounded-md px-3 py-2 text-left",
                          activo
                            ? "bg-sidebar text-sidebar-foreground"
                            : "hover:bg-muted"
                        )}
                      >
                        <span className="flex items-baseline justify-between gap-2">
                          <span className="min-w-0 truncate text-sm font-semibold tabular-nums">
                            {chat.nombre ?? chat.telefono}
                          </span>
                          <span
                            className={cn(
                              "shrink-0 text-xs tabular-nums",
                              activo ? "text-sidebar-foreground" : "text-muted-foreground"
                            )}
                          >
                            {formatInstanteDdMmYyHhMmArgentina(new Date(chat.ultimoEnIso))}
                          </span>
                        </span>
                        {chat.nombre ? (
                          <span
                            className={cn(
                              "truncate text-xs tabular-nums",
                              activo ? "text-sidebar-foreground" : "text-muted-foreground"
                            )}
                          >
                            {chat.telefono}
                          </span>
                        ) : null}
                        <span
                          className={cn(
                            "truncate text-xs",
                            activo ? "text-sidebar-foreground" : "text-muted-foreground"
                          )}
                        >
                          {chat.ultimoDireccion === "SALIENTE" ? "Enviado: " : "Recibido: "}
                          {chat.ultimoCuerpo}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </section>

        <section className={CHAT_PANEL_CLASS}>
          <h2 className={cn(CHAT_PANEL_TITULO_CLASS, "text-center")}>
            {tituloChat ?? "Mensajes"}
          </h2>
          <div ref={hiloRef} className={FLEX_MIN_H_0_FLEX_1_COL_GAP_2_OVERFLOW_Y_AUTO_P_4_CLASS}>
            {!seleccionado ? (
              <p className={M_AUTO_TEXT_SM_MUTED_CLASS}>ELEGÍ UN CHAT.</p>
            ) : filas.length === 0 ? (
              <p className={M_AUTO_TEXT_SM_MUTED_CLASS}>NO HAY MENSAJES.</p>
            ) : (
              filas.map((fila) => {
                const saliente = fila.direccion === "SALIENTE";
                return (
                  <article
                    key={fila.id}
                    className={cn(
                      "flex w-fit max-w-[32rem] flex-col gap-1 rounded-lg px-3 py-2",
                      saliente
                        ? SELF_END_BG_SIDEBAR_TEXT_SIDEBAR_FOREGROUND_CLASS
                        : SELF_START_BORDER_BG_MUTED_TEXT_FOREGROUND_CLASS
                    )}
                  >
                    <p className={WHITESPACE_PRE_WRAP_TEXT_SM_CLASS}>{fila.cuerpo}</p>
                    <p
                      className={cn(
                        TEXT_XS_TABULAR_CLASS,
                        saliente ? "text-sidebar-foreground" : "text-muted-foreground"
                      )}
                      title={fila.errorTexto ?? undefined}
                    >
                      {formatInstanteDdMmYyHhMmArgentina(new Date(fila.creadoEnIso))}
                      {" · "}
                      {saliente ? "Enviado" : "Recibido"}
                      {" · "}
                      {ETIQUETA_ESTADO[fila.estado]}
                    </p>
                  </article>
                );
              })
            )}
          </div>
          <div className="shrink-0 border-t border-border">
            {seleccionado && ultimoEntrante ? (
              <div className="px-3 pt-3">
                <Button
                  type="button"
                  variant="outline"
                  disabled={redactando || pending}
                  onClick={sugerir}
                >
                  {redactando ? "Redactando…" : "Respuesta de Sugerencia"}
                </Button>
              </div>
            ) : null}
            {sugerenciaActiva ? (
              <div className={cn(CALLOUT_WARNING_CLASS, "mx-3 mt-3 flex items-center justify-between gap-3")}>
                <p>Sugerencia para revisar. Podés editarla. No se envía sola.</p>
                <Button
                  type="button"
                  variant="outline"
                  disabled={pending || redactando}
                  onClick={descartarSugerencia}
                >
                  Descartar
                </Button>
              </div>
            ) : null}
            <form
              className="flex items-end gap-2 p-3"
              onSubmit={(event) => {
                event.preventDefault();
                if (!pending) enviar();
              }}
            >
              <label className="flex min-w-0 flex-1 flex-col gap-1.5">
                <ModalMicroLabel>Mensaje</ModalMicroLabel>
                <textarea
                  ref={mensajeRef}
                  value={body}
                  onChange={(event) => {
                    const valor = event.target.value;
                    setBody(valor);
                    if (valor.trim() === "") setSugerenciaActiva(false);
                  }}
                  placeholder="TEXTO"
                  rows={2}
                  disabled={pending || redactando || !seleccionado}
                  aria-label="Mensaje"
                  className={cn(
                    BORDER_INPUT_PLACEHOLDER_MUTED_FOCUS_VISIBLE_CLASS,
                    "flex w-full min-w-0 resize-none rounded-md border bg-transparent px-3 py-2 text-sm shadow-xs outline-none",
                    FOCUS_VISIBLE_RING_3_DISABLED_OPACITY_50_CLASS
                  )}
                />
              </label>
              <Button type="submit" disabled={pending || redactando || !seleccionado || body.trim() === ""}>
                {pending ? "Enviando…" : "Enviar Prueba"}
              </Button>
            </form>
          </div>
        </section>
      </div>
    </ClassicFilteredTableLayout>
  );
}
