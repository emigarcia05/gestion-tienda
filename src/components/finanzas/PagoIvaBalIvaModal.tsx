"use client";

import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { registrarPagoIvaArcaAction } from "@/actions/balIva";
import { listarCajasPagoProveedorAction } from "@/actions/controlComprobantes";
import { SELECT_TRIGGER_FILTER_CLASS } from "@/components/FilterBar";
import AppModal from "@/components/shared/AppModal";
import ModalMicroLabel from "@/components/shared/ModalMicroLabel";
import MontoArInput from "@/components/shared/MontoArInput";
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
import { fmtCx } from "@/lib/balCxMercVend";
import { dateToIsoYmdArgentina } from "@/lib/fechaArgentina";
import { montoArNormalizedStringToPesosIntRounded } from "@/lib/montoArMask";
import type { CajaPagoProveedorOpcion } from "@/services/controlComprobantes.service";
import {
  FLEX_COL_GAP_1_CLASS,
  FLEX_COL_GAP_3_CLASS,
  SELECT_CONTENT_FILTRO_Z90_MAX_H_60_CLASS,
  TEXT_SM_DESTRUCTIVE_CLASS,
} from "@/lib/ui-classes";

const CAJA_VACIA = "none";

type GuardarPago = (input: {
  fechaIso: string;
  cajaId: string;
  monto: number;
}) => Promise<{ ok: true } | { ok: false; error: string }>;

interface Props {
  open: boolean;
  title?: string;
  mensajeOk?: string;
  guardar?: GuardarPago;
  onOpenChange: (open: boolean) => void;
  onGuardado: () => void;
}

export default function PagoIvaBalIvaModal({
  open,
  title = "PAGO IVA",
  mensajeOk = "Pago de IVA registrado.",
  guardar: guardarPago = registrarPagoIvaArcaAction,
  onOpenChange,
  onGuardado,
}: Props) {
  const [fechaIso, setFechaIso] = useState(() => dateToIsoYmdArgentina(new Date()));
  const [cajaId, setCajaId] = useState(CAJA_VACIA);
  const [montoNorm, setMontoNorm] = useState("");
  const [cajas, setCajas] = useState<CajaPagoProveedorOpcion[]>([]);
  const [cargandoCajas, setCargandoCajas] = useState(true);
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    let cancelado = false;
    void listarCajasPagoProveedorAction().then((res) => {
      if (cancelado) return;
      setCargandoCajas(false);
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      setCajas(res.data);
    });
    return () => {
      cancelado = true;
    };
  }, []);

  const caja = cajas.find((item) => item.id === cajaId) ?? null;
  const monto = useMemo(() => {
    if (montoNorm.trim() === "") return 0;
    return montoArNormalizedStringToPesosIntRounded(montoNorm);
  }, [montoNorm]);
  const superaDisponible = caja != null && monto > caja.montoDisponible;

  async function guardar() {
    if (!caja || monto <= 0 || superaDisponible) return;
    setGuardando(true);
    try {
      const res = await guardarPago({
        fechaIso,
        cajaId: caja.id,
        monto,
      });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success(mensajeOk);
      onGuardado();
      onOpenChange(false);
    } finally {
      setGuardando(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(next) => (!guardando ? onOpenChange(next) : null)}>
      <AppModal
        title={title}
        size="sm"
        actions={
          <>
            <Button type="button" variant="outline" disabled={guardando} onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button
              type="button"
              disabled={guardando || cargandoCajas || !caja || monto <= 0 || superaDisponible}
              onClick={() => void guardar()}
            >
              {guardando ? "Guardando..." : "Guardar"}
            </Button>
          </>
        }
      >
        <div className={FLEX_COL_GAP_3_CLASS}>
          <div className={FLEX_COL_GAP_1_CLASS}>
            <ModalMicroLabel>FECHA</ModalMicroLabel>
            <Input
              type="date"
              className="input-filtro-unificado"
              value={fechaIso}
              onChange={(event) => setFechaIso(event.target.value)}
              disabled={guardando}
              aria-label="Fecha"
            />
          </div>
          <div className={FLEX_COL_GAP_1_CLASS}>
            <ModalMicroLabel>CAJA</ModalMicroLabel>
            <Select value={cajaId} onValueChange={setCajaId} disabled={cargandoCajas || guardando}>
              <SelectTrigger className={SELECT_TRIGGER_FILTER_CLASS} aria-label="Caja">
                <SelectValue placeholder="CAJA" />
              </SelectTrigger>
              <SelectContent position="popper" className={SELECT_CONTENT_FILTRO_Z90_MAX_H_60_CLASS}>
                <SelectItem value={CAJA_VACIA}>CAJA</SelectItem>
                {cajas.map((opcion) => (
                  <SelectItem key={opcion.id} value={opcion.id}>
                    {opcion.etiqueta}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {caja ? (
              <p className="text-sm tabular-nums text-muted-foreground">
                Disponible {fmtCx(caja.montoDisponible)}
              </p>
            ) : null}
          </div>
          <div className={FLEX_COL_GAP_1_CLASS}>
            <ModalMicroLabel>MONTO</ModalMicroLabel>
            <MontoArInput
              soloPesosEnteros
              treatEmptyNormalizedAsBlank
              valueNormalized={montoNorm}
              onValueNormalizedChange={setMontoNorm}
              disabled={guardando}
              aria-label="Monto"
            />
            {superaDisponible ? (
              <p className={TEXT_SM_DESTRUCTIVE_CLASS}>El monto supera el disponible de la caja.</p>
            ) : null}
          </div>
        </div>
      </AppModal>
    </Dialog>
  );
}
