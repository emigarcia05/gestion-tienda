"use client";

import { useEffect, useRef } from "react";
import { ArrowDown, ArrowUp, Plus } from "lucide-react";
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
import { cn } from "@/lib/utils";
import type { ProductoFacturaBusquedaItem } from "@/services/facturaProductos.service";
import { itemDesdeOpcionPrioridad } from "@/components/facturacion/FacturaProductoBusquedaLista";

function diferenciaPrecioPct(pxPropuesta: number, pxElegida: number): number | null {
  if (!(pxElegida > 0) || !Number.isFinite(pxPropuesta) || !Number.isFinite(pxElegida)) return null;
  return ((pxPropuesta - pxElegida) / pxElegida) * 100;
}

function fmtDiferenciaPct(valor: number): string {
  const absoluto = Math.abs(valor);
  const redondeado = Math.round(absoluto);
  return `${redondeado.toLocaleString("es-AR")}%`;
}

interface Props {
  item: ProductoFacturaBusquedaItem | null;
  onOpenChange: (open: boolean) => void;
  onElegir: (item: ProductoFacturaBusquedaItem) => void;
}

/** Alternativas de mejor prioridad antes de cargar el ítem en el comprobante. */
export default function FacturaPrioridadOfertaModal({
  item,
  onOpenChange,
  onElegir,
}: Props) {
  const continuarRef = useRef<HTMLButtonElement>(null);
  const abierto = item != null;
  const opciones = item?.prioridadVenta?.opciones ?? [];
  const categoriaNombre = item?.prioridadVenta?.categoriaNombre ?? "";
  const pxElegida = item?.pxLista ?? 0;

  useEffect(() => {
    if (!abierto) return;
    const id = requestAnimationFrame(() => continuarRef.current?.focus());
    return () => cancelAnimationFrame(id);
  }, [abierto]);

  return (
    <Dialog open={abierto && opciones.length > 0} onOpenChange={onOpenChange}>
      <AppModal
        size="xl"
        className="max-w-[72rem]"
        title="PROD. CON ALTERNATIVAS"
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
        <p className="mb-3 text-center text-sm font-semibold text-foreground">
          Por cuestiones de rentabilidad, en la categoria
          <br />
          {categoriaNombre}
          <br />
          es conveniente ofrecer:
        </p>
        <Table className="table-fixed" scrollX={false}>
          <colgroup>
            <col style={{ width: "12%" }} />
            <col style={{ width: "14%" }} />
            <col style={{ width: "36%" }} />
            <col style={{ width: "12%" }} />
            <col style={{ width: "14%" }} />
            <col style={{ width: "6%" }} />
            <col style={{ width: "6%" }} />
          </colgroup>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className="text-center">PRIORIDAD</TableHead>
              <TableHead className="text-center">RENTABILIDAD</TableHead>
              <TableHead className="text-center">DESCRIPCIÓN</TableHead>
              <TableHead className="text-center">PX LISTA</TableHead>
              <TableHead className="text-center">PX COMPARADO</TableHead>
              <TableHead className="text-center">STOCK</TableHead>
              <TableHead className="text-center">ACC.</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {opciones.map((opcion) => {
              const comoItem = itemDesdeOpcionPrioridad(opcion);
              const esActual = item != null && opcion.codTienda === item.codTienda;
              const diferencia = esActual ? null : diferenciaPrecioPct(opcion.pxLista, pxElegida);
              const masBarata = diferencia != null && diferencia < 0;
              const masCara = diferencia != null && diferencia > 0;
              const tono = masBarata ? "text-primary" : masCara ? "text-destructive" : "";
              return (
                <TableRow
                  key={`${opcion.orden}-${opcion.codTienda}`}
                  className={cn(esActual && "fila-opcion-actual")}
                >
                  <TableCell className="celda-datos font-bold">
                    {esActual ? "OPCION ACTUAL" : `PRIORIDAD ${opcion.orden}`}
                  </TableCell>
                  <TableCell className="celda-datos">{opcion.categoriaMc}</TableCell>
                  <TableCell className="celda-datos max-w-0">
                    <span className="block truncate" title={opcion.descripcion}>
                      {opcion.descripcion}
                    </span>
                  </TableCell>
                  <TableCell className="celda-datos celda-numero">{`$${fmtPrecio(opcion.pxLista)}`}</TableCell>
                  <TableCell className="celda-datos">
                    {diferencia == null ? null : (
                      <span
                        className={cn(
                          "inline-flex items-center justify-center gap-1 tabular-nums",
                          tono,
                        )}
                        aria-label={
                          masBarata
                            ? `${fmtDiferenciaPct(diferencia)} más barato que la opción elegida`
                            : masCara
                              ? `${fmtDiferenciaPct(diferencia)} más caro que la opción elegida`
                              : "Mismo precio que la opción elegida"
                        }
                      >
                        {masBarata ? <ArrowDown className="size-3.5 shrink-0" aria-hidden /> : null}
                        {masCara ? <ArrowUp className="size-3.5 shrink-0" aria-hidden /> : null}
                        {fmtDiferenciaPct(diferencia)}
                      </span>
                    )}
                  </TableCell>
                  <TableCell className="celda-datos celda-numero">{fmtCantidad(opcion.stock)}</TableCell>
                  <TableCell className="celda-datos text-center">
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
        <p className="mt-3 text-center text-sm text-foreground">
          Tomar esta información como sugerencia, la prioridad es{" "}
          <strong>satisfacer al cliente</strong>
        </p>
      </AppModal>
    </Dialog>
  );
}
