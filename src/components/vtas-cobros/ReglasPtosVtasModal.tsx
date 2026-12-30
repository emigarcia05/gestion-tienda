"use client";

import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import AppModal from "@/components/shared/AppModal";
import {
  PTO_VTA_REGLA_AMBITO_TITULO,
  PTO_VTA_REGLAS,
  type PtoVtaReglaAmbito,
} from "@/lib/ptoVtaReglas";
import {
  FLEX_COL_GAP_1_CLASS,
  FLEX_COL_GAP_3_CLASS,
  FLEX_COL_GAP_4_TEXT_SM_FOREGROUND_CLASS,
  FONT_NORMAL_FOREGROUND_CLASS,
  FONT_SEMIBOLD_TRACKING_WIDE_CLASS,
} from "@/lib/ui-classes";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

function ambitosEnOrden(): PtoVtaReglaAmbito[] {
  const vistos: PtoVtaReglaAmbito[] = [];
  for (const regla of PTO_VTA_REGLAS) {
    if (!vistos.includes(regla.ambito)) vistos.push(regla.ambito);
  }
  return vistos;
}

/**
 * Modal **Reglas Ptos. Vtas.**: resumen ordenado de elección de punto de venta.
 */
export default function ReglasPtosVtasModal({ open, onOpenChange }: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <AppModal
        size="md"
        padding="sm"
        title="REGLAS PTOS. VTAS."
        actions={
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cerrar
          </Button>
        }
      >
        <div className={FLEX_COL_GAP_4_TEXT_SM_FOREGROUND_CLASS}>
          <p className="text-muted-foreground">
            El punto de venta del comprobante se determina con estas reglas, en orden.
          </p>
          {ambitosEnOrden().map((ambito, iAmbito) => {
            const tituloAmbito = PTO_VTA_REGLA_AMBITO_TITULO[ambito];
            const reglas = PTO_VTA_REGLAS.filter((r) => r.ambito === ambito);
            return (
              <section
                key={ambito}
                className={FLEX_COL_GAP_3_CLASS}
                aria-labelledby={tituloAmbito ? `reglas-pto-vta-${ambito}` : undefined}
              >
                {iAmbito > 0 ? <hr className="border-border" /> : null}
                {tituloAmbito ? (
                  <h3
                    id={`reglas-pto-vta-${ambito}`}
                    className={FONT_SEMIBOLD_TRACKING_WIDE_CLASS}
                  >
                    {tituloAmbito}
                  </h3>
                ) : null}
                <ol className="list-none space-y-3 pl-0">
                  {reglas.map((regla) => (
                    <li key={regla.id} className={FLEX_COL_GAP_1_CLASS}>
                      <p className="font-semibold">
                        {regla.orden}. {regla.titulo}
                      </p>
                      <p className={FONT_NORMAL_FOREGROUND_CLASS}>{regla.resumen}</p>
                    </li>
                  ))}
                </ol>
              </section>
            );
          })}
        </div>
      </AppModal>
    </Dialog>
  );
}
