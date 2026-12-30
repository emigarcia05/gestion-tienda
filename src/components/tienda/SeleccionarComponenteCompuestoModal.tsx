"use client";

import { useEffect, useState } from "react";
import { Loader2, Plus, Search } from "lucide-react";
import { toast } from "sonner";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import AppModal from "@/components/shared/AppModal";
import { buscarComponentesCandidatosAction } from "@/actions/listaProductos";
import type { ComponenteCandidatoItem } from "@/lib/productoCompuesto";
import { fmtPrecio } from "@/lib/format";
import {
  FLEX_COL_GAP_4_CLASS,
  GESTIONAR_LIST_ROW_CLASS,
  GESTIONAR_LIST_UL_CLASS,
  H_10_PL_9_CLASS,
  LIST_ROW_ICON_BTN_CLASS,
  LOADER_H4_SPIN_CLASS,
  MIN_H_12REM_CLASS,
  MIN_W_0_FLEX_1_TEXT_LEFT_CLASS,
  SEARCH_ICON_ABS_LEFT_3_CLASS,
  TEXT_SM_MUTED_CLASS,
  TEXT_XS_MUTED_CLASS,
  TRUNCATE_FONT_MEDIUM_FOREGROUND_CLASS,
} from "@/lib/ui-classes";

const BUSQUEDA_DEBOUNCE_MS = 300;

/**
 * Buscador de componentes para un producto compuesto: ítems de `prod_lista` que no son compuestos,
 * distintos del compuesto y no agregados todavía. Montar solo con el modal abierto.
 * `codTienda` null = compuesto todavía sin crear (Agregar Item).
 */
export default function SeleccionarComponenteCompuestoModal({
  codTienda,
  excluir,
  onSeleccionar,
  onClose,
}: {
  codTienda: string | null;
  excluir: string[];
  onSeleccionar: (item: ComponenteCandidatoItem) => void;
  onClose: () => void;
}) {
  const [busqueda, setBusqueda] = useState("");
  const [cargando, setCargando] = useState(true);
  const [candidatos, setCandidatos] = useState<ComponenteCandidatoItem[]>([]);

  useEffect(() => {
    let activo = true;
    const timer = setTimeout(() => {
      setCargando(true);
      void buscarComponentesCandidatosAction({ codTienda, q: busqueda }).then((res) => {
        if (!activo) return;
        if (res.ok) setCandidatos(res.data);
        else toast.error(res.error);
        setCargando(false);
      });
    }, BUSQUEDA_DEBOUNCE_MS);
    return () => {
      activo = false;
      clearTimeout(timer);
    };
  }, [codTienda, busqueda]);

  const visibles = candidatos.filter((c) => !excluir.includes(c.codTienda));

  return (
    <Dialog open onOpenChange={(next) => !next && onClose()}>
      <AppModal
        title="Agregar Componente"
        size="lg"
        className="max-w-xl"
        scrollBody
        hideBodyScrollbars
        actions={
          <Button type="button" variant="outline" onClick={onClose}>
            Cerrar
          </Button>
        }
      >
        <div className={FLEX_COL_GAP_4_CLASS}>
          <div className="relative">
            <Search className={SEARCH_ICON_ABS_LEFT_3_CLASS} />
            <Input
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder="BUSCAR POR DESCRIPCIÓN O CÓDIGO..."
              className={H_10_PL_9_CLASS}
              aria-label="Buscar producto"
              autoFocus
            />
          </div>
          <div className={MIN_H_12REM_CLASS}>
            {cargando ? (
              <p className="flex items-center gap-2 text-sm text-muted-foreground">
                <Loader2 className={LOADER_H4_SPIN_CLASS} aria-hidden />
                Buscando...
              </p>
            ) : visibles.length === 0 ? (
              <p className={TEXT_SM_MUTED_CLASS}>Ningún producto coincide con la búsqueda.</p>
            ) : (
              <ul className={GESTIONAR_LIST_UL_CLASS}>
                {visibles.map((c) => (
                  <li
                    key={c.codTienda}
                    className={GESTIONAR_LIST_ROW_CLASS}
                  >
                    <div className={MIN_W_0_FLEX_1_TEXT_LEFT_CLASS}>
                      <p className={TRUNCATE_FONT_MEDIUM_FOREGROUND_CLASS} title={c.descripcion}>
                        {c.descripcion || c.codTienda}
                      </p>
                      <p className={TEXT_XS_MUTED_CLASS}>
                        {c.codTienda} · COSTO <span className="tabular-nums">${fmtPrecio(c.costoUnitario)}</span>
                      </p>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className={LIST_ROW_ICON_BTN_CLASS}
                      aria-label={`Agregar ${c.descripcion || c.codTienda}`}
                      onClick={() => onSeleccionar(c)}
                    >
                      <Plus className="h-4 w-4" />
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </AppModal>
    </Dialog>
  );
}
