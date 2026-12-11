"use client";

import { useMemo, useState } from "react";
import { toast } from "sonner";
import { ajustarSaldoBalIvaAction } from "@/actions/balIva";
import { SELECT_TRIGGER_FILTER_CLASS } from "@/components/FilterBar";
import AppModal from "@/components/shared/AppModal";
import ModalMicroLabel from "@/components/shared/ModalMicroLabel";
import MontoArInput from "@/components/shared/MontoArInput";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { fmtCx } from "@/lib/balCxMercVend";
import { saldoAcumuladoAlCierreMes, ultimoDiaMesIso } from "@/lib/balIva";
import { etiquetaMesEstPorProd } from "@/lib/estPorProdPeriodo";
import { formatIsoYmdDdMmYyyyArgentina } from "@/lib/fechaArgentina";
import { montoArSignedNormalizedStringToCents } from "@/lib/montoArMask";

const MESES = Array.from({ length: 12 }, (_, i) => {
  const mes = i + 1;
  return { value: String(mes), label: etiquetaMesEstPorProd(mes).toLocaleUpperCase("es-AR") };
});

type GuardarAjusteSaldo = (input: {
  mes: number;
  anio: number;
  saldoReal: number;
}) => Promise<{ ok: true } | { ok: false; error: string }>;

interface Props {
  open: boolean;
  anios: number[];
  mesInicial: number;
  anioInicial: number;
  saldos: readonly { periodo: string; saldoAcumulado: number }[];
  /** Rótulo del saldo que muestra el sistema. */
  etiquetaSaldo?: string;
  /** IIBB solo tiene débito: el ajuste siempre se muestra en esa columna. */
  soloDebito?: boolean;
  guardar?: GuardarAjusteSaldo;
  onOpenChange: (open: boolean) => void;
  onGuardado: () => void;
}

export default function AjustarSaldoBalIvaModal({
  open,
  anios,
  mesInicial,
  anioInicial,
  saldos,
  etiquetaSaldo = "SALDO IVA",
  soloDebito = false,
  guardar: guardarAjuste = ajustarSaldoBalIvaAction,
  onOpenChange,
  onGuardado,
}: Props) {
  const [mes, setMes] = useState(String(mesInicial));
  const [anio, setAnio] = useState(String(anioInicial));
  const [saldoNorm, setSaldoNorm] = useState("");
  const [guardando, setGuardando] = useState(false);

  const mesNum = Number(mes);
  const anioNum = Number(anio);
  const saldoSistema = saldoAcumuladoAlCierreMes(saldos, anioNum, mesNum);
  const saldoReal = useMemo(() => {
    if (saldoNorm.trim() === "") return null;
    return Math.round(montoArSignedNormalizedStringToCents(saldoNorm) / 100);
  }, [saldoNorm]);
  const delta = saldoReal == null ? null : saldoReal - saldoSistema;

  async function guardar() {
    if (saldoReal == null || delta == null || delta === 0) return;
    setGuardando(true);
    try {
      const res = await guardarAjuste({
        mes: mesNum,
        anio: anioNum,
        saldoReal,
      });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success("Saldo ajustado.");
      onGuardado();
      onOpenChange(false);
    } finally {
      setGuardando(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(next) => (!guardando ? onOpenChange(next) : null)}>
      <AppModal
        title="AJUSTAR SALDO"
        size="sm"
        actions={
          <>
            <Button type="button" variant="outline" disabled={guardando} onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="button" disabled={guardando || saldoReal == null || delta === 0} onClick={() => void guardar()}>
              {guardando ? "Guardando..." : "Guardar"}
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-3">
          <div className="flex flex-col gap-1">
            <ModalMicroLabel>MES</ModalMicroLabel>
            <Select value={mes} onValueChange={setMes}>
              <SelectTrigger className={SELECT_TRIGGER_FILTER_CLASS} aria-label="Mes">
                <SelectValue />
              </SelectTrigger>
              <SelectContent position="popper" className="select-content-filtro z-[90] max-h-60">
                {MESES.map((opcion) => (
                  <SelectItem key={opcion.value} value={opcion.value}>
                    {opcion.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex flex-col gap-1">
            <ModalMicroLabel>AÑO</ModalMicroLabel>
            <Select value={anio} onValueChange={setAnio}>
              <SelectTrigger className={SELECT_TRIGGER_FILTER_CLASS} aria-label="Año">
                <SelectValue />
              </SelectTrigger>
              <SelectContent position="popper" className="select-content-filtro z-[90] max-h-60">
                {anios.map((opcion) => (
                  <SelectItem key={opcion} value={String(opcion)}>
                    {opcion}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex flex-col gap-1">
            <ModalMicroLabel>FECHA</ModalMicroLabel>
            <p className="text-sm tabular-nums text-foreground">
              {formatIsoYmdDdMmYyyyArgentina(ultimoDiaMesIso(anioNum, mesNum))}
            </p>
          </div>
          <div className="flex flex-col gap-1">
            <ModalMicroLabel>{etiquetaSaldo}</ModalMicroLabel>
            <p className="text-sm tabular-nums text-foreground">{fmtCx(saldoSistema)}</p>
          </div>
          <div className="flex flex-col gap-1">
            <ModalMicroLabel>SALDO REAL</ModalMicroLabel>
            <MontoArInput
              soloPesosEnteros
              allowNegative
              treatEmptyNormalizedAsBlank
              valueNormalized={saldoNorm}
              onValueNormalizedChange={setSaldoNorm}
              disabled={guardando}
              aria-label="Saldo real"
            />
          </div>
          {delta != null && delta !== 0 ? (
            <p className="text-sm font-medium text-foreground">
              {soloDebito ? "DÉBITO" : delta > 0 ? "DÉBITO" : "CRÉDITO"}{" "}
              {fmtCx(soloDebito ? delta : Math.abs(delta))}
            </p>
          ) : null}
          {delta === 0 ? (
            <p className="text-sm text-muted-foreground">El saldo del sistema ya coincide.</p>
          ) : null}
        </div>
      </AppModal>
    </Dialog>
  );
}
