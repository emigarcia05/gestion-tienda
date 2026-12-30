"use client";

import AppModal from "@/components/shared/AppModal";
import LineaLecturaModal from "@/components/shared/LineaLecturaModal";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { fmtCelda } from "@/lib/format";
import { FLEX_COL_GAP_2_CLASS } from "@/lib/ui-classes";

export interface GastoFinalLectura {
  gastoNombre: string;
  sucursalNombre: string;
  proveedorNombre: string;
  gastoMensual: boolean;
  diaDevengado: number | null;
  vencimiento: number | null;
  ivaCredito: "SIEMPRE" | "NUNCA" | "PREGUNTA";
  comentarios: string | null;
}

/** Solo lectura de un gasto final. La fila del finder muestra sucursal y proveedor. */
export default function VerFinBalGastoFinalModal({
  open,
  onOpenChange,
  item,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  item: GastoFinalLectura | null;
}) {
  if (!open || !item) return null;
  const plazo = item.vencimiento == null ? "" : `${item.vencimiento} DIAS`;
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <AppModal
        title={item.gastoNombre}
        size="sm"
        actions={
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cerrar
          </Button>
        }
      >
        <div className={FLEX_COL_GAP_2_CLASS}>
          <LineaLecturaModal etiqueta="SUCURSAL" valor={fmtCelda(item.sucursalNombre)} />
          <LineaLecturaModal etiqueta="PROVEEDOR" valor={fmtCelda(item.proveedorNombre)} />
          <LineaLecturaModal etiqueta="DÍA DEVENGADO" valor={fmtCelda(item.diaDevengado)} tabular />
          <LineaLecturaModal etiqueta="PLAZO PAGO" valor={plazo} />
          <LineaLecturaModal etiqueta="IVA CRÉDITO" valor={item.ivaCredito} />
          <LineaLecturaModal etiqueta="TIPO" valor={item.gastoMensual ? "MENSUAL" : "EVENTUAL"} />
          <LineaLecturaModal etiqueta="COMENTARIOS" valor={fmtCelda(item.comentarios)} />
        </div>
      </AppModal>
    </Dialog>
  );
}
