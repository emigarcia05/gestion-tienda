"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Check } from "lucide-react";
import { toast } from "sonner";
import {
  listarVentasPendientesPagoCuentaCorrienteAction,
  registrarPagoCuentaCorrienteAction,
} from "@/actions/factura";
import { listarCatalogoCobroFacturaSiHaySucursal } from "@/lib/catalogoCobroFacturaClient";
import { leerUsuarioSesion } from "@/lib/usuarioSesion";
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
  imputarPagoFifoVentas,
  imputarPagoVentasSeleccionadas,
  sumaCentsSaldosVentasSeleccionadas,
  totalSaldoVentasPendientes,
  type FacturaVentaPendientePago,
} from "@/lib/factura";
import { formatIsoYmdDdMmYyyyArgentina } from "@/lib/fechaArgentina";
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
  TABLE_ROW_ACTION_ICON_CLASS,
  CELDA_ACCION_RELLENO_W10_CENTRO_CLASS,
  CELDA_CENTRO_TABULAR_CLASS,
  FACTURA_COBRO_TABLA_SCROLL_CLASS,
  FLEX_H_FULL_W_FULL_CENTER_CLASS,
  FLEX_ITEMS_END_JUSTIFY_CENTER_GAP_2_CLASS,
  FLEX_MIN_H_0_COL_GAP_3_CLASS,
  LABEL_MONTO_COBRO_CLASS,
  TABLE_W_FULL_FIXED_CENTER_CLASS,
  TEXT_CENTER_SM_FONT_SEMIBOLD_TABULAR_CLASS,
  TEXT_CENTER_SM_MUTED_CLASS,
  TEXT_SM_MUTED_CLASS,
  W_10_TEXT_CENTER_CLASS,
} from "@/lib/ui-classes";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  clienteId: string | null;
  onRegistrado: () => void;
};

export default function FacturaPagoCuentaCorrienteModal({
  open,
  onOpenChange,
  clienteId,
  onRegistrado,
}: Props) {
  const [loading, setLoading] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [ventas, setVentas] = useState<FacturaVentaPendientePago[]>([]);
  const [pagos, setPagos] = useState<FinAnaCosFinaPagoItem[]>([]);
  const [cuotas, setCuotas] = useState<CobrosCuotaItem[]>([]);
  const [pagoId, setPagoId] = useState("");
  const [entidadId, setEntidadId] = useState("");
  const [cuotaId, setCuotaId] = useState("");
  const [metodoId, setMetodoId] = useState("");
  const [pasoSelector, setPasoSelector] = useState<PasoFormaPagoId>("forma");
  const [montoNorm, setMontoNorm] = useState("");
  const [seleccionIds, setSeleccionIds] = useState<string[]>([]);

  const pagosForma = useMemo(
    () => pagos.filter((p) => !esCobroNotaCreditoNombre(p.nombre)),
    [pagos]
  );
  const pagoSel = useMemo(
    () => pagosForma.find((p) => p.id === pagoId) ?? null,
    [pagosForma, pagoId]
  );
  const seleccionActiva = seleccionIds.length > 0;
  const montoSeleccionCents = useMemo(() => {
    if (!seleccionActiva) return 0;
    const suma = sumaCentsSaldosVentasSeleccionadas(ventas, seleccionIds);
    return suma == null ? 0 : montoArCentsTopePesoEntero(suma);
  }, [seleccionActiva, seleccionIds, ventas]);
  const montoNormEfectivo = seleccionActiva
    ? montoArCentsToNormalizedString(montoSeleccionCents)
    : montoNorm;
  const montoCents = montoArNormalizedStringToCents(montoNormEfectivo);
  const montoPesos = montoCents / 100;
  const totalPendiente = totalSaldoVentasPendientes(ventas);
  const filas = useMemo(() => {
    if (!seleccionActiva) return imputarPagoFifoVentas(ventas, montoPesos);
    return (
      imputarPagoVentasSeleccionadas(ventas, seleccionIds) ??
      imputarPagoFifoVentas(ventas, montoPesos)
    );
  }, [seleccionActiva, seleccionIds, ventas, montoPesos]);
  const aFavor = Math.round(Math.max(0, montoPesos - totalPendiente) * 100) / 100;

  useEffect(() => {
    if (!open || !clienteId) return;
    let cancelled = false;
    queueMicrotask(() => {
      setLoading(true);
      setPagoId("");
      setEntidadId("");
      setCuotaId("");
      setMetodoId("");
      setPasoSelector("forma");
      setMontoNorm("");
      setSeleccionIds([]);
    });
    const sucursalCodigo = leerUsuarioSesion()?.sucursalPorDefecto;
    void Promise.all([
      listarVentasPendientesPagoCuentaCorrienteAction({ clienteId }),
      listarCatalogoCobroFacturaSiHaySucursal(sucursalCodigo),
    ]).then(([ventasRes, catRes]) => {
      if (cancelled) return;
      setLoading(false);
      if (!ventasRes.ok) {
        toast.error(ventasRes.error);
        setVentas([]);
      } else {
        setVentas(ventasRes.data.ventas);
      }
      if (!catRes.ok) {
        toast.error(catRes.error ?? "No se pudieron cargar las formas de pago.");
        setPagos([]);
        setCuotas([]);
        return;
      }
      setPagos(catRes.data.pagos);
      setCuotas(catRes.data.cuotas);
      const lista = catRes.data.pagos.filter((pago) => !esCobroNotaCreditoNombre(pago.nombre));
      const unico = lista.length === 1 ? lista[0] : null;
      if (unico) {
        const resultado = elegirOpcionFormaPago(
          lista,
          catRes.data.cuotas,
          SELECCION_FORMA_PAGO_VACIA,
          "forma",
          unico.id
        );
        setPagoId(resultado.seleccion.pagoId);
        setEntidadId(resultado.seleccion.opcionEntidadId);
        setCuotaId(resultado.seleccion.cuotaId);
        setMetodoId(resultado.seleccion.metodoId);
        setPasoSelector(resultado.paso);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [open, clienteId]);

  const onSeleccionCobro = useCallback(
    (sel: SeleccionPasosFormaPago, paso: PasoFormaPagoId) => {
      setPagoId(sel.pagoId);
      setEntidadId(sel.opcionEntidadId);
      setCuotaId(sel.cuotaId);
      setMetodoId(sel.metodoId);
      setPasoSelector(paso);
    },
    []
  );

  async function confirmar() {
    if (!clienteId) return;
    const errorSeleccion = errorSeleccionFormaPago(
      pagoSel,
      { pagoId, opcionEntidadId: entidadId, cuotaId, metodoId },
      cuotas
    );
    if (errorSeleccion || !pagoSel) {
      toast.error(errorSeleccion ?? "Seleccioná una forma de pago.");
      return;
    }
    if (montoCents <= 0) {
      toast.error("Ingresá un monto a pagar.");
      return;
    }
    const opcion = opcionEntidadCobroPorId(pagoSel, entidadId);
    const entidadNombre = opcion?.entidadNombre ?? "";
    const cuota = cuotas.find((c) => c.id === cuotaId);
    setGuardando(true);
    const usuario = leerUsuarioSesion();
    if (!usuario) {
      toast.error("Elegí un usuario en el menú de sesión.");
      setGuardando(false);
      return;
    }
    const res = await registrarPagoCuentaCorrienteAction({
      clienteId,
      pagoNombre: pagoSel.nombre,
      entidadNombre,
      alias: opcion?.alias ?? "",
      cuotaEtiqueta: cuota?.cuotas ?? null,
      metodoNombre: nombreMetodoCobro(pagoSel, cuotaId, metodoId),
      montoCents,
      ventaIds: seleccionActiva ? seleccionIds : [],
      personalId: usuario.idPersonal,
      sucursalCodigo: usuario.sucursalPorDefecto,
    });
    setGuardando(false);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    toast.success("Pago de cuenta corriente registrado.");
    onOpenChange(false);
    onRegistrado();
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <AppModal
        size="lg"
        padding="sm"
        className="max-w-[43.2rem]"
        title="PAGO CUENTA CORRIENTE"
        actions={
          <>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cerrar
            </Button>
            <Button
              type="button"
              disabled={guardando || loading || montoCents <= 0}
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
            <p className="shrink-0 text-center text-xl font-bold uppercase tracking-wide tabular-nums text-foreground">
              SALDO PENDIENTE:{" "}
              {montoArCentsToDisplayPesoEntero(Math.round(totalPendiente * 100), "$")}
            </p>
            {pagosForma.length === 0 ? (
              <p className={TEXT_CENTER_SM_MUTED_CLASS}>
                No hay formas de pago cargadas.
              </p>
            ) : (
              <SelectorPasosFormaPagoCobro
                pagos={pagosForma}
                cuotas={cuotas}
                paso={pasoSelector}
                seleccion={{
                  pagoId,
                  opcionEntidadId: entidadId,
                  cuotaId,
                  metodoId,
                }}
                onChange={onSeleccionCobro}
                disabled={guardando}
              />
            )}
            <div className={FLEX_ITEMS_END_JUSTIFY_CENTER_GAP_2_CLASS}>
              <label className={LABEL_MONTO_COBRO_CLASS}>
                <ModalMicroLabel>MONTO</ModalMicroLabel>
                <MontoArInput
                  valueNormalized={montoNormEfectivo}
                  onValueNormalizedChange={setMontoNorm}
                  soloPesosEnteros
                  disabled={guardando}
                  readOnly={seleccionActiva}
                  aria-label="Monto a pagar"
                />
              </label>
            </div>
            {aFavor > 0 ? (
              <p className={TEXT_CENTER_SM_FONT_SEMIBOLD_TABULAR_CLASS}>
                SALDO A FAVOR: ${fmtPrecio(aFavor)}
              </p>
            ) : null}
            <div className={FACTURA_COBRO_TABLA_SCROLL_CLASS}>
              <Table className={TABLE_W_FULL_FIXED_CENTER_CLASS}>
                <colgroup>
                  <col className="w-10" />
                  <col className="w-[20%]" />
                  <col className="w-[28%]" />
                  <col className="w-[22%]" />
                  <col className="w-[22%]" />
                </colgroup>
                <TableHeader>
                  <TableRow>
                    <TableHead className={W_10_TEXT_CENTER_CLASS}>
                      <Check
                        className="mx-auto h-4 w-4 shrink-0 text-primary-foreground"
                        aria-hidden
                      />
                      <span className="sr-only">Asignar</span>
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
                      message="No hay comprobantes con saldo."
                    />
                  ) : (
                    filas.map((fila) => {
                      const elegido = seleccionIds.includes(fila.id);
                      return (
                      <TableRow key={fila.id}>
                        <TableCell className={CELDA_ACCION_RELLENO_W10_CENTRO_CLASS}>
                          <div className={FLEX_H_FULL_W_FULL_CENTER_CLASS}>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="tabla-check-toggle tabla-check-toggle--cuadrado shrink-0"
                              aria-pressed={elegido}
                              aria-label={
                                elegido
                                  ? `Quitar ${fila.nroComprobante}`
                                  : `Asignar ${fila.nroComprobante}`
                              }
                              disabled={guardando}
                              onClick={() =>
                                setSeleccionIds((prev) =>
                                  prev.includes(fila.id)
                                    ? prev.filter((id) => id !== fila.id)
                                    : [...prev, fila.id]
                                )
                              }
                            >
                              {elegido ? (
                                <Check className={TABLE_ROW_ACTION_ICON_CLASS} aria-hidden />
                              ) : null}
                            </Button>
                          </div>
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
                      );
                    })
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
