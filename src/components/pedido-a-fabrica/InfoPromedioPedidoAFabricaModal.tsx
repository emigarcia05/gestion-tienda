"use client";

import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import AppModal from "@/components/shared/AppModal";
import { formatIsoYmdDdMmYyyyArgentina } from "@/lib/fechaArgentina";
import {
  calcularFechaLlegadaPedidoIso,
  calcularFechaStockeoPedidoIso,
  normalizarFechaPedidoPedidoAFabrica,
} from "@/lib/pedidoAFabricaPromVta";
import {
  FLEX_COL_GAP_1_CLASS,
  FLEX_COL_GAP_2_CLASS,
  FLEX_COL_GAP_4_TEXT_SM_FOREGROUND_CLASS,
  FONT_NORMAL_FOREGROUND_CLASS,
  FONT_SEMIBOLD_TRACKING_WIDE_CLASS,
} from "@/lib/ui-classes";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** `YYYY-MM-DD` del filtro **FECHA DE PEDIDO** (vacío → hoy AR en fórmulas). */
  fechaPedidoIso: string;
  tiempoEntregaEnDias?: number | null;
  tiempoStockeo?: number | null;
}

function FormulaLine({
  left,
  right,
}: {
  left: ReactNode;
  right: ReactNode;
}) {
  return (
    <li className="flex flex-wrap gap-x-1">
      <span className="font-semibold shrink-0">{left}</span>
      <span className={FONT_NORMAL_FOREGROUND_CLASS}>= {right}</span>
    </li>
  );
}

/**
 * Modal **Info Formulas** (Pedido A Fáb.): PROM. VTA., fechas y cant. sugerida.
 */
export default function InfoPromedioPedidoAFabricaModal({
  open,
  onOpenChange,
  fechaPedidoIso,
  tiempoEntregaEnDias = null,
  tiempoStockeo = null,
}: Props) {
  const fechaPedido = normalizarFechaPedidoPedidoAFabrica(fechaPedidoIso);
  const fechaLlegada = calcularFechaLlegadaPedidoIso(
    fechaPedido,
    tiempoEntregaEnDias
  );
  const fechaStockeo = calcularFechaStockeoPedidoIso(
    fechaPedido,
    tiempoEntregaEnDias,
    tiempoStockeo
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <AppModal
        size="md"
        padding="sm"
        title="INFO FORMULAS"
        actions={
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cerrar
          </Button>
        }
      >
        <div className={FLEX_COL_GAP_4_TEXT_SM_FOREGROUND_CLASS}>
          <section className={FLEX_COL_GAP_2_CLASS} aria-labelledby="info-formulas-prom-vta">
            <h3 id="info-formulas-prom-vta" className={FONT_SEMIBOLD_TRACKING_WIDE_CLASS}>
              PROM. VTA.
            </h3>
            <p className="rounded-md border border-border bg-muted/40 px-3 py-2 text-xs">
              PROM. VTA. es el ritmo por día hábil del ítem. Los datos válidos
              empiezan en noviembre 2026. El mes en curso hasta hoy se divide
              por los días hábiles ya transcurridos. Si el ítem no vendió, usa
              el mes anterior. Domingo y feriado cerrado pesan 0. Sábado y
              feriado a medio día pesan 0,5. Lunes a viernes pesan 1.
              El detalle muestra 1 decimal; CANT. SUG. usa el promedio sin
              redondear.
            </p>
          </section>

          <hr className="border-border" />

          <section className={FLEX_COL_GAP_2_CLASS} aria-labelledby="info-formulas-fechas">
            <h3 id="info-formulas-fechas" className={FONT_SEMIBOLD_TRACKING_WIDE_CLASS}>
              FECHAS
            </h3>
            <ul className="list-none space-y-1 pl-0">
              <FormulaLine
                left="Fecha Pedido"
                right={
                  <>
                    filtro FECHA DE PEDIDO (
                    {formatIsoYmdDdMmYyyyArgentina(fechaPedido)}
                    {fechaPedidoIso.trim() === "" ||
                    !/^\d{4}-\d{2}-\d{2}$/.test(fechaPedidoIso.trim())
                      ? "; vacío → hoy AR"
                      : ""}
                    )
                  </>
                }
              />
              <FormulaLine
                left="Fecha Llegada Pedido"
                right={
                  <>
                    Fecha Pedido + tiempo_entrega_en_dias (
                    {formatIsoYmdDdMmYyyyArgentina(fechaLlegada)})
                  </>
                }
              />
              <FormulaLine
                left="Días Provisión Hasta Llegada"
                right="días entre hoy (AR) y Fecha Llegada Pedido (mínimo 0)"
              />
              <FormulaLine
                left="Fecha Stockeo"
                right={
                  fechaStockeo != null ? (
                    <>
                      Fecha Llegada Pedido + Tiempo Stockeo en días calendario (
                      {formatIsoYmdDdMmYyyyArgentina(fechaStockeo)})
                    </>
                  ) : (
                    "Fecha Llegada Pedido + Tiempo Stockeo (días calendario)"
                  )
                }
              />
            </ul>
          </section>

          <hr className="border-border" />

          <section
            className={FLEX_COL_GAP_2_CLASS}
            aria-labelledby="info-formulas-stock"
          >
            <h3 id="info-formulas-stock" className={FONT_SEMIBOLD_TRACKING_WIDE_CLASS}>
              STOCK Y CANT. SUGERIDA
            </h3>
            <ul className="list-none space-y-1 pl-0">
              <FormulaLine
                left="Stock Actual En Días"
                right="Stock Actual En Unidades / Prom. Vta. P/ Día hábil (redondeo; vacío si prom = 0)"
              />
              <FormulaLine
                left="Stock Hasta Llegada De Pedido"
                right="Stock Actual − (Días hábiles hasta la llegada × Prom. Vta.)"
              />
              <FormulaLine
                left="Stock Quebrado"
                right="UN. ACT. ≤ 0 o Stock Hasta Llegada De Pedido ≤ 0 (filtro STOCK QUEBRADO)"
              />
              <FormulaLine
                left="Prod. Vinculado"
                right="Hay vínculo lista proveedor ↔ prod_lista por cod_tienda (filtro SI/NO)"
              />
              <FormulaLine
                left="Pedido"
                right="CANT. PED. > 0 (filtro PEDIDO SI/NO)"
              />
              <FormulaLine
                left="Tiempo Stockeo"
                right="días calendario (filtro TIEMPO STOCKEO). La demanda cuenta el peso hábil de esos días"
              />
              <FormulaLine
                left="Stock Para Tiempo Stockeo"
                right="Días hábiles de Tiempo Stockeo × Prom. Vta. total"
              />
            </ul>
            <div className={FLEX_COL_GAP_1_CLASS}>
              <p className="font-semibold">Cant. Sugerida:</p>
              <ul className="list-none space-y-1 pl-4">
                <li>
                  <span className="font-semibold">
                    Si Stock a Fecha Llegada ≤ 0
                  </span>
                  {" → "}
                  Stock Para Tiempo Stockeo
                </li>
                <li>
                  <span className="font-semibold">
                    Si Stock a Fecha Llegada &gt; 0
                  </span>
                  {" → "}
                  Stock Para Tiempo Stockeo − Stock a Fecha Llegada (piso 0)
                </li>
                <li>
                  <span className="font-semibold">UNIDAD</span>
                  {" → "}
                  techo al entero siguiente (6,7 → 7)
                </li>
                <li>
                  <span className="font-semibold">BULTO</span>
                  {" → "}
                  techo al próximo múltiplo del bulto (6,7 y bulto 12 → 12). Sin
                  bulto: vacío
                </li>
              </ul>
            </div>
          </section>
        </div>
      </AppModal>
    </Dialog>
  );
}
