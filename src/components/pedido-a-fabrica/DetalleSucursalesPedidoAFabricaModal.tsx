"use client";

import { useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import AppModal from "@/components/shared/AppModal";
import {
  CELDA_NUMERO_CENTRO_CLASS,
  BLOCK_TRUNCATE_CLASS,
  CELDA_DATOS_MIN_W_0_CLASS,
  MIN_W_0_ALIGN_MIDDLE_CLASS,
  TABLA_BLOQUE_SECUNDARIO_HEAD_CENTER_CLASS,
  TEXT_SM_MUTED_CLASS,
} from "@/lib/ui-classes";

import { cn } from "@/lib/utils";
import { redondearCantidadUnDecimal } from "@/lib/cantidadUnDecimal";
import { fmtCantidad, fmtCelda } from "@/lib/format";
import { sucursalPedidoAFabricaTieneDeposito } from "@/lib/pedidoAFabricaPromVta";
import type {
  ProductoPedidoAFabricaItem,
  SucursalPedidoAFabrica,
} from "@/services/pedidoAFabrica.service";

export type DetalleSucursalesPedidoAFabricaVariante = "promedio" | "stock";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  producto: ProductoPedidoAFabricaItem | null;
  sucursales: SucursalPedidoAFabrica[];
  /** `stock` = UN. ACT. por depósito/sucursal; `promedio` = PROM. VTA POR DÍA. */
  variante?: DetalleSucursalesPedidoAFabricaVariante;
}

interface FilaSucursalDetalle {
  id: string;
  nombre: string;
  promVtaPorDia: number | null;
  stockActual: number | null;
}

function fmtPromVtaUnDecimal(n: number | null | undefined): string {
  if (n == null || Number.isNaN(n)) return "";
  return n.toLocaleString("es-AR", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });
}

/**
 * Detalle por sucursal de un ítem Pedido A Fáb.
 * `promedio`: **SUCURSALES** + **PROM. VTA POR DÍA**.
 * `stock`: **SUCURSALES** (cada una es depósito) + **UN. ACT.** (`stock_movimientos`).
 * Ambos con fila **TOTAL**.
 */
export default function DetalleSucursalesPedidoAFabricaModal({
  open,
  onOpenChange,
  producto,
  sucursales,
  variante = "promedio",
}: Props) {
  const esStock = variante === "stock";
  const titulo = producto?.descripcion?.trim()
    ? producto.descripcion
    : "Detalle por sucursal";

  const { filas, total } = useMemo(() => {
    const sucursalesFilas = esStock
      ? sucursales.filter(sucursalPedidoAFabricaTieneDeposito)
      : sucursales;
    if (!producto || sucursalesFilas.length === 0) {
      return { filas: [] as FilaSucursalDetalle[], total: null };
    }

    const filasCalc: FilaSucursalDetalle[] = sucursalesFilas.map((s) => {
      const datos = producto.porSucursal[s.id];
      return {
        id: s.id,
        nombre: s.nombre.toLocaleUpperCase("es"),
        promVtaPorDia: datos?.promVta ?? null,
        stockActual: datos?.stockActual ?? null,
      };
    });

    const promsValidos = filasCalc
      .map((f) => f.promVtaPorDia)
      .filter((v): v is number => v != null && !Number.isNaN(v));
    const totalPromVtaPorDia =
      promsValidos.length > 0
        ? redondearCantidadUnDecimal(promsValidos.reduce((acc, n) => acc + n, 0))
        : null;
    const stocksValidos = filasCalc
      .map((f) => f.stockActual)
      .filter((v): v is number => v != null && !Number.isNaN(v));
    const totalStockActual =
      stocksValidos.length > 0
        ? stocksValidos.reduce((acc, n) => acc + n, 0)
        : null;

    return {
      filas: filasCalc,
      total: {
        promVtaPorDia: totalPromVtaPorDia,
        stockActual: totalStockActual,
      },
    };
  }, [producto, sucursales, esStock]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <AppModal
        size="lg"
        padding="sm"
        title={titulo}
        actions={
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cerrar
          </Button>
        }
      >
        {!producto || filas.length === 0 ? (
          <p className={TEXT_SM_MUTED_CLASS}>
            {esStock
              ? "No hay sucursales con depósito para mostrar."
              : "No hay sucursales de pedido para mostrar."}
          </p>
        ) : (
          <div className="contenedor-tabla-gestion no-scroll-x min-h-0">
            <Table variant="compact" scrollX={false}>
              <colgroup>
                <col style={{ width: "70%" }} />
                <col style={{ width: "30%" }} />
              </colgroup>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className={MIN_W_0_ALIGN_MIDDLE_CLASS}>
                    SUCURSALES
                  </TableHead>
                  <TableHead className={TABLA_BLOQUE_SECUNDARIO_HEAD_CENTER_CLASS}>
                    {esStock ? "UN. ACT." : "PROM. VTA POR DÍA"}
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filas.map((f) => (
                  <TableRow key={f.id}>
                    <TableCell className={CELDA_DATOS_MIN_W_0_CLASS}>
                      <span className={BLOCK_TRUNCATE_CLASS} title={f.nombre}>
                        {f.nombre}
                      </span>
                    </TableCell>
                    <TableCell
                      className={cn(
                        CELDA_NUMERO_CENTRO_CLASS,
                        "tabla-bloque-secundario-cell-divider"
                      )}
                    >
                      {esStock
                        ? fmtCantidad(f.stockActual)
                        : fmtPromVtaUnDecimal(f.promVtaPorDia)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
              {total ? (
                <TableFooter>
                  <TableRow className="bg-muted/50 hover:bg-muted/50 border-t-2 border-border">
                    <TableCell className="celda-datos min-w-0 font-bold uppercase">
                      TOTAL
                    </TableCell>
                    <TableCell
                      className={cn(
                        CELDA_NUMERO_CENTRO_CLASS,
                        "font-bold tabla-bloque-secundario-cell-divider"
                      )}
                    >
                      {esStock
                        ? fmtCelda(fmtCantidad(total.stockActual))
                        : fmtCelda(fmtPromVtaUnDecimal(total.promVtaPorDia))}
                    </TableCell>
                  </TableRow>
                </TableFooter>
              ) : null}
            </Table>
          </div>
        )}
      </AppModal>
    </Dialog>
  );
}
