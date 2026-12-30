"use client";

import { Loader2, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { TableEmptyState } from "@/components/shared/TableEmptyState";
import {
  costoProductoCompuesto,
  formatCantidadComponenteInput,
  parseCantidadComponente,
  type ComponenteCompuestoItem,
} from "@/lib/productoCompuesto";
import { fmtPrecio } from "@/lib/format";
import {
  BLOCK_TRUNCATE_TEXT_XS_CLASS,
  CELDA_CENTRO_CLASS,
  CELDA_DATOS_MIN_W_0_CLASS,
  CELDA_NUMERO_CENTRO_CLASS,
  FLEX_ITEMS_CENTER_JUSTIFY_CENTER_GAP_2_PY_3_XS_MUTED_CLASS,
  H_8_TEXT_CENTER_TABULAR_CLASS,
  LOADER_H4_SPIN_CLASS,
  SUB_ROW_ICON_BTN_CLASS,
  TABLE_W_FULL_FIXED_CLASS,
  W_14_TEXT_CENTER_CLASS,
  W_20_TEXT_CENTER_CLASS,
  W_28_TEXT_CENTER_CLASS,
} from "@/lib/ui-classes";

/** Fila en edición: `cantidadInput` es el texto del input (`0,005`). */
export type FilaComponente = ComponenteCompuestoItem & { cantidadInput: string };

export function aFilaComponente(c: ComponenteCompuestoItem): FilaComponente {
  return { ...c, cantidadInput: formatCantidadComponenteInput(c.cantidad) };
}

/**
 * Tabla de componentes de un producto compuesto (Editar producto y Agregar Item):
 * COD. · DESCRIPCIÓN · CANT. · COSTO UN. · SUBTOTAL · quitar, con pie COSTO COMPUESTO.
 */
export default function TablaComponentesCompuesto({
  filas,
  cargando = false,
  bloqueado,
  puedeQuitar = true,
  onCantidadChange,
  onCantidadBlur,
  onQuitar,
}: {
  filas: FilaComponente[];
  cargando?: boolean;
  bloqueado: boolean;
  puedeQuitar?: boolean;
  onCantidadChange: (codTienda: string, valor: string) => void;
  onCantidadBlur?: (codTienda: string) => void;
  onQuitar: (codTienda: string) => void;
}) {
  const costoTotal = costoProductoCompuesto(
    filas.map((f) => ({ cantidad: parseCantidadComponente(f.cantidadInput) ?? 0, costoUnitario: f.costoUnitario }))
  );

  return (
    <Table variant="compact" scrollX={false} className={TABLE_W_FULL_FIXED_CLASS}>
      <TableHeader>
        <TableRow className="hover:bg-transparent">
          <TableHead className={W_20_TEXT_CENTER_CLASS}>COD.</TableHead>
          <TableHead>DESCRIPCIÓN</TableHead>
          <TableHead className={W_20_TEXT_CENTER_CLASS}>CANT.</TableHead>
          <TableHead className={W_28_TEXT_CENTER_CLASS}>COSTO UN.</TableHead>
          <TableHead className={W_28_TEXT_CENTER_CLASS}>SUBTOTAL</TableHead>
          <TableHead className={W_14_TEXT_CENTER_CLASS} aria-label="Quitar" />
        </TableRow>
      </TableHeader>
      <TableBody>
        {cargando ? (
          <TableRow className="hover:bg-transparent">
            <TableCell colSpan={6}>
              <div className={FLEX_ITEMS_CENTER_JUSTIFY_CENTER_GAP_2_PY_3_XS_MUTED_CLASS}>
                <Loader2 className={LOADER_H4_SPIN_CLASS} aria-hidden />
                Cargando componentes...
              </div>
            </TableCell>
          </TableRow>
        ) : filas.length === 0 ? (
          <TableRow className="hover:bg-transparent">
            <TableCell colSpan={6}>
              <TableEmptyState message="SIN COMPONENTES." placement="panel" />
            </TableCell>
          </TableRow>
        ) : (
          filas.map((f) => (
            <TableRow key={f.codTienda}>
              <TableCell className="celda-datos celda-mono text-center text-xs">{f.codTienda}</TableCell>
              <TableCell className={CELDA_DATOS_MIN_W_0_CLASS}>
                <span className={BLOCK_TRUNCATE_TEXT_XS_CLASS} title={f.descripcion}>
                  {f.descripcion}
                </span>
              </TableCell>
              <TableCell className={CELDA_CENTRO_CLASS}>
                <Input
                  value={f.cantidadInput}
                  onChange={(e) => onCantidadChange(f.codTienda, e.target.value)}
                  onBlur={onCantidadBlur ? () => onCantidadBlur(f.codTienda) : undefined}
                  inputMode="decimal"
                  className={H_8_TEXT_CENTER_TABULAR_CLASS}
                  aria-label={`Cantidad de ${f.descripcion || f.codTienda}`}
                  disabled={bloqueado}
                />
              </TableCell>
              <TableCell className={CELDA_NUMERO_CENTRO_CLASS}>
                ${fmtPrecio(f.costoUnitario)}
              </TableCell>
              <TableCell className={CELDA_NUMERO_CENTRO_CLASS}>
                ${fmtPrecio((parseCantidadComponente(f.cantidadInput) ?? 0) * f.costoUnitario)}
              </TableCell>
              <TableCell className="text-center">
                {puedeQuitar ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className={SUB_ROW_ICON_BTN_CLASS}
                    aria-label={`Quitar ${f.descripcion || f.codTienda}`}
                    disabled={bloqueado}
                    onClick={() => onQuitar(f.codTienda)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                ) : null}
              </TableCell>
            </TableRow>
          ))
        )}
      </TableBody>
      <TableFooter>
        <TableRow className="hover:bg-transparent">
          <TableCell colSpan={4} className="text-right text-xs font-bold uppercase">
            COSTO COMPUESTO
          </TableCell>
          <TableCell className="celda-numero tabular-nums text-center font-bold">
            ${fmtPrecio(costoTotal)}
          </TableCell>
          <TableCell />
        </TableRow>
      </TableFooter>
    </Table>
  );
}
