"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import ClassicFilteredTableLayout from "@/components/shared/ClassicFilteredTableLayout";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { SELECT_TRIGGER_FILTER_CLASS } from "@/components/FilterBar";
import EditarCoeficientesModal from "@/components/stock/EditarCoeficientesModal";
import MontoArInput from "@/components/shared/MontoArInput";
import { montoArNormalizedStringToPesosNumber, montoArPesosEnterosToDisplay } from "@/lib/montoArMask";
import { calcularPxTintometrico } from "@/lib/codColorTintometrico";
import {
  FLEX_COL_ITEMS_CENTER_GAP_1_CLASS,
  FLEX_H_FULL_MIN_H_0_COL_GAP_3_CLASS,
  FLEX_H_FULL_MIN_H_0_COL_ROUNDED_LG_BORDER_BG_CARD_P_4_CLASS,
  H_05_W_70_ROUNDED_FULL_BG_PRIMARY_CLASS,
  TEXT_CENTER_SM_FONT_SEMIBOLD_UPPER_FOREGROUND_CLASS,
  VALOR_CALCULADO_TINTOMETRICO_CLASS,
} from "@/lib/ui-classes";

type ProveedorOption = {
  id: string;
  nombre: string;
  prefijo: string;
  codigoUnico: string;
  coeficienteTintometrico: number;
};

interface Props {
  proveedores: ProveedorOption[];
  esEditor: boolean;
}

export default function TiendaCalcTintometricoPageClient({
  proveedores,
  esEditor,
}: Props) {
  const router = useRouter();
  /** `id` del proveedor seleccionado. */
  const [proveedorId, setProveedorId] = useState<string>("");
  const [pxCompraNorm, setPxCompraNorm] = useState("");
  const [editarCoefOpen, setEditarCoefOpen] = useState(false);

  const proveedoresConCoefMayorAUno = useMemo(
    () => proveedores.filter((p) => p.coeficienteTintometrico > 1),
    [proveedores]
  );

  /**
   * Lista general: px. compra × coef. (si hay proveedor), redondeo a centenas.
   * Lista mayorista: 30 % menos que la general (70 % del valor general en pesos enteros).
   */
  const { pxListaGeneral, pxListaMayorista } = useMemo(() => {
    const coef = proveedorId
      ? (proveedoresConCoefMayorAUno.find((p) => p.id === proveedorId)?.coeficienteTintometrico ?? null)
      : null;
    const { general, mayorista } = calcularPxTintometrico(
      montoArNormalizedStringToPesosNumber(pxCompraNorm),
      coef
    );
    return {
      pxListaGeneral: montoArPesosEnterosToDisplay(general),
      pxListaMayorista: montoArPesosEnterosToDisplay(mayorista),
    };
  }, [pxCompraNorm, proveedorId, proveedoresConCoefMayorAUno]);

  return (
    <div className="area-page-shell">
      <EditarCoeficientesModal
        open={editarCoefOpen}
        onOpenChange={setEditarCoefOpen}
        proveedores={proveedores}
        onSaved={() => router.refresh()}
      />
      <ClassicFilteredTableLayout
        title="Precios"
        subtitle="Px Tintométricos"
        contentWidth="full"
        actions={
          esEditor ? (
            <Button type="button" onClick={() => setEditarCoefOpen(true)}>
              Editar Coeficientes
            </Button>
          ) : undefined
        }
      >
        <section className={FLEX_H_FULL_MIN_H_0_COL_ROUNDED_LG_BORDER_BG_CARD_P_4_CLASS}>
          <div className={FLEX_H_FULL_MIN_H_0_COL_GAP_3_CLASS}>
            <div className={FLEX_COL_ITEMS_CENTER_GAP_1_CLASS}>
              <h2 className={TEXT_CENTER_SM_FONT_SEMIBOLD_UPPER_FOREGROUND_CLASS}>
                CÁLCULO DE PX TINTOMÉTRICO
              </h2>
              <span className={H_05_W_70_ROUNDED_FULL_BG_PRIMARY_CLASS} aria-hidden />
            </div>

            <div className="mx-auto grid w-full max-w-xl grid-cols-[11rem_minmax(0,1fr)] items-center gap-x-3 gap-y-2">
              <span className="text-xs font-semibold uppercase text-foreground">
                Proveedor
              </span>
              <div className="min-w-0">
                <Select
                  value={proveedorId ?? ""}
                  onValueChange={(value) => setProveedorId(value)}
                >
                  <SelectTrigger className={cn(SELECT_TRIGGER_FILTER_CLASS, "h-10")}>
                    <SelectValue placeholder="SELECCIONAR" />
                  </SelectTrigger>
                  <SelectContent
                    position="popper"
                    side="bottom"
                    align="start"
                    className="select-content-filtro"
                  >
                    {proveedoresConCoefMayorAUno.map((item) => (
                      <SelectItem key={item.id} value={item.id}>
                        {item.prefijo ? `[${item.prefijo}] ` : `[${item.codigoUnico}] `}
                        {item.nombre}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <span className="text-xs font-semibold uppercase text-foreground">
                Px. Compra
              </span>
              <MontoArInput
                valueNormalized={pxCompraNorm}
                onValueNormalizedChange={setPxCompraNorm}
                className="h-10"
                aria-label="Px. Compra"
              />

              <span className="text-xs font-semibold uppercase text-foreground">
                Tienda - Px Lista General
              </span>
              <div className={VALOR_CALCULADO_TINTOMETRICO_CLASS}>
                {pxListaGeneral}
              </div>

              <span className="text-xs font-semibold uppercase text-foreground">
                Tienda - Px Lista Mayorista
              </span>
              <div className={VALOR_CALCULADO_TINTOMETRICO_CLASS}>
                {pxListaMayorista}
              </div>
            </div>
          </div>
        </section>
      </ClassicFilteredTableLayout>
    </div>
  );
}
