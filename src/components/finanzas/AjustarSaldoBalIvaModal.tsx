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
import { saldoAcumuladoAlCierreMes } from "@/lib/balIva";
import { MESES_FILTRO_EST_POR_PROD } from "@/lib/estPorProdPeriodo";
import { montoArSignedNormalizedStringToCents } from "@/lib/montoArMask";
import {
  FLEX_COL_GAP_1_CLASS,
  FLEX_COL_GAP_3_CLASS,
  SELECT_CONTENT_FILTRO_Z90_MAX_H_60_CLASS,
  TEXT_SM_FONT_MEDIUM_FOREGROUND_CLASS,
  TEXT_SM_MUTED_CLASS,
} from "@/lib/ui-classes";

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
        <div className={FLEX_COL_GAP_3_CLASS}>
          <div className={FLEX_COL_GAP_1_CLASS}>
            <ModalMicroLabel>MES</ModalMicroLabel>
            <Select value={mes} onValueChange={setMes}>
              <SelectTrigger className={SELECT_TRIGGER_FILTER_CLASS} aria-label="Mes">
                <SelectValue />
              </SelectTrigger>
              <SelectContent position="popper" className={SELECT_CONTENT_FILTRO_Z90_MAX_H_60_CLASS}>
                {MESES_FILTRO_EST_POR_PROD.map((opcion) => (
                  <SelectItem key={opcion.value} value={opcion.value}>
                    {opcion.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className={FLEX_COL_GAP_1_CLASS}>
            <ModalMicroLabel>AÑO</ModalMicroLabel>
            <Select value={anio} onValueChange={setAnio}>
              <SelectTrigger className={SELECT_TRIGGER_FILTER_CLASS} aria-label="Año">
                <SelectValue />
              </SelectTrigger>
              <SelectContent position="popper" className={SELECT_CONTENT_FILTRO_Z90_MAX_H_60_CLASS}>
                {anios.map((opcion) => (
                  <SelectItem key={opcion} value={String(opcion)}>
                    {opcion}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className={FLEX_COL_GAP_1_CLASS}>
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
            <p className={TEXT_SM_FONT_MEDIUM_FOREGROUND_CLASS}>
              {soloDebito ? "DÉBITO" : delta > 0 ? "DÉBITO" : "CRÉDITO"}{" "}
              {fmtCx(soloDebito ? delta : Math.abs(delta))}
            </p>
          ) : null}
          {delta === 0 ? (
            <p className={TEXT_SM_MUTED_CLASS}>El saldo del sistema ya coincide.</p>
          ) : null}
        </div>
      </AppModal>
    </Dialog>
  );
}
