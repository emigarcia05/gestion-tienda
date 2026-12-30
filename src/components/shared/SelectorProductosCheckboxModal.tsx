"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Check, Search } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FiltroIndividualContainer } from "@/components/FilterBar";
import {
  tableEmptyStateContainerVariants,
  tableEmptyStateMessageVariants,
} from "@/components/shared/TableEmptyState";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";

import {
  CELDA_TEXT_LEFT_CLASS,
  RELATIVE_W_FULL_MIN_W_0_CLASS,
  MIN_H_0_FLEX_1_OVERFLOW_Y_AUTO_CLASS,
  HOVER_BG_TRANSPARENT_BG_MUTED_50_CLASS,
  MODAL_APP_HEADER_SHRINK_0_CLASS,
} from "@/lib/ui-classes";

export interface SelectorProductosCheckboxItem {
  id: string;
  descripcion: string;
  disabled?: boolean;
}

interface Props {
  open: boolean;
  title: string;
  q: string;
  onQChange: (q: string) => void;
  onDebouncedQ: (q: string) => void;
  loading: boolean;
  items: SelectorProductosCheckboxItem[];
  isSelected: (id: string) => boolean;
  onToggle: (id: string) => void;
  headerCheck?: ReactNode;
  confirmLabel: string;
  confirmDisabled: boolean;
  cancelDisabled?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
  onOpenChange: (open: boolean) => void;
}

function SelectorTablaMensaje({ children }: { children: string }) {
  return (
    <TableRow>
      <TableCell
        colSpan={2}
        className={tableEmptyStateContainerVariants({
          placement: "tableCell",
          textSize: "sm",
        })}
      >
        <span className={tableEmptyStateMessageVariants({ maxWidth: "full" })}>
          {children}
        </span>
      </TableCell>
    </TableRow>
  );
}

/** Cascarón `modal-app` con búsqueda, tabla de casillas y pie Cancelar / confirmar. */
export default function SelectorProductosCheckboxModal({
  open,
  title,
  q,
  onQChange,
  onDebouncedQ,
  loading,
  items,
  isSelected,
  onToggle,
  headerCheck,
  confirmLabel,
  confirmDisabled,
  cancelDisabled = false,
  onCancel,
  onConfirm,
  onOpenChange,
}: Props) {
  const [debouncedQ, setDebouncedQ] = useState("");

  useEffect(() => {
    const t = setTimeout(() => setDebouncedQ(q), 300);
    return () => clearTimeout(t);
  }, [q]);

  useEffect(() => {
    if (!open) return;
    onDebouncedQ(debouncedQ);
  }, [open, debouncedQ, onDebouncedQ]);

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) onCancel();
        else onOpenChange(next);
      }}
    >
      <DialogContent className="modal-app max-w-[40rem] w-[calc(100%-2rem)] max-h-[85vh] flex flex-col gap-0 p-0 overflow-hidden">
        <DialogHeader className={MODAL_APP_HEADER_SHRINK_0_CLASS}>
          <DialogTitle className="modal-app__title">{title}</DialogTitle>
        </DialogHeader>

        <div className="modal-app__content flex-1 min-h-0">
          <div className="modal-app__body flex flex-col flex-1 min-h-0 overflow-hidden px-6 py-4 gap-4">
            <div>
              <label className="text-sm font-medium text-foreground block mb-1">DESCRIPCIÓN</label>
              <FiltroIndividualContainer
                className="w-full"
                activo={!!q.trim()}
                onLimpiar={() => onQChange("")}
              >
                <div className={RELATIVE_W_FULL_MIN_W_0_CLASS}>
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
                  <Input
                    type="text"
                    placeholder="BUSCAR POR DESCRIPCIÓN O CÓDIGO..."
                    value={q}
                    onChange={(e) => onQChange(e.target.value)}
                    className="pl-9 input-filtro-unificado w-full"
                    autoFocus
                  />
                </div>
              </FiltroIndividualContainer>
            </div>

            <div className="border border-border rounded-lg flex-1 min-h-0 flex flex-col">
              <div className="shrink-0">
                <Table variant="compact">
                  <TableHeader>
                    <TableRow className={HOVER_BG_TRANSPARENT_BG_MUTED_50_CLASS}>
                      <TableHead className="w-12 text-xs">{headerCheck ?? " "}</TableHead>
                      <TableHead className="text-xs">DESCRIPCIÓN</TableHead>
                    </TableRow>
                  </TableHeader>
                </Table>
              </div>
              <div className={MIN_H_0_FLEX_1_OVERFLOW_Y_AUTO_CLASS}>
                <Table variant="compact">
                  <TableBody>
                    {loading ? <SelectorTablaMensaje>Cargando...</SelectorTablaMensaje> : null}
                    {!loading && items.length === 0 ? (
                      <SelectorTablaMensaje>Sin resultados</SelectorTablaMensaje>
                    ) : null}
                    {!loading
                      ? items.map((item) => {
                          const selected = isSelected(item.id);
                          const disabled = Boolean(item.disabled);
                          return (
                            <TableRow
                              key={item.id}
                              className={cn(
                                disabled && "opacity-50",
                                !disabled && "cursor-pointer hover:bg-muted/50"
                              )}
                              onClick={() => {
                                if (!disabled) onToggle(item.id);
                              }}
                            >
                              <TableCell className="celda-datos w-12 text-center">
                                <button
                                  type="button"
                                  className={cn(
                                    "selector-cuadro inline-flex items-center justify-center rounded border-2 transition-colors",
                                    selected && "selector-cuadro--selected"
                                  )}
                                  aria-label={selected ? "Deseleccionar" : "Seleccionar"}
                                  aria-checked={selected}
                                  role="checkbox"
                                  disabled={disabled}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    if (!disabled) onToggle(item.id);
                                  }}
                                >
                                  {selected ? (
                                    <Check className="h-3 w-3 text-primary-foreground" />
                                  ) : null}
                                </button>
                              </TableCell>
                              <TableCell className={CELDA_TEXT_LEFT_CLASS}>
                                {item.descripcion}
                              </TableCell>
                            </TableRow>
                          );
                        })
                      : null}
                  </TableBody>
                </Table>
              </div>
            </div>
          </div>

          <div className="modal-app__footer shrink-0 justify-end gap-2">
            <Button type="button" variant="outline" onClick={onCancel} disabled={cancelDisabled}>
              Cancelar
            </Button>
            <Button type="button" onClick={onConfirm} disabled={confirmDisabled}>
              {confirmLabel}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
