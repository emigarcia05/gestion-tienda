"use client";

import {
  TD_DATOS_DERECHA_CLASS,
  CELDA_DATOS_MIN_W_0_CLASS,
  SPACE_Y_4_CLASS,
  PY_6_TEXT_CENTER_SM_FOREGROUND_CLASS,
} from "@/lib/ui-classes";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import type { StockComprobanteDetalle } from "@/actions/stockMovimientos";
import AppModal from "@/components/shared/AppModal";
import LineaLecturaModal from "@/components/shared/LineaLecturaModal";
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
import { formatDdMmHhMmArgentina } from "@/lib/fechaArgentina";
import { fmtCantidad, fmtCelda } from "@/lib/format";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  stockComprobanteId: string | null;
};

async function obtenerDetalleViaApi(
  stockComprobanteId: string
): Promise<{ ok: true; data: StockComprobanteDetalle } | { ok: false; error: string }> {
  const response = await fetch(
    `/api/stock/comprobantes/${encodeURIComponent(stockComprobanteId)}`,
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
      data: (payload as { data: StockComprobanteDetalle }).data,
    };
  }
  const error =
    payload !== null &&
    typeof payload === "object" &&
    "error" in payload &&
    typeof (payload as { error: unknown }).error === "string"
      ? (payload as { error: string }).error
      : "No se pudo cargar el comprobante de stock.";
  return { ok: false, error };
}

export default function StockComprobanteDetalleModal({
  open,
  onOpenChange,
  stockComprobanteId,
}: Props) {
  const [datos, setDatos] = useState<StockComprobanteDetalle | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open || !stockComprobanteId) return;
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      setDatos(null);
      setLoading(true);
    });
    void (async () => {
      try {
        const res = await obtenerDetalleViaApi(stockComprobanteId);
        if (cancelled) return;
        if (!res.ok) {
          toast.error(res.error);
          setDatos(null);
          return;
        }
        setDatos(res.data);
      } catch (e) {
        if (cancelled) return;
        console.error("[StockComprobanteDetalleModal]", e);
        setDatos(null);
        toast.error("No se pudo cargar el comprobante de stock. Recargá la página.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [open, stockComprobanteId]);

  const titulo = datos?.tipoEtiqueta ?? "COMPROBANTE DE STOCK";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <AppModal
        size="lg"
        title={titulo}
        bodyClassName={SPACE_Y_4_CLASS}
        actions={
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cerrar
          </Button>
        }
      >
        {loading ? (
          <p className={PY_6_TEXT_CENTER_SM_FOREGROUND_CLASS}>Cargando…</p>
        ) : null}
        {!loading && datos ? (
          <>
            <div className="modal-seccion-formulario space-y-2">
              <LineaLecturaModal
                etiqueta="FECHA"
                valor={formatDdMmHhMmArgentina(new Date(datos.fechaMs))}
                tabular
              />
              <LineaLecturaModal
                etiqueta="TIPO"
                valor={fmtCelda(datos.tipoEtiqueta)}
              />
              <LineaLecturaModal
                etiqueta="USUARIO"
                valor={fmtCelda(datos.usuarioNombre)}
              />
              <LineaLecturaModal
                etiqueta="SUCURSAL"
                valor={fmtCelda(datos.sucursalOrigen)}
              />
              {datos.sucursalDestino ? (
                <LineaLecturaModal
                  etiqueta="SUCURSAL DESTINO"
                  valor={fmtCelda(datos.sucursalDestino)}
                />
              ) : null}
            </div>
            <div className="contenedor-tabla-gestion max-h-[40vh]">
              <Table variant="compact">
                <TableHeader>
                  <TableRow>
                    <TableHead>ITEM</TableHead>
                    <TableHead>TIPO</TableHead>
                    <TableHead>CATEGORÍA</TableHead>
                    <TableHead>SUCURSAL</TableHead>
                    <TableHead className="text-right">CANT.</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {datos.lineas.length === 0 ? (
                    <EmptyTableRow colSpan={5} message="Sin líneas" />
                  ) : (
                    datos.lineas.map((linea) => (
                      <TableRow key={linea.id}>
                        <TableCell className={CELDA_DATOS_MIN_W_0_CLASS}>
                          {fmtCelda(linea.item)}
                        </TableCell>
                        <TableCell className="celda-datos">
                          {fmtCelda(linea.tipoEtiqueta)}
                        </TableCell>
                        <TableCell className="celda-datos">
                          {fmtCelda(linea.categoriaEtiqueta)}
                        </TableCell>
                        <TableCell className="celda-datos">
                          {fmtCelda(linea.sucursalCodigo)}
                        </TableCell>
                        <TableCell className={TD_DATOS_DERECHA_CLASS}>
                          {fmtCantidad(linea.cantidad)}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </>
        ) : null}
        {!loading && !datos ? (
          <p className={PY_6_TEXT_CENTER_SM_FOREGROUND_CLASS}>
            Sin datos del comprobante.
          </p>
        ) : null}
      </AppModal>
    </Dialog>
  );
}
