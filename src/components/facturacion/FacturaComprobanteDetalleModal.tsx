"use client";

import {
  CELDA_CENTRO_TABULAR_CLASS,
  CELDA_TABULAR_CLASS,
  FACTURA_CAE_BOX_CLASS,
  FACTURA_COBRO_TABLA_SCROLL_CLASS,
  FLEX_COL_GAP_05_CLASS,
  FLEX_COL_GAP_4_CLASS,
  FONT_SEMIBOLD_TABULAR_CLASS,
  TABLE_W_FULL_FIXED_CLASS,
  TD_DATOS_DERECHA_CLASS,
  TEXT_SM_MUTED_CLASS,
  W_45_TEXT_CENTER_CLASS,
} from "@/lib/ui-classes";

import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import AppModal from "@/components/shared/AppModal";
import FacturaRemitoPieTotales from "@/components/facturacion/FacturaRemitoPieTotales";
import { descripcionConCodColor } from "@/lib/codColorTintometrico";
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
import {
  FACTURA_TIPO_LABELS,
  porcentajeDescuentoGlobal,
  porcentajeDescuentoLinea,
  pxConDescuento,
  resumenTotalesFactura,
  totalLineaConDescuento,
} from "@/lib/factura";
import { formatIsoYmdDdMmYyyyArgentina } from "@/lib/fechaArgentina";
import { fmtCantidad, fmtCelda, fmtPorcentajeTabla, fmtPrecio } from "@/lib/format";
import type { FacturaComprobantePdfInput } from "@/lib/generarPdfFacturaComprobante";
import type { ActionResult } from "@/lib/types";
import type { FacturaComprobantePdfDatos } from "@/services/facturaComprobantes.service";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  comprobanteId: string | null;
  /** Override (p. ej. cuenta corriente pública). Default: GET `/api/facturacion/comprobantes/[id]/detalle`. */
  obtenerPdf?: (input: {
    id: string;
  }) => Promise<ActionResult<FacturaComprobantePdfDatos>>;
};

function tituloDetalle(datos: FacturaComprobantePdfInput | null): string {
  if (datos == null) return "COMPROBANTE";
  const letra = datos.letra?.trim();
  const base = FACTURA_TIPO_LABELS[datos.tipo];
  return letra ? `${base} ${letra}` : base;
}

async function obtenerDetalleViaApi(input: {
  id: string;
}): Promise<ActionResult<FacturaComprobantePdfDatos>> {
  const response = await fetch(
    `/api/facturacion/comprobantes/${encodeURIComponent(input.id)}/detalle`,
    { method: "GET", credentials: "same-origin", cache: "no-store" }
  );
  let payload: unknown = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }
  if (
    payload !== null &&
    typeof payload === "object" &&
    "ok" in payload &&
    (payload as { ok: unknown }).ok === true &&
    "data" in payload
  ) {
    return {
      ok: true,
      data: (payload as { data: FacturaComprobantePdfDatos }).data,
    };
  }
  const error =
    payload !== null &&
    typeof payload === "object" &&
    "error" in payload &&
    typeof (payload as { error: unknown }).error === "string"
      ? (payload as { error: string }).error
      : "No se pudo leer el comprobante.";
  return { ok: false, error };
}

export default function FacturaComprobanteDetalleModal({
  open,
  onOpenChange,
  comprobanteId,
  obtenerPdf = obtenerDetalleViaApi,
}: Props) {
  const [datos, setDatos] = useState<FacturaComprobantePdfInput | null>(null);
  const [loading, setLoading] = useState(false);
  const obtenerPdfRef = useRef(obtenerPdf);
  const datosComprobanteIdRef = useRef<string | null>(null);

  useEffect(() => {
    obtenerPdfRef.current = obtenerPdf;
  }, [obtenerPdf]);

  useEffect(() => {
    if (!open || !comprobanteId) return;
    let cancelled = false;
    const yaTieneEste = datosComprobanteIdRef.current === comprobanteId;
    if (!yaTieneEste) {
      queueMicrotask(() => {
        if (cancelled) return;
        setDatos(null);
        setLoading(true);
      });
    }
    void (async () => {
      try {
        const res = await obtenerPdfRef.current({ id: comprobanteId });
        if (cancelled) return;
        if (!res.ok) {
          toast.error(res.error);
          setDatos(null);
          datosComprobanteIdRef.current = null;
          return;
        }
        datosComprobanteIdRef.current = comprobanteId;
        setDatos(res.data);
      } catch (e) {
        if (cancelled) return;
        console.error("[FacturaComprobanteDetalleModal]", e);
        setDatos(null);
        datosComprobanteIdRef.current = null;
        const raw =
          e instanceof Error && e.message.trim() ? e.message.trim() : "";
        const opaco =
          /Server Components render|digest property|omitted in production/i.test(
            raw
          );
        toast.error(
          opaco || !raw
            ? "No se pudo leer el comprobante. Recargá la página."
            : raw.slice(0, 200)
        );
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [open, comprobanteId]);

  const pctGlobal = useMemo(
    () => (datos ? porcentajeDescuentoGlobal(datos.lineas, datos.descuento) : 0),
    [datos]
  );
  const resumen = useMemo(
    () => (datos ? resumenTotalesFactura(datos.lineas, datos.descuento) : null),
    [datos]
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <AppModal
        size="xl"
        padding="sm"
        className="max-w-[66rem]"
        title={tituloDetalle(datos)}
        actions={
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cerrar
          </Button>
        }
      >
        {loading ? (
          <p className={TEXT_SM_MUTED_CLASS}>Cargando…</p>
        ) : datos == null ? (
          <p className={TEXT_SM_MUTED_CLASS}>No se pudo mostrar el comprobante.</p>
        ) : (
          <div className={FLEX_COL_GAP_4_CLASS}>
            <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
              <p>
                <span className="font-semibold">CLIENTE: </span>
                {fmtCelda(datos.cliente)}
              </p>
              <p className="tabular-nums">
                <span className="font-semibold">FECHA: </span>
                {formatIsoYmdDdMmYyyyArgentina(datos.fechaIso)}
              </p>
              <p className="tabular-nums">
                <span className="font-semibold">N°: </span>
                {fmtCelda(datos.nroComprobante)}
              </p>
              {datos.comentarios.trim() ? (
                <p className="col-span-2">
                  <span className="font-semibold">COMENTARIOS: </span>
                  {datos.comentarios.trim()}
                </p>
              ) : null}
            </div>

            <div className={FACTURA_COBRO_TABLA_SCROLL_CLASS}>
              <Table className={TABLE_W_FULL_FIXED_CLASS}>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[4.5rem]">COD.</TableHead>
                    <TableHead>DESCRIPCIÓN</TableHead>
                    <TableHead className={W_45_TEXT_CENTER_CLASS}>CANT.</TableHead>
                    <TableHead className="w-[5.5rem] text-right">PX. LISTA</TableHead>
                    <TableHead className={W_45_TEXT_CENTER_CLASS}>DESC.</TableHead>
                    <TableHead className="w-[5.5rem] text-right">PX C/D</TableHead>
                    <TableHead className="w-[5.5rem] text-right">TOTAL</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {datos.lineas.length === 0 ? (
                    <EmptyTableRow colSpan={7} message="Sin ítems." />
                  ) : (
                    datos.lineas.map((linea) => {
                      const pct = porcentajeDescuentoLinea(linea, pctGlobal);
                      const pxDesc = pxConDescuento(linea.pxLista, pct);
                      const total = totalLineaConDescuento(linea, pct);
                      const comentario = linea.comentario.trim();
                      return (
                        <TableRow key={linea.key}>
                          <TableCell className={CELDA_TABULAR_CLASS}>
                            {fmtCelda(linea.codTienda)}
                          </TableCell>
                          <TableCell className="celda-datos celda-datos--crece text-left">
                            <span className={FLEX_COL_GAP_05_CLASS}>
                              <span>{descripcionConCodColor(linea.descripcion, linea.codColor)}</span>
                              {comentario ? (
                                <span className="font-normal">{comentario}</span>
                              ) : null}
                            </span>
                          </TableCell>
                          <TableCell className={CELDA_CENTRO_TABULAR_CLASS}>
                            {fmtCantidad(linea.cantidad)}
                          </TableCell>
                          <TableCell className={TD_DATOS_DERECHA_CLASS}>
                            ${fmtPrecio(linea.pxLista)}
                          </TableCell>
                          <TableCell className={CELDA_CENTRO_TABULAR_CLASS}>
                            {fmtPorcentajeTabla(pct)}
                          </TableCell>
                          <TableCell className={TD_DATOS_DERECHA_CLASS}>
                            ${fmtPrecio(pxDesc)}
                          </TableCell>
                          <TableCell className={TD_DATOS_DERECHA_CLASS}>
                            ${fmtPrecio(total)}
                          </TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </div>

            {resumen ? <FacturaRemitoPieTotales resumen={resumen} /> : null}

            {datos.cae?.trim() ? (
              <div className={FACTURA_CAE_BOX_CLASS}>
                <p className={FONT_SEMIBOLD_TABULAR_CLASS}>CAE: {datos.cae.trim()}</p>
                <p className="tabular-nums">
                  VTO. CAE:{" "}
                  {datos.caeVtoIso
                    ? formatIsoYmdDdMmYyyyArgentina(datos.caeVtoIso)
                    : fmtCelda("")}
                </p>
              </div>
            ) : null}
          </div>
        )}
      </AppModal>
    </Dialog>
  );
}
