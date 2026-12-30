"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import {
  asignarNotaCreditoComoCobroAction,
  listarCobrosComprobanteFacturaAction,
  listarVistaCobroNotaCreditoAction,
  registrarCobroComprobanteFacturaAction,
} from "@/actions/factura";
import { listarCatalogoCobroFacturaSiHaySucursal } from "@/lib/catalogoCobroFacturaClient";
import { leerUsuarioSesion } from "@/lib/usuarioSesion";
import FacturaComprobanteDetalleModal from "@/components/facturacion/FacturaComprobanteDetalleModal";
import FacturaFechaAcreditacionCampo from "@/components/facturacion/FacturaFechaAcreditacionCampo";
import SelectorPasosFormaPagoCobro from "@/components/facturacion/SelectorPasosFormaPagoCobro";
import AppModal from "@/components/shared/AppModal";
import ModalMicroLabel from "@/components/shared/ModalMicroLabel";
import MontoArInput from "@/components/shared/MontoArInput";
import { Button } from "@/components/ui/button";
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
import type { CobrosCuotaItem } from "@/lib/cobrosCuotas";
import {
  esCobroNotaCreditoNombre,
  filtrarCuotasCatalogoPorDescPromo,
  filtrarPagosCatalogoPorDescPromo,
  lineasFormaPagoCobro,
  ncPermiteDevolucion,
  type FacturaComprobanteCobroItem,
  type FacturaDescuentoEstado,
  type FacturaNcCobroVista,
} from "@/lib/factura";
import {
  dateToIsoYmdArgentina,
  formatInstanteDdMmYyHhMmArgentina,
  formatIsoYmdDdMmYyyyArgentina,
  parseDdMmYyyyToIsoYmdArgentina,
} from "@/lib/fechaArgentina";
import { fmtCelda, fmtPrecio } from "@/lib/format";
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
import {
  montoArCentsToDisplayPesoEntero,
  montoArCentsToNormalizedString,
  montoArCentsTopePesoEntero,
  montoArNormalizedStringToCents,
} from "@/lib/montoArMask";
import {
  COMPROBANTE_LINK_CLASS,
  FACTURA_COBRO_RESUMEN_LINEA_GRUESA_CLASS,
  FACTURA_COBRO_RESUMEN_LINEA_SUAVE_CLASS,
  FACTURA_COBRO_SECCION_MODAL_CLASS,
  TD_DATOS_DERECHA_CLASS,
  BTN_H9_SHRINK_GAP_2_CLASS,
  CELDA_CENTRO_CLASS,
  CELDA_CENTRO_TABULAR_CLASS,
  CELDA_TABULAR_CLASS,
  CELDA_TEXT_LEFT_CLASS,
  FACTURA_COBRO_ETIQUETA_CLASS,
  FACTURA_COBRO_MONTO_CLASS,
  FACTURA_COBRO_TABLA_SCROLL_CLASS,
  FACTURA_COBRO_TITULO_CLASS,
  FLEX_COL_GAP_3_CLASS,
  FLEX_ITEMS_END_JUSTIFY_CENTER_GAP_2_CLASS,
  LABEL_MONTO_COBRO_CLASS,
  TABLE_W_FULL_FIXED_CENTER_CLASS,
  TABLE_W_FULL_FIXED_CLASS,
  TEXT_CENTER_SM_MUTED_CLASS,
  TEXT_CENTER_SM_TABULAR_CLASS,
  TEXT_SM_MUTED_CLASS,
} from "@/lib/ui-classes";
import { cn } from "@/lib/utils";

const COBRO_RESUMEN_FILA_CLASS =
  "grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] items-center gap-2 py-2";

function etiquetaFormaPagoCobroItem(cobro: FacturaComprobanteCobroItem): string {
  return [
    cobro.pagoNombre,
    cobro.entidadNombre,
    cobro.cuotaEtiqueta,
    cobro.metodoNombre,
    cobro.esCuentaCorriente && cobro.plazoDias != null
      ? `${cobro.plazoDias} DÍAS`
      : null,
  ]
    .filter((parte): parte is string => Boolean(parte?.trim()))
    .join(" · ");
}

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  comprobanteId: string | null;
  nroComprobante: string;
  /** NC: ver imputaciones y asignarla como pago de una venta. */
  esNotaCredito?: boolean;
  /** Solo el detalle: sin agregar cobros, asignar ni devolver NC (p. ej. Cx Fin Cobros). */
  soloLectura?: boolean;
  /** Tras registrar un cobro, una devolución o asignar una NC. */
  onActualizado?: () => void;
};

export default function FacturaComprobanteCobrosModal({
  open,
  onOpenChange,
  comprobanteId,
  nroComprobante,
  esNotaCredito = false,
  soloLectura = false,
  onActualizado,
}: Props) {
  const router = useRouter();
  const [items, setItems] = useState<FacturaComprobanteCobroItem[]>([]);
  const [saldoPendiente, setSaldoPendiente] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [pagos, setPagos] = useState<FinAnaCosFinaPagoItem[]>([]);
  const [descuento, setDescuento] = useState<FacturaDescuentoEstado | null>(null);
  const [cuotas, setCuotas] = useState<CobrosCuotaItem[]>([]);
  const [pagoId, setPagoId] = useState("");
  const [entidadId, setEntidadId] = useState("");
  const [cuotaId, setCuotaId] = useState("");
  const [metodoId, setMetodoId] = useState("");
  const [pasoSelector, setPasoSelector] = useState<PasoFormaPagoId>("forma");
  const [fechaAcreditacionDdMmYyyy, setFechaAcreditacionDdMmYyyy] = useState("");
  const [montoNorm, setMontoNorm] = useState("");
  const hiddenFechaAcreditacionRef = useRef<HTMLInputElement>(null);
  const [vistaNc, setVistaNc] = useState<FacturaNcCobroVista | null>(null);
  const [asignandoVentaId, setAsignandoVentaId] = useState<string | null>(null);
  const [previewComprobanteId, setPreviewComprobanteId] = useState<string | null>(
    null
  );

  const haySaldo = saldoPendiente != null && saldoPendiente > 0;
  const puedeAgregarCobro = haySaldo && !soloLectura;
  const puedeDevolverNc = !soloLectura && vistaNc != null && ncPermiteDevolucion(vistaNc);
  const pagosDisponibles = useMemo(
    () => filtrarPagosCatalogoPorDescPromo(pagos, esNotaCredito ? null : descuento),
    [pagos, descuento, esNotaCredito]
  );
  const pagoSel = useMemo(
    () => pagosDisponibles.find((p) => p.id === pagoId) ?? null,
    [pagosDisponibles, pagoId]
  );
  const filtrarCuotasCobro = useCallback<FiltrarCuotasCobro>(
    (lista, id) =>
      filtrarCuotasCatalogoPorDescPromo(lista, id, esNotaCredito ? null : descuento),
    [descuento, esNotaCredito]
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
  const historialNc = useMemo(() => {
    const asign = (vistaNc?.asignaciones ?? []).map((fila) => ({
      kind: "asig" as const,
      id: fila.id,
      createdAtIso: fila.createdAtIso,
      montoCents: fila.montoCents,
      personalNombre: fila.personalNombre,
      comprobanteId: fila.comprobanteId,
      comprobanteNro: fila.comprobanteNro,
    }));
    const devs = (vistaNc?.devoluciones ?? []).map((fila) => ({
      kind: "dev" as const,
      id: fila.id,
      createdAtIso: fila.createdAtIso,
      montoCents: fila.montoCents,
      personalNombre: fila.personalNombre,
      cobro: fila,
    }));
    return [...asign, ...devs].sort((a, b) =>
      a.createdAtIso < b.createdAtIso ? 1 : a.createdAtIso > b.createdAtIso ? -1 : 0
    );
  }, [vistaNc]);

  const resetFormulario = useCallback((pendiente: number | null) => {
    setPagoId("");
    setEntidadId("");
    setCuotaId("");
    setMetodoId("");
    setPasoSelector("forma");
    setFechaAcreditacionDdMmYyyy("");
    setMontoNorm(
      pendiente != null && pendiente > 0
        ? montoArCentsToNormalizedString(
            montoArCentsTopePesoEntero(Math.round(pendiente * 100))
          )
        : ""
    );
  }, []);

  const cargarCobros = useCallback(
    async (id: string) => {
      const res = await listarCobrosComprobanteFacturaAction({ id });
      if (!res.ok) {
        toast.error(res.error);
        setItems([]);
        setSaldoPendiente(null);
        setDescuento(null);
        return;
      }
      setItems(res.data.items);
      setSaldoPendiente(res.data.saldoPendiente);
      setDescuento(res.data.descuento);
      resetFormulario(res.data.saldoPendiente);
    },
    [resetFormulario]
  );

  useEffect(() => {
    if (!open || !comprobanteId || esNotaCredito) return;
    const id = comprobanteId;
    let cancelled = false;
    queueMicrotask(() => {
      setLoading(true);
    });
    void listarCobrosComprobanteFacturaAction({ id }).then((res) => {
      if (cancelled) return;
      setLoading(false);
      if (!res.ok) {
        toast.error(res.error);
        setItems([]);
        setSaldoPendiente(null);
        setDescuento(null);
        return;
      }
      setItems(res.data.items);
      setSaldoPendiente(res.data.saldoPendiente);
      setDescuento(res.data.descuento);
      resetFormulario(res.data.saldoPendiente);
    });
    return () => {
      cancelled = true;
    };
  }, [open, comprobanteId, esNotaCredito, resetFormulario]);

  const cargarVistaNc = useCallback(async (id: string) => {
    const res = await listarVistaCobroNotaCreditoAction({ id });
    if (!res.ok) {
      toast.error(res.error);
      setVistaNc(null);
      return;
    }
    setVistaNc(res.data);
    resetFormulario(
      ncPermiteDevolucion(res.data) ? res.data.saldoDisponible : null
    );
  }, [resetFormulario]);

  useEffect(() => {
    if (!open || !comprobanteId || !esNotaCredito) return;
    const id = comprobanteId;
    let cancelled = false;
    queueMicrotask(() => setLoading(true));
    void listarVistaCobroNotaCreditoAction({ id }).then((res) => {
      if (cancelled) return;
      setLoading(false);
      if (!res.ok) {
        toast.error(res.error);
        setVistaNc(null);
        return;
      }
      setVistaNc(res.data);
      resetFormulario(
        ncPermiteDevolucion(res.data) ? res.data.saldoDisponible : null
      );
    });
    return () => {
      cancelled = true;
    };
  }, [open, comprobanteId, esNotaCredito, resetFormulario]);

  async function asignarNc(ventaId: string) {
    if (!comprobanteId || !ventaId) {
      toast.error("Elegí el comprobante.");
      return;
    }
    setAsignandoVentaId(ventaId);
    const res = await asignarNotaCreditoComoCobroAction({
      notaCreditoId: comprobanteId,
      ventaId,
    });
    setAsignandoVentaId(null);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    toast.success("Nota de crédito asignada como pago.");
    await cargarVistaNc(comprobanteId);
    router.refresh();
    onActualizado?.();
  }

  useEffect(() => {
    if (!open) return;
    const cargarCatalogo =
      (!esNotaCredito && !soloLectura && haySaldo) ||
      (esNotaCredito && puedeDevolverNc);
    if (!cargarCatalogo) return;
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
        esNotaCredito ? null : descuento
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
            filtrarCuotasCatalogoPorDescPromo(opciones, id, esNotaCredito ? null : descuento)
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
  }, [open, haySaldo, saldoPendiente, soloLectura, esNotaCredito, puedeDevolverNc, descuento]);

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

  async function persistirCobro() {
    if (!comprobanteId) return;
    if (esNotaCredito && (vistaNc == null || !ncPermiteDevolucion(vistaNc))) {
      toast.error(
        "La devolución solo aplica si no quedan ventas para imputar y hay saldo disponible."
      );
      return;
    }
    const errorSeleccion = errorSeleccionFormaPago(
      pagoSel,
      { pagoId, opcionEntidadId: entidadId, cuotaId, metodoId },
      cuotas,
      filtrarCuotasCobro
    );
    if (errorSeleccion || !pagoSel) {
      toast.error(errorSeleccion ?? "Seleccioná una forma de pago.");
      return;
    }
    if (pagoSel.fechaAcreditacionVariable && !fechaAcreditacionIso) {
      toast.error("Ingresá la fecha de acreditación.");
      return;
    }
    const montoCents = montoArNormalizedStringToCents(montoNorm);
    if (montoCents <= 0) {
      toast.error("Ingresá un monto a pagar.");
      return;
    }
    const saldoLimite = esNotaCredito
      ? vistaNc != null && ncPermiteDevolucion(vistaNc)
        ? vistaNc.saldoDisponible
        : 0
      : (saldoPendiente ?? 0);
    if (montoCents > montoArCentsTopePesoEntero(Math.round(saldoLimite * 100))) {
      toast.error(
        esNotaCredito
          ? "El monto no puede ser mayor al saldo disponible."
          : "El monto no puede ser mayor al saldo pendiente."
      );
      return;
    }
    const opcion = opcionEntidadCobroPorId(pagoSel, entidadId);
    const entidadNombre = opcion?.entidadNombre ?? "";
    const cuota = cuotas.find((c) => c.id === cuotaId);
    setGuardando(true);
    const res = await registrarCobroComprobanteFacturaAction({
      id: comprobanteId,
      pagoNombre: pagoSel.nombre,
      entidadNombre,
      alias: opcion?.alias ?? "",
      cuotaEtiqueta: cuota?.cuotas ?? null,
      metodoNombre: nombreMetodoCobro(pagoSel, cuotaId, metodoId),
      fechaAcreditacionIso: pagoSel.fechaAcreditacionVariable
        ? fechaAcreditacionIso
        : undefined,
      montoCents,
    });
    setGuardando(false);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    toast.success(esNotaCredito ? "Devolución registrada." : "Cobro registrado.");
    onActualizado?.();
    if (esNotaCredito) {
      await cargarVistaNc(comprobanteId);
    } else {
      await cargarCobros(comprobanteId);
    }
    router.refresh();
  }

  return (
    <>
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) setPreviewComprobanteId(null);
        onOpenChange(next);
      }}
    >
      <AppModal
        size="xl"
        padding="sm"
        title={`COBROS ${nroComprobante}`.trim()}
        actions={
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cerrar
          </Button>
        }
      >
        {loading ? (
          <p className={TEXT_SM_MUTED_CLASS}>Cargando…</p>
        ) : esNotaCredito ? (
          <section className={FACTURA_COBRO_SECCION_MODAL_CLASS}>
            <p className={cn("shrink-0", FACTURA_COBRO_TITULO_CLASS)}>
              SALDO DISPONIBLE:{" "}
              {montoArCentsToDisplayPesoEntero(
                Math.round((vistaNc?.saldoDisponible ?? 0) * 100),
                "$"
              )}
            </p>
            <div className={FACTURA_COBRO_TABLA_SCROLL_CLASS}>
              <Table className={TABLE_W_FULL_FIXED_CLASS}>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[7.5rem]">FECHA</TableHead>
                    <TableHead>COMPROBANTE</TableHead>
                    <TableHead className="w-[6.5rem] text-right">MONTO</TableHead>
                    <TableHead className="w-[8rem]">PERSONAL</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {historialNc.length === 0 ? (
                    <EmptyTableRow
                      colSpan={4}
                      message="Esta nota de crédito no está asignada como pago."
                    />
                  ) : (
                    historialNc.map((fila) => {
                      const detalleDev =
                        fila.kind === "dev" ? lineasFormaPagoCobro(fila.cobro) : null;
                      return (
                        <TableRow key={fila.id}>
                          <TableCell className={CELDA_TABULAR_CLASS}>
                            {formatInstanteDdMmYyHhMmArgentina(new Date(fila.createdAtIso))}
                          </TableCell>
                          <TableCell className={CELDA_TABULAR_CLASS}>
                            {fila.kind === "asig" ? (
                              <Button
                                type="button"
                                variant="link"
                                aria-label={`Ver ${fila.comprobanteNro}`}
                                className={COMPROBANTE_LINK_CLASS}
                                onClick={() => setPreviewComprobanteId(fila.comprobanteId)}
                              >
                                {fila.comprobanteNro}
                              </Button>
                            ) : (
                              <span className="flex flex-col gap-0.5 text-left">
                                <span>DEVOLUCIÓN · {detalleDev?.linea1}</span>
                                {detalleDev?.linea2 ? (
                                  <span className="font-normal">{detalleDev.linea2}</span>
                                ) : null}
                              </span>
                            )}
                          </TableCell>
                          <TableCell className={TD_DATOS_DERECHA_CLASS}>
                            {montoArCentsToDisplayPesoEntero(fila.montoCents, "$")}
                          </TableCell>
                          <TableCell className={CELDA_TEXT_LEFT_CLASS}>
                            {fmtCelda(fila.personalNombre)}
                          </TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </div>
            {!soloLectura &&
            (vistaNc?.saldoDisponible ?? 0) > 0 &&
            (vistaNc?.ventas.length ?? 0) > 0 ? (
              <div className={FACTURA_COBRO_TABLA_SCROLL_CLASS}>
                <Table className={TABLE_W_FULL_FIXED_CENTER_CLASS}>
                  <colgroup>
                    <col className="w-[22%]" />
                    <col className="w-[34%]" />
                    <col className="w-[22%]" />
                    <col className="w-[22%]" />
                  </colgroup>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-center">FECHA</TableHead>
                      <TableHead className="text-center">COMPROBANTE</TableHead>
                      <TableHead className="text-center">SALDO</TableHead>
                      <TableHead className="text-center">ASIGNAR</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {vistaNc?.ventas.map((venta) => (
                      <TableRow key={venta.id}>
                        <TableCell className={CELDA_CENTRO_TABULAR_CLASS}>
                          {formatIsoYmdDdMmYyyyArgentina(venta.fechaIso)}
                        </TableCell>
                        <TableCell className={CELDA_CENTRO_TABULAR_CLASS}>
                          <Button
                            type="button"
                            variant="link"
                            aria-label={`Ver ${venta.nroComprobante}`}
                            className={COMPROBANTE_LINK_CLASS}
                            onClick={() => setPreviewComprobanteId(venta.id)}
                          >
                            {venta.nroComprobante}
                          </Button>
                        </TableCell>
                        <TableCell className={CELDA_CENTRO_TABULAR_CLASS}>
                          ${fmtPrecio(venta.saldoPendiente)}
                        </TableCell>
                        <TableCell className={CELDA_CENTRO_CLASS}>
                          <Button
                            type="button"
                            size="sm"
                            aria-label={`Asignar a ${venta.nroComprobante}`}
                            disabled={asignandoVentaId != null}
                            onClick={() => void asignarNc(venta.id)}
                          >
                            Asignar
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            ) : null}
            {puedeDevolverNc ? (
              <div className="flex shrink-0 flex-col gap-3">
                <p className={cn("shrink-0", FACTURA_COBRO_TITULO_CLASS)}>
                  DEVOLUCIÓN:{" "}
                  {montoArCentsToDisplayPesoEntero(
                    Math.round((vistaNc?.saldoDisponible ?? 0) * 100),
                    "$"
                  )}
                </p>
                {pagosDisponibles.length === 0 ? (
                  <p className={TEXT_CENTER_SM_MUTED_CLASS}>
                    No hay formas de pago cargadas.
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
                    disabled={guardando}
                    etiquetaForma="Forma de devolución"
                  />
                )}
                <div className={FLEX_ITEMS_END_JUSTIFY_CENTER_GAP_2_CLASS}>
                  <label className={LABEL_MONTO_COBRO_CLASS}>
                    <ModalMicroLabel>MONTO</ModalMicroLabel>
                    <MontoArInput
                      valueNormalized={montoNorm}
                      onValueNormalizedChange={setMontoNorm}
                      soloPesosEnteros
                      disabled={guardando}
                      aria-label="Monto a devolver"
                    />
                  </label>
                  {pagoSel?.fechaAcreditacionVariable ? (
                    <FacturaFechaAcreditacionCampo
                      value={fechaAcreditacionDdMmYyyy}
                      onValueChange={setFechaAcreditacionDdMmYyyy}
                      disabled={guardando}
                      hiddenInputRef={hiddenFechaAcreditacionRef}
                      pickerIso={fechaAcreditacionIsoParaPicker}
                    />
                  ) : null}
                  <Button
                    type="button"
                    className={BTN_H9_SHRINK_GAP_2_CLASS}
                    disabled={guardando || !seleccionCobroCompleta}
                    onClick={() => void persistirCobro()}
                  >
                    <Plus className="size-4 shrink-0" aria-hidden />
                    Agregar
                  </Button>
                </div>
              </div>
            ) : null}
          </section>
        ) : (
          <section className={FACTURA_COBRO_SECCION_MODAL_CLASS}>
            <p className={FACTURA_COBRO_TITULO_CLASS}>
              SALDO PENDIENTE:{" "}
              {montoArCentsToDisplayPesoEntero(
                Math.round((saldoPendiente ?? 0) * 100),
                "$"
              )}
            </p>
            {puedeAgregarCobro ? (
              <div className={FLEX_COL_GAP_3_CLASS}>
                {pagosDisponibles.length === 0 ? (
                  <p className={TEXT_CENTER_SM_MUTED_CLASS}>
                    {descuento
                      ? "Este descuento no admite las formas de pago de la sucursal."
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
                    disabled={guardando}
                  />
                )}
                <div className={FLEX_ITEMS_END_JUSTIFY_CENTER_GAP_2_CLASS}>
                  <label className={LABEL_MONTO_COBRO_CLASS}>
                    <ModalMicroLabel>MONTO</ModalMicroLabel>
                    <MontoArInput
                      valueNormalized={montoNorm}
                      onValueNormalizedChange={setMontoNorm}
                      soloPesosEnteros
                      disabled={guardando}
                      aria-label="Monto a pagar"
                    />
                  </label>
                  {pagoSel?.fechaAcreditacionVariable ? (
                    <FacturaFechaAcreditacionCampo
                      value={fechaAcreditacionDdMmYyyy}
                      onValueChange={setFechaAcreditacionDdMmYyyy}
                      disabled={guardando}
                      hiddenInputRef={hiddenFechaAcreditacionRef}
                      pickerIso={fechaAcreditacionIsoParaPicker}
                    />
                  ) : null}
                  <Button
                    type="button"
                    className={BTN_H9_SHRINK_GAP_2_CLASS}
                    disabled={guardando || !seleccionCobroCompleta}
                    onClick={() => void persistirCobro()}
                  >
                    <Plus className="size-4 shrink-0" aria-hidden />
                    Agregar
                  </Button>
                </div>
              </div>
            ) : null}
            {items.length > 0 ? (
              <div
                className="mx-auto flex w-full max-w-md flex-col px-4"
                role="table"
                aria-label="Cobros y saldo pendiente"
              >
                {items.map((cobro, i) => {
                  const etiquetaFormaPago = etiquetaFormaPagoCobroItem(cobro);
                  const previewNcId = esCobroNotaCreditoNombre(cobro.pagoNombre)
                    ? cobro.notaCreditoId
                    : null;
                  const esUltimo = i === items.length - 1;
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
                      {previewNcId ? (
                        <Button
                          type="button"
                          variant="link"
                          aria-label={`Ver ${cobro.entidadNombre.trim()}`}
                          className={cn(
                            COMPROBANTE_LINK_CLASS,
                            "min-w-0 justify-center truncate text-center text-sm font-medium uppercase"
                          )}
                          title={etiquetaFormaPago}
                          onClick={() => setPreviewComprobanteId(previewNcId)}
                        >
                          {etiquetaFormaPago}
                        </Button>
                      ) : (
                        <span
                          className={FACTURA_COBRO_ETIQUETA_CLASS}
                          title={etiquetaFormaPago}
                        >
                          {etiquetaFormaPago}
                        </span>
                      )}
                      <span className={FACTURA_COBRO_MONTO_CLASS}>
                        {montoArCentsToDisplayPesoEntero(cobro.montoCents, "$")}
                      </span>
                    </div>
                  );
                })}
                <div
                  role="row"
                  className={cn(COBRO_RESUMEN_FILA_CLASS, "font-semibold")}
                >
                  <span className="min-w-0 truncate text-center text-sm uppercase">
                    SALDO PENDIENTE
                  </span>
                  <span className={TEXT_CENTER_SM_TABULAR_CLASS}>
                    {montoArCentsToDisplayPesoEntero(
                      Math.round((saldoPendiente ?? 0) * 100),
                      "$"
                    )}
                  </span>
                </div>
              </div>
            ) : null}
          </section>
        )}
      </AppModal>
    </Dialog>
    <FacturaComprobanteDetalleModal
      open={previewComprobanteId != null}
      onOpenChange={(next) => {
        if (!next) setPreviewComprobanteId(null);
      }}
      comprobanteId={previewComprobanteId}
    />
    </>
  );
}
