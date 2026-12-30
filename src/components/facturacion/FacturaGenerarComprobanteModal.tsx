"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Loader2, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { listarCatalogoCobroFacturaSiHaySucursal } from "@/lib/catalogoCobroFacturaClient";
import { leerUsuarioSesion } from "@/lib/usuarioSesion";
import AppModal from "@/components/shared/AppModal";
import ModalMicroLabel from "@/components/shared/ModalMicroLabel";
import ModalSiNoChoice from "@/components/shared/ModalSiNoChoice";
import MontoArInput from "@/components/shared/MontoArInput";
import { Button } from "@/components/ui/button";
import FacturaFechaAcreditacionCampo from "@/components/facturacion/FacturaFechaAcreditacionCampo";
import SelectorPasosFormaPagoCobro from "@/components/facturacion/SelectorPasosFormaPagoCobro";
import { Dialog } from "@/components/ui/dialog";
import type { CobrosCuotaItem } from "@/lib/cobrosCuotas";
import {
  esFacturaTipoVenta,
  FACTURA_TIPO_LABELS,
  filtrarCuotasCatalogoPorDescPromo,
  filtrarPagosCatalogoPorDescPromo,
  nombresPagoPromoFormaPago,
  resumenTotalesFactura,
} from "@/lib/factura";
import {
  descargarPdfFacturaComprobante,
  imprimirPdfFacturaComprobante,
  imprimirYDescargarPdfFacturaComprobante,
} from "@/lib/facturaComprobantePdfClient";
import {
  dateToIsoYmdArgentina,
  formatIsoYmdDdMmYyyyArgentina,
  parseDdMmYyyyToIsoYmdArgentina,
} from "@/lib/fechaArgentina";
import {
  opcionEntidadCobroPorId,
  type FinAnaCosFinaPagoItem,
} from "@/lib/finAnaCosFinaPagos";
import {
  elegirOpcionFormaPago,
  errorSeleccionFormaPago,
  nombreMetodoCobro,
  SELECCION_FORMA_PAGO_VACIA,
  type FiltrarCuotasCobro,
  type PasoFormaPagoId,
  type SeleccionPasosFormaPago,
} from "@/lib/pasosFormaPagoCobro";
import type { FacturaComprobantePdfInput } from "@/lib/generarPdfFacturaComprobante";
import {
  montoArCentsToDisplayPesoEntero,
  montoArCentsToNormalizedString,
  montoArCentsTopePesoEntero,
  montoArNormalizedStringToCents,
} from "@/lib/montoArMask";
import {
  FACTURA_COBRO_RESUMEN_LINEA_GRUESA_CLASS,
  FACTURA_COBRO_RESUMEN_LINEA_SUAVE_CLASS,
  FACTURA_COBRO_SECCION_MODAL_CLASS,
  TABLE_ROW_ACTION_ICON_CLASS,
  TABLE_ROW_ICON_BUTTON_FILLED_BRAND_CLASS,
  BTN_H9_SHRINK_GAP_2_CLASS,
  FACTURA_CAE_BOX_CLASS,
  FACTURA_COBRO_ETIQUETA_CLASS,
  FACTURA_COBRO_ETIQUETA_SALDO_CLASS,
  FACTURA_COBRO_LISTA_CLASS,
  FACTURA_COBRO_MONTO_CLASS,
  FACTURA_COBRO_TITULO_CLASS,
  FACTURA_PDF_ACCION_ETIQUETA_CLASS,
  FLEX_COL_GAP_3_CLASS,
  FLEX_COL_GAP_5_CLASS,
  FLEX_ITEMS_END_JUSTIFY_CENTER_GAP_2_CLASS,
  FONT_SEMIBOLD_TABULAR_CLASS,
  GRID_COLS_4_GAP_2_CLASS,
  LABEL_MONTO_COBRO_CLASS,
  LOADER_H4_SPIN_CLASS,
  TEXT_CENTER_SM_MUTED_CLASS,
  TEXT_CENTER_SM_TABULAR_CLASS,
} from "@/lib/ui-classes";
import { cn } from "@/lib/utils";
import type { CobroFacturaEmitirInput } from "@/lib/validations/factura";

export type FacturaGenerarComprobanteAccion =
  | "emitir"
  | "imprimir"
  | "descargar"
  | "ambos";

type PasoGenerarComprobante = "cobro" | "generar";

const BOTON_GENERAR_CLASS =
  "h-14 min-h-14 w-full min-w-0 shrink flex-col gap-0.5 whitespace-normal border border-primary px-1.5 py-1 hover:bg-primary hover:text-primary-foreground hover:brightness-90 hover:[&_svg]:text-primary-foreground";
const COBRO_RESUMEN_FILA_CLASS =
  "grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_2.25rem] items-center gap-2 py-2";

function etiquetaFormaPagoCobroRegistrado(cobro: {
  pagoNombre: string;
  entidadNombre: string;
  entidadVisible: string;
  cuotaEtiqueta: string | null;
  metodoNombre?: string;
  fechaAcreditacionIso?: string;
}): string {
  return [
    cobro.pagoNombre,
    cobro.entidadVisible || cobro.entidadNombre,
    cobro.cuotaEtiqueta,
    cobro.metodoNombre,
    cobro.fechaAcreditacionIso
      ? `ACR. ${formatIsoYmdDdMmYyyyArgentina(cobro.fechaAcreditacionIso)}`
      : null,
  ]
    .filter((parte): parte is string => Boolean(parte?.trim()))
    .join(" · ");
}

const ACCIONES_GENERAR: {
  id: FacturaGenerarComprobanteAccion;
  linea2: string;
  ariaLabel: string;
}[] = [
  { id: "imprimir", linea2: "IMPRIMIR", ariaLabel: "Generar imprimir" },
  { id: "descargar", linea2: "DESCARGAR", ariaLabel: "Generar descargar" },
  {
    id: "ambos",
    linea2: "IMPRIMIR & DESCARGAR",
    ariaLabel: "Generar imprimir y descargar",
  },
];

type CobroRegistrado = {
  id: string;
  pagoNombre: string;
  /** Nombre de la entidad: es lo que se envía al emitir. */
  entidadNombre: string;
  /** Texto del select (alias si la forma lo usa). */
  entidadVisible: string;
  /** Alias elegido, para resolver el vínculo cuando hay más de uno. */
  alias: string;
  cuotaEtiqueta: string | null;
  metodoNombre: string;
  fechaAcreditacionIso?: string;
  montoCents: number;
};

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  comprobante: FacturaComprobantePdfInput | null;
  /** Persiste el comprobante (ARCA si aplica) y devuelve el PDF con nro/CAE. */
  onEmitir: (cobros: CobroFacturaEmitirInput[]) => Promise<FacturaComprobantePdfInput | null>;
  onFinalizado?: () => void;
  /** Presupuesto: imprimir el bloque de formas de pago. Default TRUE. */
  mostrarFormasPago: boolean;
  onMostrarFormasPagoChange: (value: boolean) => void;
}

function tituloComprobante(comprobante: FacturaComprobantePdfInput | null): string {
  if (comprobante == null) return "COMPROBANTE";
  const letra = comprobante.letra?.trim();
  const base = FACTURA_TIPO_LABELS[comprobante.tipo];
  return letra ? `${base} ${letra}` : base;
}

function totalCentsDeComprobante(comprobante: FacturaComprobantePdfInput | null): number {
  if (comprobante == null) return 0;
  const total = resumenTotalesFactura(comprobante.lineas, comprobante.descuento).totalConDesc;
  return Math.max(0, Math.round(total * 100));
}

/**
 * Modal **Generar Comprobante**: paso **COBRO** (solo ventas) y luego **GENERAR COMPROBANTE**.
 * Pago completo (Agregar deja saldo 0) avanza solo; si no, **Continuar Con Saldo Impago**.
 * **Generar** emite sin imprimir ni PDF. Imprimir / Descargar / Imprimir & Descargar también emiten.
 */
export default function FacturaGenerarComprobanteModal({
  open,
  onOpenChange,
  comprobante,
  onEmitir,
  onFinalizado,
  mostrarFormasPago,
  onMostrarFormasPagoChange,
}: Props) {
  const [pending, setPending] = useState<FacturaGenerarComprobanteAccion | null>(null);
  const [pagos, setPagos] = useState<FinAnaCosFinaPagoItem[]>([]);
  const [cuotas, setCuotas] = useState<CobrosCuotaItem[]>([]);
  const [pagoId, setPagoId] = useState("");
  const [entidadId, setEntidadId] = useState("");
  const [cuotaId, setCuotaId] = useState("");
  const [metodoId, setMetodoId] = useState("");
  const [pasoSelector, setPasoSelector] = useState<PasoFormaPagoId>("forma");
  const [fechaAcreditacionDdMmYyyy, setFechaAcreditacionDdMmYyyy] = useState("");
  const [montoNorm, setMontoNorm] = useState("");
  const [cobros, setCobros] = useState<CobroRegistrado[]>([]);
  const [paso, setPaso] = useState<PasoGenerarComprobante>("cobro");
  const hiddenFechaAcreditacionRef = useRef<HTMLInputElement>(null);

  const esVenta = comprobante != null && esFacturaTipoVenta(comprobante.tipo);
  const totalCents = totalCentsDeComprobante(comprobante);
  const cobradoCents = cobros.reduce((acc, c) => acc + c.montoCents, 0);
  const pendienteCents = Math.max(0, totalCents - cobradoCents);
  const pagosDisponibles = useMemo(
    () => filtrarPagosCatalogoPorDescPromo(pagos, comprobante?.descuento ?? null),
    [pagos, comprobante?.descuento]
  );
  const nombresPagoPromo = useMemo(
    () => nombresPagoPromoFormaPago(comprobante?.descuento ?? null),
    [comprobante?.descuento]
  );

  const pagoSel = useMemo(
    () => pagosDisponibles.find((p) => p.id === pagoId) ?? null,
    [pagosDisponibles, pagoId]
  );
  const filtrarCuotasCobro = useCallback<FiltrarCuotasCobro>(
    (lista, id) => filtrarCuotasCatalogoPorDescPromo(lista, id, comprobante?.descuento ?? null),
    [comprobante?.descuento]
  );
  const seleccionCobroCompleta =
    errorSeleccionFormaPago(
      pagoSel,
      { pagoId, opcionEntidadId: entidadId, cuotaId, metodoId },
      cuotas,
      filtrarCuotasCobro
    ) === null;
  const fechaAcreditacionIso = useMemo(
    () => parseDdMmYyyyToIsoYmdArgentina(fechaAcreditacionDdMmYyyy),
    [fechaAcreditacionDdMmYyyy]
  );
  const fechaAcreditacionIsoParaPicker = useMemo(
    () => (fechaAcreditacionIso !== "" ? fechaAcreditacionIso : dateToIsoYmdArgentina(new Date())),
    [fechaAcreditacionIso]
  );

  const resetFormularioCobro = useCallback((pendiente: number) => {
    setPagoId("");
    setEntidadId("");
    setCuotaId("");
    setMetodoId("");
    setPasoSelector("forma");
    setFechaAcreditacionDdMmYyyy("");
    setMontoNorm(
      pendiente > 0 ? montoArCentsToNormalizedString(montoArCentsTopePesoEntero(pendiente)) : ""
    );
  }, []);

  useEffect(() => {
    if (!open) return;
    setCobros([]);
    setPaso(
      comprobante != null && esFacturaTipoVenta(comprobante.tipo)
        ? "cobro"
        : "generar"
    );
    resetFormularioCobro(totalCentsDeComprobante(comprobante));
  }, [open, comprobante, resetFormularioCobro]);

  useEffect(() => {
    if (!open || !esVenta) return;
    let cancelled = false;
    const sucursalCodigo = leerUsuarioSesion()?.sucursalPorDefecto;
    void listarCatalogoCobroFacturaSiHaySucursal(sucursalCodigo).then((res) => {
      if (cancelled) return;
      if (!res.ok) {
        toast.error(res.error ?? "No se pudieron cargar las formas de pago.");
        setPagos([]);
        setCuotas([]);
        return;
      }
      setPagos(res.data.pagos);
      setCuotas(res.data.cuotas);
      const lista = filtrarPagosCatalogoPorDescPromo(
        res.data.pagos,
        comprobante?.descuento ?? null
      );
      const unico = lista.length === 1 ? lista[0] : null;
      if (unico) {
        const resultado = elegirOpcionFormaPago(
          lista,
          res.data.cuotas,
          SELECCION_FORMA_PAGO_VACIA,
          "forma",
          unico.id,
          (opciones, id) =>
            filtrarCuotasCatalogoPorDescPromo(opciones, id, comprobante?.descuento ?? null)
        );
        setPagoId(resultado.seleccion.pagoId);
        setEntidadId(resultado.seleccion.opcionEntidadId);
        setCuotaId(resultado.seleccion.cuotaId);
        setMetodoId(resultado.seleccion.metodoId);
        setPasoSelector(resultado.paso);
        setFechaAcreditacionDdMmYyyy(
          unico.fechaAcreditacionVariable
            ? formatIsoYmdDdMmYyyyArgentina(dateToIsoYmdArgentina(new Date()))
            : ""
        );
      }
    });
    return () => {
      cancelled = true;
    };
  }, [open, esVenta, comprobante?.descuento]);

  const onSeleccionCobro = useCallback(
    (sel: SeleccionPasosFormaPago, paso: PasoFormaPagoId) => {
      setPagoId((prev) => {
        if (prev !== sel.pagoId) {
          const next = pagosDisponibles.find((p) => p.id === sel.pagoId);
          setFechaAcreditacionDdMmYyyy(
            next?.fechaAcreditacionVariable
              ? formatIsoYmdDdMmYyyyArgentina(dateToIsoYmdArgentina(new Date()))
              : ""
          );
        }
        return sel.pagoId;
      });
      setEntidadId(sel.opcionEntidadId);
      setCuotaId(sel.cuotaId);
      setMetodoId(sel.metodoId);
      setPasoSelector(paso);
    },
    [pagosDisponibles]
  );

  function cobroDesdeFormulario():
    | { ok: true; cobro: Omit<CobroRegistrado, "id"> | null }
    | { ok: false; error: string } {
    const errorSeleccion = errorSeleccionFormaPago(
      pagoSel,
      { pagoId, opcionEntidadId: entidadId, cuotaId, metodoId },
      cuotas,
      filtrarCuotasCobro
    );
    if (errorSeleccion || !pagoSel) {
      return { ok: false, error: errorSeleccion ?? "Seleccioná una forma de pago." };
    }
    if (pagoSel.fechaAcreditacionVariable && !fechaAcreditacionIso) {
      return { ok: false, error: "Ingresá la fecha de acreditación." };
    }
    const montoCents = montoArNormalizedStringToCents(montoNorm);
    if (montoCents <= 0) {
      return { ok: false, error: "Ingresá un monto a pagar." };
    }
    if (montoCents > montoArCentsTopePesoEntero(pendienteCents)) {
      return { ok: false, error: "El monto no puede ser mayor al saldo pendiente." };
    }
    const opcion = opcionEntidadCobroPorId(pagoSel, entidadId);
    const entidadNombre = opcion?.entidadNombre ?? "";
    const entidadVisible = opcion?.etiquetaBase || entidadNombre;
    const cuota = cuotas.find((c) => c.id === cuotaId);
    return {
      ok: true,
      cobro: {
        pagoNombre: pagoSel.nombre,
        entidadNombre,
        entidadVisible,
        alias: opcion?.alias ?? "",
        cuotaEtiqueta: cuota?.cuotas ?? null,
        metodoNombre: nombreMetodoCobro(pagoSel, cuotaId, metodoId),
        fechaAcreditacionIso: pagoSel.fechaAcreditacionVariable
          ? fechaAcreditacionIso
          : undefined,
        montoCents,
      },
    };
  }

  function agregarCobro() {
    const res = cobroDesdeFormulario();
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    if (res.cobro == null) {
      toast.error("Seleccioná una forma de pago.");
      return;
    }
    const siguientePendiente = pendienteCents - res.cobro.montoCents;
    const fila: CobroRegistrado = {
      id: crypto.randomUUID(),
      pagoNombre: res.cobro.pagoNombre,
      entidadNombre: res.cobro.entidadNombre,
      entidadVisible: res.cobro.entidadVisible,
      alias: res.cobro.alias,
      cuotaEtiqueta: res.cobro.cuotaEtiqueta,
      metodoNombre: res.cobro.metodoNombre,
      fechaAcreditacionIso: res.cobro.fechaAcreditacionIso,
      montoCents: res.cobro.montoCents,
    };
    setCobros((prev) => [...prev, fila]);
    resetFormularioCobro(siguientePendiente);
    if (siguientePendiente <= 0) {
      setPaso("generar");
    }
  }

  function quitarCobro(id: string) {
    const fila = cobros.find((c) => c.id === id);
    const siguientePendiente = pendienteCents + (fila?.montoCents ?? 0);
    setCobros((prev) => prev.filter((c) => c.id !== id));
    resetFormularioCobro(siguientePendiente);
  }

  const ocupado = pending != null;

  function cerrarSinEmitir() {
    if (ocupado) return;
    onOpenChange(false);
  }

  async function ejecutar(accion: FacturaGenerarComprobanteAccion) {
    if (comprobante == null) {
      toast.error("No hay datos del comprobante.");
      return;
    }
    if (comprobante.lineas.length === 0) {
      toast.error("Agregá al menos un ítem antes de generar el comprobante.");
      return;
    }
    const cobrosEmitir: CobroFacturaEmitirInput[] = cobros.map(
      ({
        pagoNombre,
        entidadNombre,
        alias,
        cuotaEtiqueta,
        metodoNombre,
        fechaAcreditacionIso,
        montoCents,
      }) => ({
        pagoNombre,
        entidadNombre: entidadNombre ?? "",
        alias: alias ?? "",
        cuotaEtiqueta,
        metodoNombre,
        fechaAcreditacionIso,
        montoCents,
      })
    );
    setPending(accion);
    try {
      const emitido = await onEmitir(cobrosEmitir);
      if (emitido == null) return;
      if (accion === "emitir") {
        toast.success("Comprobante generado.");
      } else {
        try {
          if (accion === "imprimir") {
            await imprimirPdfFacturaComprobante(emitido);
          } else if (accion === "descargar") {
            await descargarPdfFacturaComprobante(emitido);
          } else {
            await imprimirYDescargarPdfFacturaComprobante(emitido);
          }
        } catch (e) {
          const msg =
            e instanceof Error ? e.message : "No se pudo generar el PDF.";
          toast.error(msg);
        }
      }
      onFinalizado?.();
      onOpenChange(false);
    } catch (e) {
      const msg =
        e instanceof Error ? e.message : "No se pudo generar el comprobante.";
      toast.error(msg);
    } finally {
      setPending(null);
    }
  }

  const formCobroVisible = esVenta && pendienteCents > 0;
  const mostrarPasoCobro = esVenta && paso === "cobro";
  const mostrarPasoGenerar = !esVenta || paso === "generar";
  const tituloModal = mostrarPasoCobro
    ? "COBRO"
    : mostrarPasoGenerar
      ? "GENERAR COMPROBANTE"
      : tituloComprobante(comprobante);

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (next) onOpenChange(true);
        else cerrarSinEmitir();
      }}
    >
      <AppModal
        size={esVenta ? "xl" : "sm"}
        padding="sm"
        title={tituloModal}
        actions={
          <>
            {esVenta && paso === "generar" ? (
              <Button
                type="button"
                variant="outline"
                onClick={() => setPaso("cobro")}
                disabled={ocupado}
              >
                Volver
              </Button>
            ) : null}
          <Button
            type="button"
            variant="outline"
              onClick={cerrarSinEmitir}
            disabled={ocupado}
          >
            Cancelar
          </Button>
          </>
        }
      >
        <div className={FLEX_COL_GAP_5_CLASS}>
          {mostrarPasoCobro ? (
            <section className={FACTURA_COBRO_SECCION_MODAL_CLASS}>
              <p className={FACTURA_COBRO_TITULO_CLASS}>
                SALDO PENDIENTE: {montoArCentsToDisplayPesoEntero(pendienteCents, "$")}
              </p>

              {formCobroVisible ? (
                <div className={FLEX_COL_GAP_3_CLASS}>
                  {pagosDisponibles.length === 0 ? (
                    <p className={TEXT_CENTER_SM_MUTED_CLASS}>
                      {nombresPagoPromo.length > 0
                        ? `Este descuento solo admite ${nombresPagoPromo.join(" / ")}.`
                        : "No hay formas de pago cargadas."}
                    </p>
                  ) : (
                    <SelectorPasosFormaPagoCobro
                      pagos={pagosDisponibles}
                      cuotas={cuotas}
                      paso={pasoSelector}
                      seleccion={{
                        pagoId,
                        opcionEntidadId: entidadId,
                        cuotaId,
                        metodoId,
                      }}
                      onChange={onSeleccionCobro}
                      filtrarCuotas={filtrarCuotasCobro}
                      disabled={ocupado}
                    />
                    )}

                  <div className={FLEX_ITEMS_END_JUSTIFY_CENTER_GAP_2_CLASS}>
                  <label className={LABEL_MONTO_COBRO_CLASS}>
                    <ModalMicroLabel>MONTO</ModalMicroLabel>
                    <MontoArInput
                      valueNormalized={montoNorm}
                      onValueNormalizedChange={setMontoNorm}
                      soloPesosEnteros
                      disabled={ocupado}
                      aria-label="Monto a pagar"
                    />
                  </label>
                  {pagoSel?.fechaAcreditacionVariable ? (
                    <FacturaFechaAcreditacionCampo
                      value={fechaAcreditacionDdMmYyyy}
                      onValueChange={setFechaAcreditacionDdMmYyyy}
                      disabled={ocupado}
                      hiddenInputRef={hiddenFechaAcreditacionRef}
                      pickerIso={fechaAcreditacionIsoParaPicker}
                    />
                  ) : null}
                  <Button
                    type="button"
                    className={BTN_H9_SHRINK_GAP_2_CLASS}
                    disabled={ocupado || !seleccionCobroCompleta}
                    onClick={agregarCobro}
                  >
                    <Plus className="size-4 shrink-0" aria-hidden />
                    Agregar
                  </Button>
                </div>
                </div>
              ) : null}

              {cobros.length > 0 ? (
                <div
                  className={FACTURA_COBRO_LISTA_CLASS}
                  role="table"
                  aria-label="Cobros y saldo pendiente"
                >
                  {cobros.map((cobro, i) => {
                    const etiquetaFormaPago = etiquetaFormaPagoCobroRegistrado(cobro);
                    const esUltimo = i === cobros.length - 1;
                    return (
                      <div
                        key={cobro.id}
                        role="row"
                        className={cn(
                          COBRO_RESUMEN_FILA_CLASS,
                          esUltimo
                            ? FACTURA_COBRO_RESUMEN_LINEA_GRUESA_CLASS
                            : FACTURA_COBRO_RESUMEN_LINEA_SUAVE_CLASS
                        )}
                      >
                        <span
                          className={FACTURA_COBRO_ETIQUETA_CLASS}
                          title={etiquetaFormaPago}
                        >
                          {etiquetaFormaPago}
                        </span>
                        <span className={FACTURA_COBRO_MONTO_CLASS}>
                          {montoArCentsToDisplayPesoEntero(cobro.montoCents, "$")}
                        </span>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className={cn(
                            TABLE_ROW_ICON_BUTTON_FILLED_BRAND_CLASS,
                            "justify-self-center"
                          )}
                          aria-label="Quitar cobro"
                          disabled={ocupado}
                          onClick={() => quitarCobro(cobro.id)}
                        >
                          <Trash2 className={TABLE_ROW_ACTION_ICON_CLASS} aria-hidden />
                        </Button>
                      </div>
                    );
                  })}
                  <div
                    role="row"
                    className={cn(COBRO_RESUMEN_FILA_CLASS, "font-semibold")}
                  >
                    <span className={FACTURA_COBRO_ETIQUETA_SALDO_CLASS}>
                      SALDO PENDIENTE
                    </span>
                    <span className={TEXT_CENTER_SM_TABULAR_CLASS}>
                      {montoArCentsToDisplayPesoEntero(pendienteCents, "$")}
                    </span>
                    <span aria-hidden className="justify-self-center" />
                  </div>
                </div>
              ) : null}

              {pendienteCents > 0 ? (
                <Button
                  type="button"
                  className="w-full"
                  disabled={ocupado}
                  onClick={() => setPaso("generar")}
                >
                  Continuar Con Saldo Impago
                </Button>
              ) : null}

            </section>
          ) : null}

          {mostrarPasoGenerar ? (
          <section className={FACTURA_COBRO_SECCION_MODAL_CLASS}>
            {comprobante?.cae ? (
              <div className={FACTURA_CAE_BOX_CLASS}>
                <p className={FONT_SEMIBOLD_TABULAR_CLASS}>CAE: {comprobante.cae}</p>
              <p className="tabular-nums">
                  N°: {comprobante.nroComprobante.trim() || ""}
              </p>
              <p>
                Vto. CAE:{" "}
                {comprobante.caeVtoIso
                  ? formatIsoYmdDdMmYyyyArgentina(comprobante.caeVtoIso)
                    : ""}
              </p>
            </div>
          ) : null}
            <div className={GRID_COLS_4_GAP_2_CLASS}>
          <Button
            type="button"
            variant="outline"
                className={BOTON_GENERAR_CLASS}
            disabled={ocupado}
                aria-label="Generar"
                onClick={() => void ejecutar("emitir")}
          >
                {pending === "emitir" ? (
              <Loader2 className={LOADER_H4_SPIN_CLASS} aria-hidden />
            ) : (
                  <span className="text-center text-[0.7rem] font-semibold uppercase leading-tight tracking-wide">
                    GENERAR
                  </span>
            )}
          </Button>
              {ACCIONES_GENERAR.map((accion) => (
          <Button
                  key={accion.id}
            type="button"
            variant="outline"
                  className={BOTON_GENERAR_CLASS}
            disabled={ocupado}
                  aria-label={accion.ariaLabel}
                  onClick={() => void ejecutar(accion.id)}
          >
                  {pending === accion.id ? (
              <Loader2 className={LOADER_H4_SPIN_CLASS} aria-hidden />
            ) : (
                    <span className={FACTURA_PDF_ACCION_ETIQUETA_CLASS}>
                      <span>GENERAR</span>
                      <span>{accion.linea2}</span>
                    </span>
            )}
          </Button>
              ))}
            </div>
            {comprobante?.tipo === "presupuesto" ? (
              <ModalSiNoChoice
                className="w-full"
                label="MOSTRAR FORMAS DE PAGO"
                value={mostrarFormasPago}
                onChange={onMostrarFormasPagoChange}
                disabled={ocupado}
              />
            ) : null}
          </section>
          ) : null}
        </div>
      </AppModal>
    </Dialog>
  );
}
