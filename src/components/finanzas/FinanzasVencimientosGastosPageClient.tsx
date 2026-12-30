"use client";

import { useMemo, useState } from "react";
import ClassicFilteredTableLayout from "@/components/shared/ClassicFilteredTableLayout";
import AppModal from "@/components/shared/AppModal";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { TablaFlujoDeFondoDetalleDia } from "@/components/finanzas/TablaFlujoDeFondo";
import TablaVencimientosGastosNoMercaderia from "@/components/finanzas/TablaVencimientosGastosNoMercaderia";
import type { ProveedorNoMercaderiaObligacionVencidaFila } from "@/services/finBalGastoMensualBalance.service";
import type { FlujoFondoDetalleDiaFila } from "@/services/vencimientosPorFecha.service";
import {
  FLEX_MIN_H_0_FLEX_1_COL_GAP_3_CLASS,
  FLEX_MIN_H_0_FLEX_1_COL_OVERFLOW_HIDDEN_CLASS,
  MIN_H_0_FLEX_1_CLASS,
} from "@/lib/ui-classes";

export interface FinanzasVencimientosGastosPageClientProps {
  proveedores: ProveedorNoMercaderiaObligacionVencidaFila[];
  detalleLineas: FlujoFondoDetalleDiaFila[];
}

export default function FinanzasVencimientosGastosPageClient({
  proveedores,
  detalleLineas,
}: FinanzasVencimientosGastosPageClientProps) {
  const [proveedorDetalle, setProveedorDetalle] = useState<string | null>(null);

  const filasDetalleProveedor = useMemo(() => {
    if (!proveedorDetalle) return [];
    return detalleLineas.filter((l) => l.proveedor === proveedorDetalle);
  }, [proveedorDetalle, detalleLineas]);

  return (
    <div className="area-page-shell">
      <ClassicFilteredTableLayout
        title="FIN & CONT."
        subtitle="Resumen Venc."
        className={MIN_H_0_FLEX_1_CLASS}
      >
        <div className={FLEX_MIN_H_0_FLEX_1_COL_OVERFLOW_HIDDEN_CLASS}>
          <TablaVencimientosGastosNoMercaderia
            filas={proveedores}
            onProveedorDoubleClick={(p) => setProveedorDetalle(p)}
          />
        </div>
      </ClassicFilteredTableLayout>

      <Dialog open={proveedorDetalle !== null} onOpenChange={(open) => !open && setProveedorDetalle(null)}>
        <AppModal
          title="Detalle De Vencimientos"
          size="lg"
          padding="sm"
          scrollBody={false}
          actions={
            <Button type="button" variant="outline" onClick={() => setProveedorDetalle(null)}>
              Cerrar
            </Button>
          }
        >
          <div className={FLEX_MIN_H_0_FLEX_1_COL_GAP_3_CLASS}>
            <TablaFlujoDeFondoDetalleDia
              filas={filasDetalleProveedor}
              emptyMessage="NO HAY OBLIGACIONES VENCIDAS PENDIENTES PARA ESTE PROVEEDOR."
            />
          </div>
        </AppModal>
      </Dialog>
    </div>
  );
}
