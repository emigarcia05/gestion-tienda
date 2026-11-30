"use client";

import { useEffect, useRef } from "react";
import { Plus } from "lucide-react";
import AppModal from "@/components/shared/AppModal";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { fmtCantidad } from "@/lib/cantidadUnDecimal";
import { fmtPrecio } from "@/lib/format";
import {
  porcentajeDescuentoParaProductoBusqueda,
  pxConDescuento,
  type FacturaDescuentoEstado,
  type FacturaLineaLocal,
} from "@/lib/factura";
import type { ProductoFacturaBusquedaItem } from "@/services/facturaProductos.service";
import {
  itemDesdeOpcionPrioridad,
  opcionesPrioridadMejores,
} from "@/components/facturacion/FacturaProductoBusquedaLista";

interface Props {
  item: ProductoFacturaBusquedaItem | null;
  descuento: FacturaDescuentoEstado | null;
  lineas: readonly FacturaLineaLocal[];
  onOpenChange: (open: boolean) => void;
  onElegir: (item: ProductoFacturaBusquedaItem) => void;
}

/** Alternativas de mejor prioridad antes de cargar el ítem en el comprobante. */
export default function FacturaPrioridadOfertaModal({
  item,
  descuento,
  lineas,
  onOpenChange,
  onElegir,
}: Props) {
  const continuarRef = useRef<HTMLButtonElement>(null);
  const abierto = item != null;
  const opciones = item ? opcionesPrioridadMejores(item) : [];
  const frase = item
    ? `En la categoria ${item.prioridadVenta?.categoriaNombre ?? ""}, se puede ofrecer:`
    : "";

  useEffect(() => {
    if (!abierto) return;
    const id = requestAnimationFrame(() => continuarRef.current?.focus());
    return () => cancelAnimationFrame(id);
  }, [abierto]);

  return (
    <Dialog open={abierto && opciones.length > 0} onOpenChange={onOpenChange}>
      <AppModal
        size="xl"
        title={frase}
        padding="sm"
        actions={
          <Button
            ref={continuarRef}
            type="button"
            onClick={() => {
              if (!item) return;
              onElegir(item);
            }}
          >
            Continuar Con Opcion Elegida
          </Button>
        }
      >
        <Table scrollX={false}>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead>PRIORIDAD</TableHead>
              <TableHead>DESCRIPCIÓN</TableHead>
              <TableHead>PX LISTA</TableHead>
              <TableHead>PX C/ DESC.</TableHead>
              <TableHead>STOCK</TableHead>
              <TableHead>
                <span className="sr-only">Agregar</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {opciones.map((opcion) => {
              const comoItem = itemDesdeOpcionPrioridad(opcion);
              const pxDesc = pxConDescuento(
                opcion.pxLista,
                porcentajeDescuentoParaProductoBusqueda(comoItem, descuento, lineas)
              );
              return (
                <TableRow key={`${opcion.orden}-${opcion.codTienda}`} className="hover:bg-transparent">
                  <TableCell className="celda-datos">{`PRIORIDAD ${opcion.orden}`}</TableCell>
                  <TableCell className="celda-datos max-w-0">
                    <span className="block truncate" title={opcion.descripcion}>
                      {opcion.descripcion}
                    </span>
                  </TableCell>
                  <TableCell className="celda-datos celda-numero">{`$${fmtPrecio(opcion.pxLista)}`}</TableCell>
                  <TableCell className="celda-datos celda-numero">{`$${fmtPrecio(pxDesc)}`}</TableCell>
                  <TableCell className="celda-datos celda-numero">{fmtCantidad(opcion.stock)}</TableCell>
                  <TableCell className="celda-datos">
                    <Button
                      type="button"
                      size="icon-xs"
                      title="Agregar al comprobante"
                      aria-label={`Agregar ${opcion.descripcion} al comprobante`}
                      onClick={() => onElegir(comoItem)}
                    >
                      <Plus aria-hidden />
                    </Button>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </AppModal>
    </Dialog>
  );
}
