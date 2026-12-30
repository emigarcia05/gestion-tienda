"use client";

import { useEffect, useMemo, useState } from "react";
import { Dialog } from "@/components/ui/dialog";
import AppModal from "@/components/shared/AppModal";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Check, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  TABLE_ROW_ACTION_ICON_CLASS,
  BLOCK_TRUNCATE_CLASS,
  FLEX_W_FULL_FLEX_WRAP_ITEMS_CENTER_JUSTIFY_END_GAP_2_CLASS,
  LOADER_H4_SPIN_CLASS,
  PT_4_PB_3_CLASS,
  TEXT_SM_LEADING_SNUG_FOREGROUND_CLASS,
  CELDA_CENTRO_TABULAR_CLASS,
  FLEX_COL_GAP_2_CLASS,
  FLEX_H_FULL_W_FULL_CENTER_CLASS,
  FONT_SEMIBOLD_PRIMARY_CLASS,
  TABLE_W_FULL_FIXED_CLASS,
  W_35REM_TEXT_CENTER_CLASS,
  W_45_TEXT_CENTER_CLASS,
  MIN_H_0_OVERFLOW_HIDDEN_ROUNDED_LG_BORDER_BG_CLASS,
  FLEX_MIN_H_0_COL_GAP_4_CLASS,
} from "@/lib/ui-classes";
import type { ReposicionProveedorPrioritarioItem } from "@/services/pedidosEnvio.service";

export type ReposicionProveedorPrioritarioSeleccion = {
  idItemPedidoEnvio: string;
  proveedorPrioritarioId: string;
};

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  items: ReposicionProveedorPrioritarioItem[];
  /** Proveedor elegido en Generar Pedido (destino del pedido actual). */
  proveedorPedidoEtiqueta: string;
  pending?: boolean;
  onConfirmar: (seleccionados: ReposicionProveedorPrioritarioSeleccion[]) => void | Promise<void>;
}

function etiquetaProveedor(prefijo: string, nombre: string): string {
  const p = prefijo.trim();
  const n = nombre.trim();
  if (p && n) return `[${p}] ${n}`;
  return n || p || "—";
}

/**
 * Modal previo a generar pedido de reposición: ofrece incluir ítems cuyo proveedor
 * prioritario (menor costo comparable) es distinto al proveedor elegido en el modal.
 */
export default function ReposicionProveedorPrioritarioModal({
  open,
  onOpenChange,
  items,
  proveedorPedidoEtiqueta,
  pending,
  onConfirmar,
}: Props) {
  const [seleccionados, setSeleccionados] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (!open) return;
    queueMicrotask(() => setSeleccionados(new Set()));
  }, [items, open]);

  const gruposPorProveedor = useMemo(() => {
    const map = new Map<
      string,
      { etiqueta: string; items: ReposicionProveedorPrioritarioItem[] }
    >();
    for (const item of items) {
      const key = item.proveedorPrioritarioId;
      const etiqueta = etiquetaProveedor(
        item.proveedorPrioritarioPrefijo,
        item.proveedorPrioritarioNombre
      );
      const grupo = map.get(key) ?? { etiqueta, items: [] };
      grupo.items.push(item);
      map.set(key, grupo);
    }
    return [...map.values()];
  }, [items]);

  function toggleItem(id: string) {
    setSeleccionados((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function buildSeleccion(): ReposicionProveedorPrioritarioSeleccion[] {
    return items
      .filter((it) => seleccionados.has(it.idItemPedidoEnvio))
      .map((it) => ({
        idItemPedidoEnvio: it.idItemPedidoEnvio,
        proveedorPrioritarioId: it.proveedorPrioritarioId,
      }));
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <AppModal
        title="Productos Asignados a Otro Proveedor"
        size="lg"
        className="max-w-[50.4rem]"
        padding="sm"
        scrollBody={false}
        headerClassName={PT_4_PB_3_CLASS}
        footerClassName="py-3"
        actions={
          <div className={FLEX_W_FULL_FLEX_WRAP_ITEMS_CENTER_JUSTIFY_END_GAP_2_CLASS}>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={pending}
            >
              Cancelar
            </Button>
            <Button
              type="button"
              variant="default"
              disabled={pending}
              onClick={() => void onConfirmar(buildSeleccion())}
            >
              {pending ? <Loader2 className={LOADER_H4_SPIN_CLASS} /> : "Generar Pedido"}
            </Button>
          </div>
        }
      >
        <div className={FLEX_MIN_H_0_COL_GAP_4_CLASS}>
          {gruposPorProveedor.map((grupo) => (
            <div key={grupo.etiqueta} className={FLEX_COL_GAP_2_CLASS}>
              <p className={TEXT_SM_LEADING_SNUG_FOREGROUND_CLASS}>
                Estos productos están asignados a{" "}
                <strong className={FONT_SEMIBOLD_PRIMARY_CLASS}>{grupo.etiqueta}</strong>, pero por
                temas de stock y logística podés incluirlos en el pedido de{" "}
                <strong className={FONT_SEMIBOLD_PRIMARY_CLASS}>{proveedorPedidoEtiqueta}</strong>.
              </p>
            </div>
          ))}

          <div className={MIN_H_0_OVERFLOW_HIDDEN_ROUNDED_LG_BORDER_BG_CLASS}>
            <div className="max-h-[min(50vh,24rem)] overflow-y-auto">
              <Table variant="compact" className={TABLE_W_FULL_FIXED_CLASS}>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead className={W_35REM_TEXT_CENTER_CLASS}>
                      <Check
                        className="mx-auto h-4 w-4 shrink-0 text-primary-foreground"
                        aria-hidden
                      />
                      <span className="sr-only">Incluir</span>
                    </TableHead>
                    <TableHead>DESCRIPCIÓN</TableHead>
                    <TableHead className={W_45_TEXT_CENTER_CLASS}>CANT.</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {items.map((item) => {
                    const seleccionado = seleccionados.has(item.idItemPedidoEnvio);
                    return (
                      <TableRow
                        key={item.idItemPedidoEnvio}
                        data-state={seleccionado ? "selected" : undefined}
                        className={cn(
                          seleccionado &&
                            "bg-primary/15 odd:bg-primary/15 even:bg-primary/15 hover:!bg-primary/20"
                        )}
                      >
                        <TableCell className="celda-datos celda-datos--accion-relleno-fila w-[3.5rem]">
                          <div className={FLEX_H_FULL_W_FULL_CENTER_CLASS}>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              onClick={() => toggleItem(item.idItemPedidoEnvio)}
                              disabled={pending}
                              className={cn(
                                "tabla-check-toggle tabla-check-toggle--alto-fila shrink-0",
                                seleccionado &&
                                  "border-primary !bg-primary !text-primary-foreground hover:!bg-primary/90 hover:!text-primary-foreground [&_svg]:!text-primary-foreground"
                              )}
                              aria-pressed={seleccionado}
                              aria-label={
                                seleccionado
                                  ? `Quitar ${item.descripcion} del pedido de ${proveedorPedidoEtiqueta}`
                                  : `Incluir ${item.descripcion} en el pedido de ${proveedorPedidoEtiqueta}`
                              }
                              title={seleccionado ? "Quitar" : "Incluir"}
                            >
                              {seleccionado ? (
                                <Check className={TABLE_ROW_ACTION_ICON_CLASS} aria-hidden />
                              ) : null}
                            </Button>
                          </div>
                        </TableCell>
                        <TableCell
                          className="celda-datos min-w-0 text-left"
                          title={item.descripcion}
                        >
                          <span className={BLOCK_TRUNCATE_CLASS}>{item.descripcion}</span>
                        </TableCell>
                        <TableCell className={CELDA_CENTRO_TABULAR_CLASS}>
                          {item.cantPedir}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          </div>
        </div>
      </AppModal>
    </Dialog>
  );
}
