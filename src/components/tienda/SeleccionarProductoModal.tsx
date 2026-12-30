"use client";

import { useState, useEffect, useRef, useMemo, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Check, Loader2, Lock, Tag } from "lucide-react";
import { setProductoPropioTiendaAction } from "@/actions/tienda";
import { FiltroIndividualContainer } from "@/components/FilterBar";
import { getProveedores, listarProductosParaVincular } from "@/actions/vinculos";
import type { ProductoProveedorParaVincular } from "@/services/listaPrecios.service";
import {
  TableEmptyState,
  modalListLoadingVariants,
  tableEmptyStateContainerVariants,
  tableEmptyStateMessageVariants,
} from "@/components/shared/TableEmptyState";
import { etiquetaProveedorConPrefijo } from "@/lib/proveedorEtiqueta";
import {
  BLOCK_TRUNCATE_CLASS,
  BTN_PRIMARIO_GESTION_GAP_2_CLASS,
  CELDA_ACCION_RELLENO_W10_CENTRO_CLASS,
  CELDA_DATOS_MIN_W_0_CLASS,
  FLEX_1_MIN_H_0_OVERFLOW_Y_AUTO_BORDER_B_CLASS,
  FLEX_H_FULL_W_FULL_CENTER_CLASS,
  FLEX_ITEMS_CENTER_GAP_2_CLASS,
  FLEX_MIN_W_0_ITEMS_CENTER_GAP_2_CLASS,
  FONT_SEMIBOLD_FOREGROUND_CLASS,
  FONT_SEMIBOLD_PRIMARY_CLASS,
  HOVER_BG_TRANSPARENT_BORDER_B_0_CLASS,
  INPUT_FILTRO_W_FULL_CLASS,
  INPUT_FILTRO_W_FULL_MIN_W_0_CLASS,
  LOADER_H4_SPIN_CLASS,
  LOADER_H6_SPIN_CLASS,
  MODAL_APP_BODY_PX6_PT4_PB0_CLASS,
  MODAL_APP_CONTENT_FLEX_1_MIN_H_0_CLASS,
  MODAL_APP_FOOTER_SHRINK_JUSTIFY_BETWEEN_CLASS,
  MODAL_APP_HEADER_SHRINK_0_CLASS,
  MODAL_APP_MAX_W_84REM_CLASS,
  MX_AUTO_SIZE_7_PRIMARY_FG_HOVER_CLASS,
  SHRINK_0_W_FULL_FLEX_COL_GAP_2_PB_3_BORDER_B_CLASS,
  TABLA_CHECK_TOGGLE_ALTO_FILA_SHRINK_0_CLASS,
  TABLE_ROW_ACTION_ICON_CLASS,
  TABLE_W_FULL_FIXED_CLASS,
  TEXT_SM_MUTED_CLASS,
  TEXT_SM_MUTED_TABULAR_CLASS,
  TEXT_XS_MUTED_CLASS,
  W_10_TEXT_CENTER_CLASS,
  W_28_TEXT_CENTER_CLASS,
} from "@/lib/ui-classes";
import { cn } from "@/lib/utils";

/** Forma que espera TablaTienda (Cx Compra) al seleccionar un producto proveedor. */
export type ProductoConProveedor = {
  id: string;
  proveedorId: string;
  codigoExterno: string;
  codProdProv: string;
  descripcion: string;
  precioLista: number;
  /** `px_compra_final_sin_iva` de la línea elegida. Costo para calcular Px Venta. */
  costoCompra: number;
  proveedor: { nombre: string; prefijo: string };
};

type ProveedorOption = { id: string; nombre: string; prefijo: string };

interface Props {
  open: boolean;
  onClose: () => void;
  onSeleccionar: (productos: ProductoConProveedor[]) => void | Promise<void>;
  /** En el alta, CX. VINC. admite una sola línea. En Editar se pueden tildar varias (un proveedor cada una). */
  seleccionMultiple?: boolean;
  excluirItemTiendaId: string;
  /** IDs de proveedor (`proveedores`) ya vinculados; se excluyen filas de esos proveedores. */
  idsProveedoresYaVinculados?: string[];
  /** Mismo encabezado que en el detalle expandido de **Cx Compra**. */
  itemDescripcion: string;
  marca?: string | null;
  rubro?: string | null;
  subRubro?: string | null;
  /** Permite marcar producto propio en el panel sin filtros. */
  puedeEditar?: boolean;
  esProductoPropio?: boolean;
  onProductoPropioChanged?: () => void;
}

export default function SeleccionarProductoModal({
  open,
  onClose,
  onSeleccionar,
  seleccionMultiple = true,
  excluirItemTiendaId,
  idsProveedoresYaVinculados = [],
  itemDescripcion,
  marca,
  rubro,
  subRubro,
  puedeEditar = false,
  esProductoPropio = false,
  onProductoPropioChanged,
}: Props) {
  const [proveedores, setProveedores] = useState<ProveedorOption[]>([]);
  const [proveedorId, setProveedorId] = useState("");
  const [q, setQ] = useState("");
  const [rows, setRows] = useState<ProductoProveedorParaVincular[]>([]);
  const [loading, setLoading] = useState(false);
  const [infoVinculo, setInfoVinculo] = useState<
    { codTienda: string; descripcion: string | null; prefijo: string } | null
  >(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [esPropio, setEsPropio] = useState(esProductoPropio);
  const [togglePropioPending, startTogglePropio] = useTransition();
  const [seleccionados, setSeleccionados] = useState<Map<string, ProductoProveedorParaVincular>>(
    () => new Map()
  );
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    if (!open) return;
    queueMicrotask(() => setEsPropio(esProductoPropio));
  }, [open, esProductoPropio]);

  useEffect(() => {
    if (open) return;
    queueMicrotask(() => {
      setSeleccionados(new Map());
      setGuardando(false);
    });
  }, [open]);

  useEffect(() => {
    if (!open) return;
    getProveedores().then(setProveedores);
  }, [open]);

  const hayFiltros = !!proveedorId || !!q.trim();
  /** Clave primitiva: el array puede llegar nuevo en cada render y no debe redisparar la búsqueda. */
  const idsExcluidosKey = idsProveedoresYaVinculados.join("|");

  const lineaMarcaRubroSub = useMemo(
    () =>
      [marca, rubro, subRubro]
        .map((s) => (s ?? "").trim())
        .filter(Boolean)
        .join(" - "),
    [marca, rubro, subRubro]
  );

  useEffect(() => {
    if (!open) return;
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (!hayFiltros) {
      queueMicrotask(() => {
        setLoading(false);
        setRows((prev) => (prev.length === 0 ? prev : []));
      });
      return;
    }
    queueMicrotask(() => setLoading(true));
    const run = async () => {
      const result = await listarProductosParaVincular(
        proveedorId || undefined,
        q.trim() || undefined
      );
      setLoading(false);
      if (result.success) {
        const excluidos = new Set(idsExcluidosKey ? idsExcluidosKey.split("|") : []);
        const filtrados = excluidos.size
          ? result.data.filter((r) => !excluidos.has(r.idProveedor))
          : result.data;
        setRows(filtrados);
      } else {
        toast.error(result.error);
        setRows([]);
      }
    };
    debounceRef.current = setTimeout(run, 300);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [open, proveedorId, q, hayFiltros, idsExcluidosKey]);

  function vinculadoOtraTienda(row: ProductoProveedorParaVincular): boolean {
    return (
      row.tiendaVinculada != null &&
      row.tiendaVinculada.codTienda !== excluirItemTiendaId
    );
  }

  function mostrarInfoVinculo(row: ProductoProveedorParaVincular) {
    if (!row.tiendaVinculada) return;
    setInfoVinculo({
      codTienda: row.tiendaVinculada.codTienda,
      descripcion: row.tiendaVinculada.descripcion,
      prefijo: row.proveedor.prefijo,
    });
  }

  function toProducto(row: ProductoProveedorParaVincular): ProductoConProveedor {
    return {
      id: row.id,
      proveedorId: row.idProveedor,
      codigoExterno: row.codExt,
      codProdProv: row.codProdProv,
      descripcion: row.descripcionProveedor,
      precioLista: 0,
      costoCompra: row.pxCompraFinalSinIva != null && row.pxCompraFinalSinIva > 0 ? row.pxCompraFinalSinIva : 0,
      proveedor: { nombre: row.proveedor.nombre, prefijo: row.proveedor.prefijo },
    };
  }

  function toggleSeleccion(row: ProductoProveedorParaVincular) {
    if (vinculadoOtraTienda(row)) {
      mostrarInfoVinculo(row);
      return;
    }
    setSeleccionados((prev) => {
      const next = new Map(prev);
      if (next.has(row.id)) {
        next.delete(row.id);
        return next;
      }
      if (!seleccionMultiple) {
        return new Map([[row.id, row]]);
      }
      for (const [id, actual] of next) {
        if (actual.idProveedor === row.idProveedor) {
          next.delete(id);
        }
      }
      next.set(row.id, row);
      return next;
    });
  }

  const filasSeleccionables = rows.filter((row) => !vinculadoOtraTienda(row));
  const idsSeleccionablesVisibles = filasSeleccionables.map((row) => row.id);
  const todosVisiblesTildados =
    filasSeleccionables.length > 0 &&
    filasSeleccionables.every((row) => seleccionados.has(row.id));

  function toggleSeleccionarVisibles() {
    if (!seleccionMultiple) return;
    setSeleccionados((prev) => {
      const next = new Map(prev);
      if (todosVisiblesTildados) {
        for (const id of idsSeleccionablesVisibles) next.delete(id);
        return next;
      }
      const porProveedor = new Map<string, ProductoProveedorParaVincular>();
      for (const row of filasSeleccionables) {
        if (!porProveedor.has(row.idProveedor)) {
          porProveedor.set(row.idProveedor, row);
        }
      }
      for (const [id, actual] of next) {
        if (porProveedor.has(actual.idProveedor)) next.delete(id);
      }
      for (const row of porProveedor.values()) {
        next.set(row.id, row);
      }
      return next;
    });
  }

  async function handleGuardar() {
    if (seleccionados.size === 0 || guardando) return;
    setGuardando(true);
    try {
      await onSeleccionar(Array.from(seleccionados.values()).map(toProducto));
    } catch {
      /* El padre muestra toast; no cerramos. */
    } finally {
      setGuardando(false);
    }
  }

  const MENSAJE_SIN_FILTRO =
    "APLICÁ AL MENOS UN FILTRO (PROVEEDOR O DESCRIPCIÓN) PARA VER LOS PRODUCTOS.";

  function handleToggleProductoPropio() {
    if (!puedeEditar) return;
    const siguiente = !esPropio;
    startTogglePropio(async () => {
      const res = await setProductoPropioTiendaAction({
        codTienda: excluirItemTiendaId,
        esProductoPropio: siguiente,
      });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      setEsPropio(res.data.esProductoPropio);
      toast.success(
        res.data.esProductoPropio
          ? "Marcado como producto propio."
          : "Ya no es producto propio."
      );
      onProductoPropioChanged?.();
      if (res.data.esProductoPropio) {
        onClose();
      }
    });
  }

  return (
    <>
    <Dialog
      open={open}
      onOpenChange={(v) => {
        if (!v) onClose();
      }}
    >
      <DialogContent
        className={cn(
          MODAL_APP_MAX_W_84REM_CLASS
        )}
      >
        <DialogHeader className={MODAL_APP_HEADER_SHRINK_0_CLASS}>
          <DialogTitle className="modal-app__title">Vincular Nuevo Producto</DialogTitle>
        </DialogHeader>

        {/* Plantilla modal-app: content (cuerpo + footer) según globals.css */}
        <div className={MODAL_APP_CONTENT_FLEX_1_MIN_H_0_CLASS}>
          {/* Cuerpo: Filtro Proveedor (fijo) + Filtro Descripción (fijo) + Encabezado (fijo) + Tabla (scroll) */}
          <div className={MODAL_APP_BODY_PX6_PT4_PB0_CLASS}>
            <div className="flex shrink-0 flex-col gap-1 pb-2 text-center">
              <p className="text-sm font-semibold text-foreground break-words">{itemDescripcion}</p>
              {lineaMarcaRubroSub ? (
                <p className="text-xs text-muted-foreground break-words">{lineaMarcaRubroSub}</p>
              ) : null}
            </div>

            {/* Mismo ancho que la tabla: contenedor y filtros a ancho completo */}
            <div className={SHRINK_0_W_FULL_FLEX_COL_GAP_2_PB_3_BORDER_B_CLASS}>
              {/* Filtro Proveedor (fijo) */}
              <FiltroIndividualContainer
                className="w-full"
                activo={!!proveedorId}
                onLimpiar={() => setProveedorId("")}
              >
                <Select
                  value={proveedorId || "none"}
                  onValueChange={(v) => setProveedorId(v === "none" ? "" : v)}
                >
                  <SelectTrigger className={INPUT_FILTRO_W_FULL_CLASS}>
                    <SelectValue placeholder="PROVEEDOR" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">TODOS LOS PROVEEDORES</SelectItem>
                    {proveedores.map((p) => (
                      <SelectItem key={p.id} value={p.id}>
                        {etiquetaProveedorConPrefijo(p.prefijo, p.nombre)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </FiltroIndividualContainer>

              <FiltroIndividualContainer
                className="w-full"
                activo={!!q.trim()}
                onLimpiar={() => setQ("")}
              >
                <Input
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="DESCRIPCIÓN"
                  className={INPUT_FILTRO_W_FULL_MIN_W_0_CLASS}
                />
              </FiltroIndividualContainer>
            </div>

            {/* Encabezado (fijo, fuera del scroll) + Tabla (solo cuerpo con scroll). Mismo ancho de columnas con table-fixed. */}
            <div className="flex-1 min-h-0 flex flex-col pt-3 pb-3">
              {!hayFiltros ? (
                <div
                  className={cn(
                    tableEmptyStateContainerVariants({ placement: "panel" }),
                    "flex flex-col items-center justify-center gap-4"
                  )}
                >
                  <span
                    className={cn(tableEmptyStateMessageVariants({ maxWidth: "readable" }))}
                  >
                    {MENSAJE_SIN_FILTRO}
                  </span>
                  {puedeEditar ? (
                    <Button
                      type="button"
                      variant="default"
                      className={BTN_PRIMARIO_GESTION_GAP_2_CLASS}
                      aria-pressed={esPropio}
                      disabled={togglePropioPending}
                      onClick={() => handleToggleProductoPropio()}
                    >
                      <Tag className="h-4 w-4 shrink-0" aria-hidden />
                      Producto Propio
                    </Button>
                  ) : null}
                </div>
              ) : loading ? (
                <div
                  className={cn(modalListLoadingVariants({ padding: "panel" }))}
                  role="status"
                  aria-live="polite"
                >
                  <Loader2 className={LOADER_H6_SPIN_CLASS} aria-hidden />
                  CARGANDO…
                </div>
              ) : rows.length === 0 ? (
                <TableEmptyState
                  message="NO HAY PRODUCTOS O NO COINCIDEN LOS FILTROS."
                  placement="panel"
                />
              ) : (
                <>
                  {/* Encabezado fijo: fuera del contenedor con scroll */}
                  <div className="shrink-0">
                    <Table variant="compact" scrollX={false} className={TABLE_W_FULL_FIXED_CLASS}>
                      <colgroup>
                        <col className="w-10" />
                        <col className="w-28" />
                        <col />
                      </colgroup>
                      <TableHeader>
                        <TableRow className={HOVER_BG_TRANSPARENT_BORDER_B_0_CLASS}>
                          <TableHead className={W_10_TEXT_CENTER_CLASS}>
                            {seleccionMultiple ? (
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className={MX_AUTO_SIZE_7_PRIMARY_FG_HOVER_CLASS}
                                aria-label="Seleccionar Todos"
                                disabled={filasSeleccionables.length === 0}
                                onClick={toggleSeleccionarVisibles}
                              >
                                <Check className="h-4 w-4" aria-hidden />
                              </Button>
                            ) : (
                              <>
                                <Check
                                  className="mx-auto h-4 w-4 text-primary-foreground"
                                  aria-hidden
                                />
                                <span className="sr-only">Seleccionar</span>
                              </>
                            )}
                          </TableHead>
                          <TableHead className={W_28_TEXT_CENTER_CLASS}>PROVEEDOR</TableHead>
                          <TableHead className="min-w-0">DESCRIPCIÓN</TableHead>
                        </TableRow>
                      </TableHeader>
                    </Table>
                  </div>
                  {/* Cuerpo con scroll: solo tbody */}
                  <div className={FLEX_1_MIN_H_0_OVERFLOW_Y_AUTO_BORDER_B_CLASS}>
                    <Table variant="compact" scrollX={false} className={TABLE_W_FULL_FIXED_CLASS}>
                      <colgroup>
                        <col className="w-10" />
                        <col className="w-28" />
                        <col />
                      </colgroup>
                      <TableBody>
                        {rows.map((row) => {
                          const bloqueado = vinculadoOtraTienda(row);
                          const tildado = seleccionados.has(row.id);
                          return (
                            <TableRow
                              key={row.id}
                              onClick={() => toggleSeleccion(row)}
                              className={cn(
                                "select-none",
                                bloqueado
                                  ? "cursor-not-allowed opacity-60 bg-muted/40 hover:bg-muted/50"
                                  : "cursor-pointer hover:bg-primary/5",
                                tildado && !bloqueado && "bg-primary/15 hover:bg-primary/20"
                              )}
                              title={
                                bloqueado
                                  ? "Producto ya vinculado a otro ítem. Clic para ver detalles."
                                  : "Clic para tildar"
                              }
                              aria-disabled={bloqueado || undefined}
                              data-state={tildado ? "selected" : undefined}
                            >
                              <TableCell className={CELDA_ACCION_RELLENO_W10_CENTRO_CLASS}>
                                {bloqueado ? (
                                  <Lock
                                    className="mx-auto h-3.5 w-3.5 text-muted-foreground"
                                    aria-hidden
                                  />
                                ) : (
                                  <div className={FLEX_H_FULL_W_FULL_CENTER_CLASS}>
                                    <Button
                                      type="button"
                                      variant="ghost"
                                      size="icon"
                                      className={TABLA_CHECK_TOGGLE_ALTO_FILA_SHRINK_0_CLASS}
                                      aria-pressed={tildado}
                                      aria-label={`Seleccionar ${row.descripcionProveedor}`}
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        toggleSeleccion(row);
                                      }}
                                    >
                                      {tildado ? (
                                        <Check className={TABLE_ROW_ACTION_ICON_CLASS} aria-hidden />
                                      ) : null}
                                    </Button>
                                  </div>
                                )}
                              </TableCell>
                              <TableCell className="celda-datos w-28 text-center">
                                <Badge variant="secondary" className="font-mono text-xs">
                                  {row.proveedor.prefijo}
                                </Badge>
                              </TableCell>
                              <TableCell className={CELDA_DATOS_MIN_W_0_CLASS}>
                                <span
                                  className={FLEX_MIN_W_0_ITEMS_CENTER_GAP_2_CLASS}
                                  title={row.descripcionProveedor}
                                >
                                  <span className={BLOCK_TRUNCATE_CLASS}>
                                    {row.descripcionProveedor}
                                  </span>
                                </span>
                              </TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                  </div>
                </>
              )}
            </div>
          </div>

          <div className={MODAL_APP_FOOTER_SHRINK_JUSTIFY_BETWEEN_CLASS}>
            <p className={TEXT_SM_MUTED_TABULAR_CLASS}>
              {rows.length > 0 && (
                <>
                  <strong className={FONT_SEMIBOLD_PRIMARY_CLASS}>{rows.length.toLocaleString()}</strong>
                  {" RESULTADO(S)"}
                  {seleccionados.size > 0 ? (
                    <>
                      {" · "}
                      <strong className={FONT_SEMIBOLD_PRIMARY_CLASS}>
                        {seleccionados.size.toLocaleString()}
                      </strong>
                      {" SELECCIONADO(S)"}
                    </>
                  ) : null}
                </>
              )}
            </p>
            <div className={FLEX_ITEMS_CENTER_GAP_2_CLASS}>
              <Button variant="outline" size="sm" onClick={onClose} disabled={guardando}>
                Cancelar
              </Button>
              <Button
                type="button"
                variant="default"
                size="sm"
                onClick={() => void handleGuardar()}
                disabled={guardando || seleccionados.size === 0}
              >
                {guardando ? <Loader2 className={LOADER_H4_SPIN_CLASS} aria-hidden /> : "Guardar"}
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>

    <Dialog
      open={infoVinculo != null}
      onOpenChange={(v) => {
        if (!v) setInfoVinculo(null);
      }}
    >
      <DialogContent className="modal-app max-w-md w-[calc(100%-2rem)] flex flex-col gap-0 p-0 overflow-hidden">
        <DialogHeader className={MODAL_APP_HEADER_SHRINK_0_CLASS}>
          <DialogTitle className="modal-app__title">Producto Ya Vinculado</DialogTitle>
        </DialogHeader>
        <div className="modal-app__content">
          <div className="modal-app__body px-6 py-4 flex flex-col gap-3">
            <p className={TEXT_SM_MUTED_CLASS}>
              Este producto del proveedor{" "}
              <strong className={FONT_SEMIBOLD_FOREGROUND_CLASS}>
                [{infoVinculo?.prefijo}]
              </strong>{" "}
              ya está vinculado al siguiente ítem de tienda:
            </p>
            <div className="rounded-md border border-border bg-card p-3 flex flex-col gap-1">
              <span className="text-xs uppercase text-muted-foreground tracking-wide">
                Cód. Tienda
              </span>
              <span className="text-sm font-mono font-semibold text-foreground">
                {infoVinculo?.codTienda}
              </span>
              <span className="text-xs uppercase text-muted-foreground tracking-wide mt-2">
                Descripción
              </span>
              <span className="text-sm text-foreground break-words">
                {infoVinculo?.descripcion?.trim() || "(sin descripción)"}
              </span>
            </div>
            <p className={TEXT_XS_MUTED_CLASS}>
              Para vincularlo a otro ítem, primero desvinculá este producto desde su ítem
              tienda actual.
            </p>
          </div>
          <div className="modal-app__footer shrink-0 justify-end">
            <Button variant="default" size="sm" onClick={() => setInfoVinculo(null)}>
              Cerrar
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
    </>
  );
}
