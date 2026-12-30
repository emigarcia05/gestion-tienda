"use client";

import { useEffect, useMemo, useState } from "react";
import { Landmark, ReceiptText } from "lucide-react";
import { toast } from "sonner";
import {
  listarCajasPagoProveedorAction,
  listarComprobantesCompraPendientesPagoAction,
  registrarNotaCreditoBonificacionAction,
  registrarPagoCuentaCorrienteProveedoresAction,
} from "@/actions/controlComprobantes";
import { emitirEcheqPagoProveedorAction } from "@/actions/tesoreriaChequesEmitidos";
import { leerUsuarioSesion } from "@/lib/usuarioSesion";
import { SELECT_TRIGGER_FILTER_CLASS } from "@/components/FilterBar";
import AppModal from "@/components/shared/AppModal";
import ModalMicroLabel from "@/components/shared/ModalMicroLabel";
import ModalSiNoChoice from "@/components/shared/ModalSiNoChoice";
import MontoArInput from "@/components/shared/MontoArInput";
import NumeroComprobanteBloquesInput from "@/components/shared/NumeroComprobanteBloquesInput";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  EmptyTableRow,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { imputarPagoFifoVentas, type FacturaVentaPendientePago } from "@/lib/factura";
import {
  dateToIsoYmdArgentina,
  formatIsoYmdDdMmYyyyArgentina,
} from "@/lib/fechaArgentina";
import { fmtCelda, fmtPrecio } from "@/lib/format";
import { montoArNormalizedStringToCents } from "@/lib/montoArMask";
import {
  BOTON_FORMA_PAGO_ETIQUETA_CLASS,
  CELDA_CENTRO_CLASS,
  CELDA_CENTRO_TABULAR_CLASS,
  CHECKBOX_H4_ACCENT_PRIMARY_CLASS,
  FACTURA_COBRO_TABLA_SCROLL_CLASS,
  FLEX_COL_ITEMS_CENTER_GAP_1_CLASS,
  FLEX_JUSTIFY_CENTER_CLASS,
  FLEX_MIN_H_0_COL_GAP_3_CLASS,
  FLEX_MIN_W_0_COL_GAP_1_CLASS,
  FLEX_WRAP_JUSTIFY_CENTER_GAP_2_CLASS,
  INPUT_FILTRO_TABULAR_CLASS,
  INPUT_FILTRO_W_FULL_CLASS,
  LABEL_MONTO_COBRO_CLASS,
  TABLE_W_FULL_FIXED_CENTER_CLASS,
  TEXT_CENTER_SM_MUTED_CLASS,
  TEXT_SM_MUTED_CLASS,
  TEXT_XS_DESTRUCTIVE_CLASS,
} from "@/lib/ui-classes";
import {
  formatearNumeroComprobanteCompra,
  numeroComprobanteCompraCompleto,
} from "@/lib/numeroComprobanteCompra";
import { cn } from "@/lib/utils";
import type { CajaPagoProveedorOpcion } from "@/services/controlComprobantes.service";

const VACIO = "none";
type ModoImputacion = "fifo" | "seleccion";
const OPCIONES_MODO_IMPUTACION: ReadonlyArray<{ value: ModoImputacion; label: string }> = [
  { value: "fifo", label: "PAGAR DESDE MÁS ANTIGUO" },
  { value: "seleccion", label: "PAGAR COMPROBANTES SELECCIONADOS" },
];
/** Opción fija junto a las cajas: NC del proveedor por bonificación (sin stock ni tesorería). */
const ORIGEN_NOTA_CREDITO = "__nota_credito__";
const BOTON_CAJA_PAGO_CLASS =
  "h-auto min-h-16 w-[9rem] shrink-0 flex-col gap-1 whitespace-normal border border-primary px-2 py-1.5";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** `proveedores.id_proveedor_dux` del proveedor filtrado en Comp. Compras. */
  idProveedorDux: string;
  proveedorNombre: string;
  onRegistrado: () => void;
};

export default function PagoCuentaCorrienteProveedoresModal({
  open,
  onOpenChange,
  idProveedorDux,
  proveedorNombre,
  onRegistrado,
}: Props) {
  const [loading, setLoading] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [comprobantes, setComprobantes] = useState<FacturaVentaPendientePago[]>([]);
  const [cajas, setCajas] = useState<CajaPagoProveedorOpcion[]>([]);
  const [cajaId, setCajaId] = useState("");
  const [generarEcheq, setGenerarEcheq] = useState(false);
  const [montoNorm, setMontoNorm] = useState("");
  const [fechaEmision, setFechaEmision] = useState("");
  const [fechaPago, setFechaPago] = useState("");
  const [numeroEcheq, setNumeroEcheq] = useState("");
  const [ncPuntoVenta, setNcPuntoVenta] = useState("");
  const [ncNumero, setNcNumero] = useState("");
  const [ncFecha, setNcFecha] = useState("");
  const [ncComprobanteId, setNcComprobanteId] = useState("");
  const [modoImputacion, setModoImputacion] = useState<ModoImputacion>("fifo");
  const [seleccionIds, setSeleccionIds] = useState<ReadonlySet<string>>(new Set());

  /** `cajaId` también puede valer `ORIGEN_NOTA_CREDITO`. */
  const esNotaCredito = cajaId === ORIGEN_NOTA_CREDITO;
  const cajaSel = cajas.find((c) => c.id === cajaId) ?? null;
  const esEcheq = cajaSel != null && cajaSel.emiteCheque && generarEcheq;
  const montoCents = montoArNormalizedStringToCents(montoNorm);
  const montoPesos = montoCents / 100;
  /** El eCheq se debita en FECHA PAGO: no se limita al disponible de hoy. */
  const superaDisponible =
    cajaSel != null && !esEcheq && montoPesos > cajaSel.montoDisponible;
  const ncComprobante = comprobantes.find((c) => c.id === ncComprobanteId) ?? null;
  const superaSaldoNc = ncComprobante != null && montoPesos > ncComprobante.saldoPendiente;
  /** La NC elige su comprobante en el Select: no usa la selección de la tabla. */
  const porSeleccion = modoImputacion === "seleccion" && !esNotaCredito;
  const filas = useMemo(() => {
    if (esNotaCredito) {
      return comprobantes.map((c) => ({
        ...c,
        asignado: c.id === ncComprobanteId ? Math.min(montoPesos, c.saldoPendiente) : 0,
      }));
    }
    if (!porSeleccion) return imputarPagoFifoVentas(comprobantes, montoPesos);
    const asignados = new Map(
      imputarPagoFifoVentas(
        comprobantes.filter((c) => seleccionIds.has(c.id)),
        montoPesos
      ).map((f) => [f.id, f.asignado])
    );
    return comprobantes.map((c) => ({ ...c, asignado: asignados.get(c.id) ?? 0 }));
  }, [comprobantes, montoPesos, esNotaCredito, ncComprobanteId, porSeleccion, seleccionIds]);
  const totalSeleccionado = comprobantes
    .filter((c) => seleccionIds.has(c.id))
    .reduce((acc, c) => acc + c.saldoPendiente, 0);
  const origenElegido = cajaSel != null || esNotaCredito;

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    const hoy = dateToIsoYmdArgentina(new Date());
    queueMicrotask(() => {
      setLoading(true);
      setCajaId("");
      setGenerarEcheq(false);
      setMontoNorm("");
      setFechaEmision(hoy);
      setFechaPago("");
      setNumeroEcheq("");
      setNcPuntoVenta("");
      setNcNumero("");
      setNcFecha(hoy);
      setNcComprobanteId("");
      setModoImputacion("fifo");
      setSeleccionIds(new Set());
    });
    void Promise.all([
      listarComprobantesCompraPendientesPagoAction({ idProveedorDux }),
      listarCajasPagoProveedorAction(),
    ]).then(([compRes, cajasRes]) => {
      if (cancelled) return;
      setLoading(false);
      if (!compRes.ok) {
        toast.error(compRes.error);
        setComprobantes([]);
      } else {
        setComprobantes(compRes.data.comprobantes);
      }
      if (!cajasRes.ok) {
        toast.error(cajasRes.error);
        setCajas([]);
      } else {
        setCajas(cajasRes.data);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [open, idProveedorDux]);

  function seleccionarCaja(caja: CajaPagoProveedorOpcion) {
    setCajaId(caja.id);
    setGenerarEcheq(caja.emiteCheque && caja.montoDisponible <= 0);
  }

  function finalizarOk(mensaje: string) {
    toast.success(mensaje);
    onOpenChange(false);
    onRegistrado();
  }

  function cambiarModoImputacion(modo: ModoImputacion) {
    setModoImputacion(modo);
    setSeleccionIds(new Set());
    setMontoNorm("");
  }

  /** Tildar suma el saldo del comprobante al MONTO (se puede bajar a mano: imputa FIFO entre los tildados). */
  function toggleSeleccion(id: string) {
    const next = new Set(seleccionIds);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSeleccionIds(next);
    const total = comprobantes
      .filter((c) => next.has(c.id))
      .reduce((acc, c) => acc + c.saldoPendiente, 0);
    setMontoNorm(total > 0 ? total.toFixed(2) : "");
  }

  function seleccionarComprobanteNc(id: string) {
    setNcComprobanteId(id);
    const comp = comprobantes.find((c) => c.id === id);
    setMontoNorm(comp ? comp.saldoPendiente.toFixed(2) : "");
  }

  async function confirmarNotaCredito() {
    if (!numeroComprobanteCompraCompleto(ncPuntoVenta, ncNumero)) {
      toast.error("Ingresá el N° de la nota de crédito.");
      return;
    }
    if (!ncFecha) {
      toast.error("Ingresá la fecha de la nota de crédito.");
      return;
    }
    if (!ncComprobante) {
      toast.error("Seleccioná el comprobante que cancela.");
      return;
    }
    if (superaSaldoNc) {
      toast.error("El monto supera el saldo del comprobante.");
      return;
    }
    setGuardando(true);
    const res = await registrarNotaCreditoBonificacionAction({
      idProveedorDux,
      comprobanteId: ncComprobante.id,
      numero: formatearNumeroComprobanteCompra(ncPuntoVenta, ncNumero),
      fecha: ncFecha,
      montoCents,
    });
    setGuardando(false);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    finalizarOk("Nota de crédito registrada.");
  }

  async function confirmar() {
    if (montoCents <= 0) {
      toast.error("Ingresá un monto.");
      return;
    }
    if (esNotaCredito) {
      await confirmarNotaCredito();
      return;
    }
    if (!cajaSel) {
      toast.error("Seleccioná la caja de la que sale el pago.");
      return;
    }
    if (porSeleccion && seleccionIds.size === 0) {
      toast.error("Tildá al menos un comprobante.");
      return;
    }
    const comprobanteIds = porSeleccion ? [...seleccionIds] : undefined;
    if (esEcheq) {
      if (!fechaEmision || !fechaPago) {
        toast.error("Completá la fecha de emisión y la fecha de pago.");
        return;
      }
      if (fechaPago < fechaEmision) {
        toast.error("La fecha de pago no puede ser anterior a la de emisión.");
        return;
      }
      setGuardando(true);
      const res = await emitirEcheqPagoProveedorAction({
        idProveedorDux,
        comprobanteIds,
        cajaId: cajaSel.id,
        montoCents,
        fechaEmision,
        fechaPago,
        numero: numeroEcheq,
      });
      setGuardando(false);
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      finalizarOk("eCheq emitido y aplicado a la cuenta corriente.");
      return;
    }
    if (superaDisponible) {
      toast.error("El monto supera el disponible de la caja.");
      return;
    }
    const usuario = leerUsuarioSesion();
    if (!usuario) {
      toast.error("Elegí un usuario en el menú de sesión.");
      return;
    }
    setGuardando(true);
    const res = await registrarPagoCuentaCorrienteProveedoresAction({
      idProveedorDux,
      comprobanteIds,
      cajaId: cajaSel.id,
      montoCents,
      personalId: usuario.idPersonal,
    });
    setGuardando(false);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    finalizarOk("Pago de cuenta corriente registrado.");
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <AppModal
        size="lg"
        padding="sm"
        className="max-w-[64.8rem]"
        title={`PAGO CUENTA CORRIENTE — ${proveedorNombre}`}
        actions={
          <>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cerrar
            </Button>
            <Button
              type="button"
              disabled={
                guardando ||
                loading ||
                montoCents <= 0 ||
                !origenElegido ||
                superaDisponible ||
                superaSaldoNc ||
                (porSeleccion && seleccionIds.size === 0)
              }
              onClick={() => void confirmar()}
            >
              Confirmar
            </Button>
          </>
        }
      >
        {loading ? (
          <p className={TEXT_SM_MUTED_CLASS}>Cargando…</p>
        ) : (
          <div className={FLEX_MIN_H_0_COL_GAP_3_CLASS}>
            <div className={FLEX_JUSTIFY_CENTER_CLASS}>
              <Select
                value={modoImputacion}
                onValueChange={(v) => {
                  const opcion = OPCIONES_MODO_IMPUTACION.find((o) => o.value === v);
                  if (opcion) cambiarModoImputacion(opcion.value);
                }}
                disabled={guardando || esNotaCredito}
              >
                <SelectTrigger
                  className={cn(SELECT_TRIGGER_FILTER_CLASS, "w-[18rem]")}
                  aria-label="Forma de imputar el pago"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent
                  position="popper"
                  side="bottom"
                  align="start"
                  className="select-content-filtro"
                >
                  {OPCIONES_MODO_IMPUTACION.map((o) => (
                    <SelectItem key={o.value} value={o.value}>
                      {o.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div
              role="radiogroup"
              aria-label="Origen del pago"
              className={FLEX_WRAP_JUSTIFY_CENTER_GAP_2_CLASS}
            >
                {cajas.map((caja) => {
                  const seleccionado = caja.id === cajaId;
                  return (
                    <Button
                      key={caja.id}
                      type="button"
                      role="radio"
                      aria-checked={seleccionado}
                      variant={seleccionado ? "default" : "outline"}
                      disabled={guardando}
                      className={BOTON_CAJA_PAGO_CLASS}
                      title={caja.etiqueta}
                      onClick={() => seleccionarCaja(caja)}
                    >
                      <Landmark className="size-5 shrink-0" aria-hidden />
                      <span className={BOTON_FORMA_PAGO_ETIQUETA_CLASS}>
                        {caja.etiqueta}
                      </span>
                      <span className="text-[0.65rem] tabular-nums">
                        ${fmtPrecio(caja.montoDisponible)}
                      </span>
                    </Button>
                  );
                })}
              <Button
                type="button"
                role="radio"
                aria-checked={esNotaCredito}
                variant={esNotaCredito ? "default" : "outline"}
                disabled={guardando || comprobantes.length === 0}
                className={BOTON_CAJA_PAGO_CLASS}
                title="Bonificación comercial del proveedor: cancela saldo sin stock ni tesorería"
                onClick={() => {
                  setCajaId(ORIGEN_NOTA_CREDITO);
                  setGenerarEcheq(false);
                  seleccionarComprobanteNc(ncComprobanteId);
                }}
              >
                <ReceiptText className="size-5 shrink-0" aria-hidden />
                <span className={BOTON_FORMA_PAGO_ETIQUETA_CLASS}>
                  NOTA CRÉDITO
                </span>
              </Button>
            </div>
            {cajas.length === 0 ? (
              <p className={TEXT_CENTER_SM_MUTED_CLASS}>
                No hay cajas de tesorería con saldo disponible ni que emitan cheque.
              </p>
            ) : null}
            {esNotaCredito ? (
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                <label className={FLEX_MIN_W_0_COL_GAP_1_CLASS}>
                  <ModalMicroLabel>N° NOTA CRÉDITO</ModalMicroLabel>
                  <NumeroComprobanteBloquesInput
                    puntoVenta={ncPuntoVenta}
                    numero={ncNumero}
                    onPuntoVentaChange={setNcPuntoVenta}
                    onNumeroChange={setNcNumero}
                    disabled={guardando}
                  />
                </label>
                <label className={FLEX_MIN_W_0_COL_GAP_1_CLASS}>
                  <ModalMicroLabel>FECHA</ModalMicroLabel>
                  <Input
                    type="date"
                    value={ncFecha}
                    onChange={(e) => setNcFecha(e.target.value)}
                    disabled={guardando}
                    className={INPUT_FILTRO_TABULAR_CLASS}
                  />
                </label>
                <label className={FLEX_MIN_W_0_COL_GAP_1_CLASS}>
                  <ModalMicroLabel>COMPROBANTE</ModalMicroLabel>
                  <Select
                    value={ncComprobanteId || VACIO}
                    onValueChange={(value) => seleccionarComprobanteNc(value === VACIO ? "" : value)}
                    disabled={guardando}
                  >
                    <SelectTrigger className={INPUT_FILTRO_W_FULL_CLASS}>
                      <SelectValue placeholder="COMPROBANTE" />
                    </SelectTrigger>
                    <SelectContent
                      position="popper"
                      side="bottom"
                      align="start"
                      className="select-content-filtro"
                    >
                      <SelectItem value={VACIO}>COMPROBANTE</SelectItem>
                      {comprobantes.map((c) => (
                        <SelectItem key={c.id} value={c.id}>
                          {c.nroComprobante} — ${fmtPrecio(c.saldoPendiente)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </label>
                <label className={FLEX_MIN_W_0_COL_GAP_1_CLASS}>
                  <ModalMicroLabel>MONTO</ModalMicroLabel>
                  <MontoArInput
                    valueNormalized={montoNorm}
                    onValueNormalizedChange={setMontoNorm}
                    disabled={guardando || !ncComprobante}
                    aria-label="Monto de la nota de crédito"
                  />
                </label>
                {superaSaldoNc ? (
                  <p className="col-span-full text-center text-xs text-destructive">
                    Supera el saldo del comprobante (${fmtPrecio(ncComprobante.saldoPendiente)}).
                  </p>
                ) : null}
              </div>
            ) : null}
            {cajaSel?.emiteCheque ? (
              <ModalSiNoChoice
                label="GENERAR ECHEQ"
                value={generarEcheq}
                onChange={setGenerarEcheq}
                disabled={guardando || cajaSel.montoDisponible <= 0}
              />
            ) : null}
            {esEcheq ? (
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                <label className={FLEX_MIN_W_0_COL_GAP_1_CLASS}>
                  <ModalMicroLabel>N° ECHEQ</ModalMicroLabel>
                  <Input
                    value={numeroEcheq}
                    onChange={(e) => setNumeroEcheq(e.target.value)}
                    maxLength={50}
                    placeholder="Opcional"
                    disabled={guardando}
                    className={INPUT_FILTRO_TABULAR_CLASS}
                  />
                </label>
                <label className={FLEX_MIN_W_0_COL_GAP_1_CLASS}>
                  <ModalMicroLabel>FECHA EMISIÓN</ModalMicroLabel>
                  <Input
                    type="date"
                    value={fechaEmision}
                    onChange={(e) => setFechaEmision(e.target.value)}
                    disabled={guardando}
                    className={INPUT_FILTRO_TABULAR_CLASS}
                  />
                </label>
                <label className={FLEX_MIN_W_0_COL_GAP_1_CLASS}>
                  <ModalMicroLabel>FECHA PAGO</ModalMicroLabel>
                  <Input
                    type="date"
                    value={fechaPago}
                    min={fechaEmision || undefined}
                    onChange={(e) => setFechaPago(e.target.value)}
                    disabled={guardando}
                    className={INPUT_FILTRO_TABULAR_CLASS}
                  />
                </label>
                <label className={FLEX_MIN_W_0_COL_GAP_1_CLASS}>
                  <ModalMicroLabel>MONTO</ModalMicroLabel>
                  <MontoArInput
                    valueNormalized={montoNorm}
                    onValueNormalizedChange={setMontoNorm}
                    disabled={guardando}
                    aria-label="Monto del eCheq"
                  />
                </label>
              </div>
            ) : esNotaCredito ? null : (
              <div className={FLEX_COL_ITEMS_CENTER_GAP_1_CLASS}>
                <label className={LABEL_MONTO_COBRO_CLASS}>
                  <ModalMicroLabel>MONTO</ModalMicroLabel>
                  <MontoArInput
                    valueNormalized={montoNorm}
                    onValueNormalizedChange={setMontoNorm}
                    disabled={guardando || !cajaSel}
                    aria-label="Monto a pagar"
                  />
                </label>
                {superaDisponible ? (
                  <p className={TEXT_XS_DESTRUCTIVE_CLASS}>
                    Supera el disponible de la caja (${fmtPrecio(cajaSel.montoDisponible)}).
                  </p>
                ) : null}
              </div>
            )}
            {porSeleccion ? (
              <p className="text-center text-xs text-muted-foreground tabular-nums">
                {seleccionIds.size} SELECCIONADO{seleccionIds.size === 1 ? "" : "S"} — TOTAL $
                {fmtPrecio(totalSeleccionado)}
              </p>
            ) : null}
            <div className={FACTURA_COBRO_TABLA_SCROLL_CLASS}>
              <Table className={TABLE_W_FULL_FIXED_CENTER_CLASS}>
                <colgroup>
                  <col className="w-[8%]" />
                  <col className="w-[20%]" />
                  <col className="w-[28%]" />
                  <col className="w-[22%]" />
                  <col className="w-[22%]" />
                </colgroup>
                <TableHeader>
                  <TableRow>
                    <TableHead className="text-center">
                      <span className="sr-only">SELECCIONAR</span>
                    </TableHead>
                    <TableHead className="text-center">FECHA</TableHead>
                    <TableHead className="text-center">COMPROBANTE</TableHead>
                    <TableHead className="text-center">SALDO</TableHead>
                    <TableHead className="text-center">ASIGNADO</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filas.length === 0 ? (
                    <EmptyTableRow
                      colSpan={5}
                      message="El proveedor no tiene comprobantes con saldo."
                    />
                  ) : (
                    filas.map((fila) => (
                      <TableRow key={fila.id}>
                        <TableCell className={CELDA_CENTRO_CLASS}>
                          <input
                            type="checkbox"
                            checked={porSeleccion ? seleccionIds.has(fila.id) : fila.asignado > 0}
                            onChange={() => toggleSeleccion(fila.id)}
                            disabled={guardando || !porSeleccion}
                            className={CHECKBOX_H4_ACCENT_PRIMARY_CLASS}
                            aria-label={`Seleccionar ${fila.nroComprobante}`}
                          />
                        </TableCell>
                        <TableCell className={CELDA_CENTRO_TABULAR_CLASS}>
                          {formatIsoYmdDdMmYyyyArgentina(fila.fechaIso)}
                        </TableCell>
                        <TableCell className={CELDA_CENTRO_TABULAR_CLASS}>
                          {fila.nroComprobante}
                        </TableCell>
                        <TableCell className={CELDA_CENTRO_TABULAR_CLASS}>
                          ${fmtPrecio(fila.saldoPendiente)}
                        </TableCell>
                        <TableCell className={CELDA_CENTRO_TABULAR_CLASS}>
                          {fila.asignado > 0
                            ? `$${fmtPrecio(fila.asignado)}`
                            : fmtCelda("")}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </div>
        )}
      </AppModal>
    </Dialog>
  );
}
