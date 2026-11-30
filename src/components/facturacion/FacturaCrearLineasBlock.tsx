"use client";

import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { ListChecks, Loader2, MessageSquare, Percent, Search, Store, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { listarDescPromosFormaPagoFacturaAction } from "@/actions/descPromo";
import {
  buscarProductosFacturaAction,
  listarStockSucursalesFacturaAction,
  obtenerProductoFacturaPorCodAction,
} from "@/actions/factura";
import FacturaBusquedaAvanzadaModal from "@/components/facturacion/FacturaBusquedaAvanzadaModal";
import FacturaPxSugeridosModal from "@/components/facturacion/FacturaPxSugeridosModal";
import FacturaDescuentoModal from "@/components/facturacion/FacturaDescuentoModal";
import FacturaLineaComentarioModal from "@/components/facturacion/FacturaLineaComentarioModal";
import FacturaDescEspecialesItemModal from "@/components/facturacion/FacturaDescEspecialesItemModal";
import FacturaProductoBusquedaLista, {
  opcionesPrioridadMejores,
} from "@/components/facturacion/FacturaProductoBusquedaLista";
import FacturaPrioridadOfertaModal from "@/components/facturacion/FacturaPrioridadOfertaModal";
import FacturaProductoStockModal from "@/components/facturacion/FacturaProductoStockModal";
import FacturaTintometricoModal from "@/components/facturacion/FacturaTintometricoModal";
import { BotoneraStepperVertical } from "@/components/shared/EnteroStepperInput";
import MontoArInput from "@/components/shared/MontoArInput";
import PorcentajeCentInput from "@/components/shared/PorcentajeCentInput";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  EmptyTableRow,
} from "@/components/ui/table";
import {
  aplicarPromoFormaPagoALineas,
  clampDescuentoPct,
  COD_TIENDA_LINEA_PX_SUGERIDO,
  FACTURA_BUSQUEDA_PRODUCTOS_MIN_CHARS,
  FACTURA_BUSQUEDA_PRODUCTOS_TAKE,
  FACTURA_DESCUENTO_MAX_CENTS,
  porcentajeDescuentoGlobal,
  porcentajeDescuentoLinea,
  prepararDescuentoAlAgregarLinea,
  pxConDescuento,
  resumenTotalesFactura,
  totalLineaConDescuento,
  type FacturaDescuentoEstado,
  type FacturaLineaLocal,
} from "@/lib/factura";
import type { DescPromoFila } from "@/lib/descPromo";
import {
  CANTIDAD_UN_DECIMAL_MAX,
  esBorradorCantidadUnDecimal,
  formatCantidadInputValor,
  parseCantidadUnDecimal,
  redondearCantidadUnDecimal,
} from "@/lib/cantidadUnDecimal";
import { descripcionConCodColor } from "@/lib/codColorTintometrico";
import { evaluarCoberturaStock } from "@/lib/facturaStockCobertura";
import { fmtNumero, fmtPorcentajeTabla, fmtPrecio } from "@/lib/format";
import {
  montoArNormalizedStringToPesosNumber,
  montoArNumberToNormalizedString,
} from "@/lib/montoArMask";
import { useFiltrosConBusqueda } from "@/lib/hooks/useFiltrosConBusqueda";
import {
  FACTURA_LINEA_STOCK_BTN_ACTIVA_CLASS,
  FACTURA_LINEA_STOCK_BTN_INSUFICIENTE_CLASS,
  FACTURA_LINEA_STOCK_BTN_OTRAS_CLASS,
  TABLE_ROW_ACTION_ICON_CLASS,
  TABLE_ROW_CELL_ICON_ACTIONS_FLEX_CLASS,
  TABLE_ROW_ICON_BUTTON_FILLED_BRAND_CLASS,
  TYPEAHEAD_LISTBOX_PANEL_CLASS,
  TYPEAHEAD_LISTBOX_PANEL_FILL_BLOCK_CLASS,
} from "@/lib/ui-classes";
import { leerUsuarioSesion } from "@/lib/usuarioSesion";
import { cn } from "@/lib/utils";
import type {
  ProductoFacturaBusquedaItem,
  ProductoFacturaStockSucursal,
} from "@/services/facturaProductos.service";
import type { FilaListaPrecioParaCliente } from "@/services/listaPrecios.service";

const DESC_INPUT_CLASS =
  "h-8 w-full min-w-0 tabular-nums border-primary text-sm text-center";

const PIE_ETIQUETA_CLASS =
  "w-full text-[10px] font-semibold uppercase leading-none tracking-wide text-muted-foreground";
const PIE_VALOR_CLASS =
  "celda-destacado w-full text-sm font-medium tabular-nums leading-tight";

function pctToNorm(pct: number): string {
  if (pct <= 0) return "";
  return (Math.round(pct * 100) / 100).toFixed(2);
}

function parsePctNorm(norm: string): number {
  const t = norm.trim();
  if (t === "") return 0;
  const n = Number(t);
  return Number.isFinite(n) ? n : 0;
}

function nuevaKeyLinea(): string {
  return `ln-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function parseCantidadDraft(raw: string): number | null {
  return parseCantidadUnDecimal(raw);
}

/** Anchos de columnas del remito (suma 100 %). */
const REMITO_COL_PCT = {
  acciones: 11,
  cod: 7,
  descripcion: 32,
  cant: 12,
  pxLista: 10,
  desc: 8,
  pxConDesc: 10,
  total: 10,
} as const;

/**
 * Segundo bloque de Factura · Crear: typeahead de productos + tabla remito local.
 * Dropdown fijo al foco; búsqueda desde 3 letras; click en ítem = agregar.
 */
export type FacturaRemitoSnapshot = {
  lineas: FacturaLineaLocal[];
  descuento: FacturaDescuentoEstado | null;
};

interface FacturaCrearLineasBlockProps {
  onRemitoChange?: (snapshot: FacturaRemitoSnapshot) => void;
  /** Al enfocar el buscador de productos (p. ej. colapsar cabecera). */
  onBusquedaProductoFocus?: () => void;
  initialRemito?: FacturaRemitoSnapshot | null;
}

export default function FacturaCrearLineasBlock({
  onRemitoChange,
  onBusquedaProductoFocus,
  initialRemito = null,
}: FacturaCrearLineasBlockProps) {
  const listboxId = useId();
  const wrapRef = useRef<HTMLDivElement>(null);
  const [sugerencias, setSugerencias] = useState<ProductoFacturaBusquedaItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [abierto, setAbierto] = useState(false);
  const [highlight, setHighlight] = useState(0);
  const [lineas, setLineas] = useState<FacturaLineaLocal[]>(
    () => initialRemito?.lineas ?? []
  );
  const [descuento, setDescuento] = useState<FacturaDescuentoEstado | null>(
    () => initialRemito?.descuento ?? null
  );
  const [descuentoModalOpen, setDescuentoModalOpen] = useState(false);
  const [promosFormaPago, setPromosFormaPago] = useState<DescPromoFila[]>([]);
  const [promosFormaPagoCargadas, setPromosFormaPagoCargadas] = useState(false);
  const [comentarioLineaKey, setComentarioLineaKey] = useState<string | null>(
    null
  );
  const [stockModalItem, setStockModalItem] =
    useState<ProductoFacturaBusquedaItem | null>(null);
  const [especialesModalItem, setEspecialesModalItem] =
    useState<ProductoFacturaBusquedaItem | null>(null);
  const [busquedaAvanzadaOpen, setBusquedaAvanzadaOpen] = useState(false);
  const [pxSugeridosOpen, setPxSugeridosOpen] = useState(false);
  const [cargandoPxSugerido, setCargandoPxSugerido] = useState(false);
  const productoPxSugeridoRef = useRef<ProductoFacturaBusquedaItem | null>(null);
  const [tintometricoPendiente, setTintometricoPendiente] = useState<{
    item: ProductoFacturaBusquedaItem;
    mantenerBusqueda: boolean;
  } | null>(null);
  const [prioridadOferta, setPrioridadOferta] = useState<ProductoFacturaBusquedaItem | null>(
    null
  );
  const [prioridadDesdeAvanzada, setPrioridadDesdeAvanzada] = useState(false);
  const [prioridadMantenerBusqueda, setPrioridadMantenerBusqueda] = useState(false);
  const [stockDesdeAvanzada, setStockDesdeAvanzada] = useState(false);
  const [especialesDesdeAvanzada, setEspecialesDesdeAvanzada] = useState(false);
  /** Cantidad de la línea cuando el modal de stock se abre desde el remito. */
  const [stockCantidadLinea, setStockCantidadLinea] = useState<number | null>(null);
  const [stockPorCod, setStockPorCod] = useState<
    Record<string, ProductoFacturaStockSucursal[]>
  >({});
  const [cantidadDrafts, setCantidadDrafts] = useState<Record<string, string>>(
    {}
  );
  const cantidadInputRefs = useRef(new Map<string, HTMLInputElement>());
  const pendingFocusCantidadKeyRef = useRef<string | null>(null);
  /** Si el alta fue al final de la grilla, bajar el scroll tras el paint. */
  const pendingScrollAlFinalRef = useRef(false);
  const tablaScrollRef = useRef<HTMLDivElement>(null);

  const fetchSugerencias = useCallback(async (value: string) => {
    const q = value.trim();
    if (q.length < FACTURA_BUSQUEDA_PRODUCTOS_MIN_CHARS) {
      setSugerencias([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    const sucursalCodigo = leerUsuarioSesion()?.sucursalPorDefecto;
    const res = await buscarProductosFacturaAction({
      q,
      take: FACTURA_BUSQUEDA_PRODUCTOS_TAKE,
      ...(sucursalCodigo ? { sucursalCodigo } : {}),
    });
    setLoading(false);
    if (!res.ok) {
      setSugerencias([]);
      toast.error(res.error);
      return;
    }
    setSugerencias(res.data.items);
    setHighlight(0);
  }, []);

  const { q, setQ, ref, handleQChange, isDebouncing } = useFiltrosConBusqueda({
    qActual: "",
    debounceMs: 300,
    onDebouncedSearch: (value) => {
      void fetchSugerencias(value);
    },
  });

  const qTrim = q.trim();
  const puedeBuscar = qTrim.length >= FACTURA_BUSQUEDA_PRODUCTOS_MIN_CHARS;
  const stockModalOpen = stockModalItem != null;
  const especialesModalOpen = especialesModalItem != null;
  const comentarioLinea =
    comentarioLineaKey == null
      ? null
      : (lineas.find((l) => l.key === comentarioLineaKey) ?? null);
  const comentarioModalOpen = comentarioLinea != null;
  const sucursalUsuario = leerUsuarioSesion()?.sucursalPorDefecto ?? null;
  const codigosStockKey = useMemo(
    () => [...new Set(lineas.map((l) => l.codTienda))].sort().join("\n"),
    [lineas]
  );

  useEffect(() => {
    const codTiendas = codigosStockKey ? codigosStockKey.split("\n") : [];
    if (codTiendas.length === 0) return;
    let cancelado = false;
    void listarStockSucursalesFacturaAction({ codTiendas }).then((res) => {
      if (cancelado) return;
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      setStockPorCod(
        Object.fromEntries(res.data.items.map((item) => [item.codTienda, item.stockPorSucursal]))
      );
    });
    return () => {
      cancelado = true;
    };
  }, [codigosStockKey]);

  function cantidadDeLinea(linea: FacturaLineaLocal): number {
    const draft = cantidadDrafts[linea.key];
    if (draft != null) {
      const parsed = parseCantidadDraft(draft);
      if (parsed != null) return parsed;
    }
    return linea.cantidad;
  }
  const resumen = useMemo(
    () => resumenTotalesFactura(lineas, descuento),
    [lineas, descuento]
  );
  const pctGlobal = useMemo(
    () => porcentajeDescuentoGlobal(lineas, descuento),
    [lineas, descuento]
  );

  useEffect(() => {
    onRemitoChange?.({ lineas, descuento });
  }, [lineas, descuento, onRemitoChange]);

  useEffect(() => {
    function onDocPointerDown(e: PointerEvent) {
      if (
        stockModalItem != null ||
        especialesModalItem != null ||
        descuentoModalOpen ||
        comentarioModalOpen ||
        busquedaAvanzadaOpen ||
        pxSugeridosOpen ||
        tintometricoPendiente != null ||
        prioridadOferta != null
      )
        return;
      const el = wrapRef.current;
      if (!el) return;
      if (e.target instanceof Node && !el.contains(e.target)) {
        setAbierto(false);
      }
    }
    document.addEventListener("pointerdown", onDocPointerDown);
    return () => document.removeEventListener("pointerdown", onDocPointerDown);
  }, [
    stockModalItem,
    especialesModalItem,
    descuentoModalOpen,
    comentarioModalOpen,
    busquedaAvanzadaOpen,
    pxSugeridosOpen,
    tintometricoPendiente,
    prioridadOferta,
  ]);

  useEffect(() => {
    const key = pendingFocusCantidadKeyRef.current;
    if (!key) return;
    const el = cantidadInputRefs.current.get(key);
    if (!el) return;
    pendingFocusCantidadKeyRef.current = null;

    if (pendingScrollAlFinalRef.current) {
      pendingScrollAlFinalRef.current = false;
      const scrollEl = tablaScrollRef.current;
      if (scrollEl) {
        scrollEl.scrollTop = scrollEl.scrollHeight;
      }
    } else {
      el.scrollIntoView({ block: "nearest" });
    }

    if (pxSugeridosOpen) return;
    el.focus();
    el.select();
  }, [lineas, pxSugeridosOpen]);

  function agregarItem(
    item: ProductoFacturaBusquedaItem,
    opts?: {
      mantenerBusqueda?: boolean;
      comentario?: string;
      pxLista?: number;
      omitirTintometrico?: boolean;
      enfocarCantidad?: boolean;
    },
    tintometrico?: { codColor: string; codColorIdMarca: string; pxLista: number }
  ) {
    if (item.tintometrico && !tintometrico && !opts?.omitirTintometrico) {
      setAbierto(false);
      setTintometricoPendiente({ item, mantenerBusqueda: opts?.mantenerBusqueda ?? false });
      return;
    }
    const keyFoco = nuevaKeyLinea();
    pendingScrollAlFinalRef.current = true;
    const { descuentoPctEspecial, descuentoSiguiente } =
      prepararDescuentoAlAgregarLinea(lineas, descuento, {
        codTienda: item.codTienda,
        idMarca: item.idMarca,
        idRubro: item.idRubro,
      });
    if (descuentoSiguiente !== descuento) {
      setDescuento(descuentoSiguiente);
    }
    setLineas((prev) => [
      ...prev,
      {
        key: keyFoco,
        codTienda: item.codTienda,
        descripcion: item.descripcion,
        cantidad: 1,
        pxLista: opts?.pxLista ?? tintometrico?.pxLista ?? item.pxLista,
        precioEditable: item.precioEditable,
        descuentoPctEspecial,
        comentario: opts?.comentario ?? "",
        codColor: tintometrico?.codColor ?? null,
        codColorIdMarca: tintometrico?.codColorIdMarca ?? null,
        idMarca: item.idMarca,
        idRubro: item.idRubro,
        idSubRubro: item.idSubRubro,
      },
    ]);
    if (!opts?.mantenerBusqueda) {
      setQ("");
      setSugerencias([]);
      setHighlight(0);
      setAbierto(false);
    }
    if (opts?.enfocarCantidad !== false) {
      pendingFocusCantidadKeyRef.current = keyFoco;
    }
  }

  function elegirProductoBusqueda(
    item: ProductoFacturaBusquedaItem,
    opts?: { desdeAvanzada?: boolean; mantenerBusqueda?: boolean }
  ) {
    if (opcionesPrioridadMejores(item).length > 0) {
      setPrioridadDesdeAvanzada(opts?.desdeAvanzada ?? false);
      setPrioridadMantenerBusqueda(opts?.mantenerBusqueda ?? false);
      setPrioridadOferta(item);
      if (!opts?.desdeAvanzada) setAbierto(false);
      return;
    }
    if (opts?.desdeAvanzada) {
      setBusquedaAvanzadaOpen(false);
      setStockDesdeAvanzada(false);
      setEspecialesDesdeAvanzada(false);
    }
    agregarItem(item, { mantenerBusqueda: opts?.mantenerBusqueda });
  }

  function confirmarPrioridadOferta(elegido: ProductoFacturaBusquedaItem) {
    const mantenerBusqueda = prioridadMantenerBusqueda;
    const desdeAvanzada = prioridadDesdeAvanzada;
    setPrioridadOferta(null);
    setPrioridadDesdeAvanzada(false);
    setPrioridadMantenerBusqueda(false);
    if (desdeAvanzada) {
      setBusquedaAvanzadaOpen(false);
      setStockDesdeAvanzada(false);
      setEspecialesDesdeAvanzada(false);
    }
    agregarItem(
      { ...elegido, prioridadVenta: null },
      { mantenerBusqueda }
    );
  }

  async function agregarDesdePxSugerido(fila: FilaListaPrecioParaCliente) {
    const px = fila.pxVtaSugerido != null ? Number(fila.pxVtaSugerido) : Number.NaN;
    if (!Number.isFinite(px) || px <= 0) {
      toast.error("El ítem no tiene PX. LISTA GENERAL.");
      return;
    }
    const comentario = (fila.descripcionProveedor || fila.descripcion)
      .trim()
      .toLocaleUpperCase("es")
      .slice(0, 2000);
    if (!comentario) {
      toast.error("El ítem no tiene descripción.");
      return;
    }
    setCargandoPxSugerido(true);
    try {
      let producto = productoPxSugeridoRef.current;
      if (!producto) {
        const res = await obtenerProductoFacturaPorCodAction({
          codTienda: COD_TIENDA_LINEA_PX_SUGERIDO,
        });
        if (!res.ok) {
          toast.error(res.error);
          return;
        }
        producto = res.data;
        productoPxSugeridoRef.current = producto;
      }
      agregarItem(producto, {
        mantenerBusqueda: true,
        comentario,
        pxLista: px,
        omitirTintometrico: true,
      });
      setPxSugeridosOpen(false);
      toast.success("Ítem cargado en el comprobante.");
    } finally {
      setCargandoPxSugerido(false);
    }
  }

  function limpiarBusquedaProducto() {
    handleQChange("");
    setAbierto(false);
    setSugerencias([]);
    setLoading(false);
    setHighlight(0);
    ref.current?.focus();
  }

  function actualizarPxLista(key: string, raw: string) {
    const px = montoArNormalizedStringToPesosNumber(raw);
    if (!Number.isFinite(px) || px < 0) return;
    setLineas((prev) => prev.map((l) => (l.key === key ? { ...l, pxLista: px } : l)));
  }

  function actualizarCantidad(key: string, raw: string) {
    if (!esBorradorCantidadUnDecimal(raw)) return;
    setCantidadDrafts((prev) => ({ ...prev, [key]: raw }));
    const cant = parseCantidadDraft(raw);
    if (cant == null) return;
    setLineas((prev) =>
      prev.map((l) => (l.key === key ? { ...l, cantidad: cant } : l))
    );
  }

  function ajustarCantidad(key: string, cantidadActual: number, delta: -1 | 1) {
    const draft = cantidadDrafts[key];
    const base = draft != null ? (parseCantidadDraft(draft) ?? cantidadActual) : cantidadActual;
    const next = Math.min(
      CANTIDAD_UN_DECIMAL_MAX,
      Math.max(0.1, redondearCantidadUnDecimal(base + delta))
    );
    setLineas((prev) => prev.map((l) => (l.key === key ? { ...l, cantidad: next } : l)));
    setCantidadDrafts((prev) => {
      const copy = { ...prev };
      delete copy[key];
      return copy;
    });
  }

  function confirmarCantidadDraft(key: string, cantidadActual: number) {
    const draft = cantidadDrafts[key];
    const cant = draft != null ? parseCantidadDraft(draft) : cantidadActual;
    const next = cant ?? cantidadActual;
    setLineas((prev) =>
      prev.map((l) => (l.key === key ? { ...l, cantidad: next } : l))
    );
    setCantidadDrafts((prev) => {
      const copy = { ...prev };
      delete copy[key];
      return copy;
    });
  }

  function eliminarLinea(key: string) {
    setLineas((prev) => {
      const next = prev.filter((l) => l.key !== key);
      if (next.length === 0) {
        setDescuento(null);
      }
      return next;
    });
    cantidadInputRefs.current.delete(key);
  }

  function actualizarDescLinea(key: string, next: string) {
    if (next.trim() === "") {
      setLineas((prev) =>
        prev.map((l) =>
          l.key === key ? { ...l, descuentoPctEspecial: null } : l
        )
      );
      return;
    }
    const pct = parsePctNorm(next);
    if (pct > 100) {
      toast.error("El DESC. % no puede superar 100.");
      return;
    }
    const global = porcentajeDescuentoGlobal(lineas, descuento);
    const especial =
      Math.abs(pct - global) < 0.005 ? null : clampDescuentoPct(pct);
    setLineas((prev) =>
      prev.map((l) =>
        l.key === key ? { ...l, descuentoPctEspecial: especial } : l
      )
    );
  }

  function actualizarComentarioLinea(key: string, comentario: string) {
    setLineas((prev) =>
      prev.map((l) => (l.key === key ? { ...l, comentario } : l))
    );
  }

  function aplicarDescuentoDesdeModal(next: FacturaDescuentoEstado | null) {
    if (next?.fuente === "promo_forma_pago") {
      setLineas((prev) =>
        aplicarPromoFormaPagoALineas(prev, next.promoCandidatas ?? [])
      );
      setDescuento(next);
      return;
    }
    const saliendoDePromo = descuento?.fuente === "promo_forma_pago";
    if (next?.fuente === "total_fac" || saliendoDePromo) {
      setLineas((prev) =>
        prev.map((l) => ({ ...l, descuentoPctEspecial: null }))
      );
    }
    setDescuento(next);
  }

  async function abrirDescuentoModal() {
    if (!promosFormaPagoCargadas) {
      const res = await listarDescPromosFormaPagoFacturaAction();
      if (res.ok) {
        setPromosFormaPago(res.data);
      } else {
        toast.error(res.error);
        setPromosFormaPago([]);
      }
      setPromosFormaPagoCargadas(true);
    }
    setDescuentoModalOpen(true);
  }

  function confirmarCantidadYVolverABuscar() {
    ref.current?.focus();
  }

  return (
    <div
      ref={wrapRef}
      className="relative flex h-full min-h-0 flex-1 flex-col gap-4 overflow-hidden p-4"
    >
      <div className="flex shrink-0 items-center gap-2">
        <Button
          type="button"
          variant="default"
          size="sm"
          className="h-10 shrink-0 gap-1 px-2.5"
          title="Aplicar descuento"
          aria-label="Aplicar descuento"
          onClick={() => {
            void abrirDescuentoModal();
          }}
        >
          <Percent className="h-3 w-3 shrink-0" aria-hidden />
          Desc.
        </Button>
        <div className="relative z-30 min-w-0 flex-1">
          <div className="filtro-individual-container relative min-w-0">
            <Input
              ref={ref}
              id="factura-crear-buscar-producto"
              value={q}
              onChange={(e) => {
                const next = e.target.value;
                handleQChange(next);
                if (next.trim().length < FACTURA_BUSQUEDA_PRODUCTOS_MIN_CHARS) {
                  setAbierto(false);
                  setSugerencias([]);
                  setLoading(false);
                  return;
                }
                setAbierto(true);
              }}
              onFocus={() => {
                onBusquedaProductoFocus?.();
                const qActual = q.trim();
                if (qActual.length >= FACTURA_BUSQUEDA_PRODUCTOS_MIN_CHARS) {
                  void fetchSugerencias(qActual);
                  setAbierto(true);
                }
              }}
              onKeyDown={(e) => {
                if (e.key === "ArrowDown" && sugerencias.length > 0) {
                  e.preventDefault();
                  setAbierto(true);
                  setHighlight((h) => (h + 1) % sugerencias.length);
                  return;
                }
                if (e.key === "ArrowUp" && sugerencias.length > 0) {
                  e.preventDefault();
                  setAbierto(true);
                  setHighlight(
                    (h) => (h - 1 + sugerencias.length) % sugerencias.length
                  );
                  return;
                }
                if (e.key === "Enter" && sugerencias[highlight]) {
                  e.preventDefault();
                  elegirProductoBusqueda(sugerencias[highlight]!);
                  return;
                }
                if (e.key === "Escape") {
                  setAbierto(false);
                }
              }}
              placeholder="Buscar producto por descripción..."
              autoComplete="off"
              role="combobox"
              aria-expanded={abierto}
              aria-controls={listboxId}
              aria-autocomplete="list"
              className={cn(
                "h-10 w-full",
                q && (isDebouncing || loading) && "pr-14",
                q && !(isDebouncing || loading) && "pr-10",
                !q && (isDebouncing || loading) && "pr-10"
              )}
            />
            {(isDebouncing || loading) && (
              <Loader2
                className={cn(
                  "pointer-events-none absolute top-1/2 z-[1] h-4 w-4 -translate-y-1/2 animate-spin text-muted-foreground",
                  q ? "right-[2.65rem]" : "right-3"
                )}
                aria-hidden
              />
            )}
            {q ? (
              <Button
                type="button"
                variant="primaryIcon"
                size="icon-lg"
                className="filtro-individual-clear-btn"
                onClick={limpiarBusquedaProducto}
                aria-label="Limpiar búsqueda"
                title="Limpiar búsqueda"
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            ) : null}
          </div>
        </div>
        <Button
          type="button"
          variant="default"
          size="icon"
          className="size-10 shrink-0"
          title="Búsqueda avanzada"
          aria-label="Búsqueda avanzada"
          onClick={() => {
            setAbierto(false);
            setBusquedaAvanzadaOpen(true);
          }}
        >
          <Search className="h-4 w-4 shrink-0" aria-hidden />
        </Button>
        <Button
          type="button"
          variant="default"
          size="sm"
          className="h-10 shrink-0 gap-1 px-2.5"
          title="Px Sugeridos"
          aria-label="Px Sugeridos"
          onClick={() => {
            setAbierto(false);
            setPxSugeridosOpen(true);
          }}
        >
          <ListChecks className="h-3 w-3 shrink-0" aria-hidden />
          Px Sugeridos
        </Button>
      </div>

      <div
        ref={tablaScrollRef}
        className="contenedor-tabla-gestion relative z-0 min-h-0 flex-1 overflow-y-auto border-primary"
      >
        <Table className="w-full table-fixed" scrollX={false}>
          <colgroup>
            <col style={{ width: `${REMITO_COL_PCT.acciones}%` }} />
            <col style={{ width: `${REMITO_COL_PCT.cod}%` }} />
            <col style={{ width: `${REMITO_COL_PCT.descripcion}%` }} />
            <col style={{ width: `${REMITO_COL_PCT.cant}%` }} />
            <col style={{ width: `${REMITO_COL_PCT.pxLista}%` }} />
            <col style={{ width: `${REMITO_COL_PCT.desc}%` }} />
            <col style={{ width: `${REMITO_COL_PCT.pxConDesc}%` }} />
            <col style={{ width: `${REMITO_COL_PCT.total}%` }} />
          </colgroup>
          <TableHeader>
            <TableRow>
              <TableHead className="min-w-0 text-center" aria-label="Acciones" />
              <TableHead className="min-w-0 text-center">COD.</TableHead>
              <TableHead className="min-w-0 text-center">DESCRIPCIÓN</TableHead>
              <TableHead className="min-w-0 text-center">CANT.</TableHead>
              <TableHead className="min-w-0 text-center">PX. LISTA</TableHead>
              <TableHead className="min-w-0 text-center">DESC.</TableHead>
              <TableHead className="min-w-0 text-center">PX C/ DESC.</TableHead>
              <TableHead className="min-w-0 text-center">TOTAL</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {lineas.length === 0 ? (
              <EmptyTableRow colSpan={8} message="Sin ítems." />
            ) : (
              lineas.map((linea) => {
                const pctLinea = porcentajeDescuentoLinea(linea, pctGlobal);
                const pxDesc = pxConDescuento(linea.pxLista, pctLinea);
                const totalFila = totalLineaConDescuento(linea, pctLinea);
                const descNorm =
                  linea.descuentoPctEspecial != null
                    ? (Math.round(linea.descuentoPctEspecial * 100) / 100).toFixed(
                        2
                      )
                    : pctGlobal > 0
                      ? pctToNorm(pctGlobal)
                      : "";
                const comentarioVisible = linea.comentario.trim();
                const descripcionVisible = descripcionConCodColor(
                  linea.descripcion,
                  linea.codColor
                );
                return (
                  <TableRow key={linea.key}>
                    <TableCell className="celda-datos min-w-0 text-center">
                      <div
                        className={cn(
                          TABLE_ROW_CELL_ICON_ACTIONS_FLEX_CLASS,
                          "flex-nowrap gap-1 p-0.5"
                        )}
                      >
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className={cn(
                            TABLE_ROW_ICON_BUTTON_FILLED_BRAND_CLASS,
                            "!h-7 !w-7 min-h-7 min-w-7 shrink-0 !p-0"
                          )}
                          title="Eliminar ítem"
                          aria-label={`Eliminar ${linea.descripcion}`}
                          onClick={() => eliminarLinea(linea.key)}
                        >
                          <Trash2
                            className={TABLE_ROW_ACTION_ICON_CLASS}
                            aria-hidden
                          />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className={cn(
                            TABLE_ROW_ICON_BUTTON_FILLED_BRAND_CLASS,
                            "!h-7 !w-7 min-h-7 min-w-7 shrink-0 !p-0"
                          )}
                          title="Comentario"
                          aria-label={`Comentario de ${linea.descripcion}`}
                          onClick={() => {
                            setStockModalItem(null);
                            setStockCantidadLinea(null);
                            setComentarioLineaKey(linea.key);
                          }}
                        >
                          <MessageSquare
                            className={TABLE_ROW_ACTION_ICON_CLASS}
                            aria-hidden
                          />
                        </Button>
                        {(() => {
                          const filasStock = stockPorCod[linea.codTienda];
                          const stockListo = filasStock != null;
                          const cobertura = stockListo
                            ? evaluarCoberturaStock({
                                cantidad: cantidadDeLinea(linea),
                                sucursalCodigo: sucursalUsuario,
                                stockPorSucursal: filasStock,
                              })
                            : null;
                          const claseStock =
                            cobertura?.estado === "otras_sucursales"
                              ? FACTURA_LINEA_STOCK_BTN_OTRAS_CLASS
                              : cobertura?.estado === "insuficiente"
                                ? FACTURA_LINEA_STOCK_BTN_INSUFICIENTE_CLASS
                                : FACTURA_LINEA_STOCK_BTN_ACTIVA_CLASS;
                          const tituloStock = !stockListo
                            ? "Consultando stock"
                            : cobertura?.estado === "sucursal_activa"
                              ? "Hay stock en la sucursal activa"
                              : cobertura?.estado === "otras_sucursales"
                                ? "El stock alcanza entre sucursales"
                                : "No alcanza el stock";
                          return (
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className={cn(
                                claseStock,
                                "!h-7 !w-7 min-h-7 min-w-7 shrink-0 !p-0"
                              )}
                              disabled={!stockListo}
                              title={tituloStock}
                              aria-label={`${tituloStock} de ${linea.descripcion}`}
                              onClick={() => {
                                if (!filasStock) return;
                                setComentarioLineaKey(null);
                                setStockDesdeAvanzada(false);
                                setStockCantidadLinea(cantidadDeLinea(linea));
                                setStockModalItem({
                                  codTienda: linea.codTienda,
                                  descripcion: descripcionVisible,
                                  pxLista: linea.pxLista,
                                  stock:
                                    filasStock.find(
                                      (f) =>
                                        sucursalUsuario != null &&
                                        f.codigo.trim().toLowerCase() ===
                                          sucursalUsuario.trim().toLowerCase()
                                    )?.stock ?? 0,
                                  stockPorSucursal: filasStock,
                                  tintometrico: null,
                                  idMarca: linea.idMarca,
                                  idRubro: linea.idRubro,
                                  idSubRubro: linea.idSubRubro,
                                  precioEditable: linea.precioEditable,
                                  descEspeciales: [],
                                  prioridadVenta: null,
                                });
                              }}
                            >
                              <Store className={TABLE_ROW_ACTION_ICON_CLASS} aria-hidden />
                            </Button>
                          );
                        })()}
                      </div>
                    </TableCell>
                    <TableCell className="celda-datos min-w-0 truncate text-center tabular-nums">
                      {linea.codTienda}
                    </TableCell>
                    <TableCell className="celda-datos min-w-0 text-center">
                      <div className="flex min-w-0 flex-col items-center gap-0.5">
                        <span className="w-full min-w-0 break-words">
                          {descripcionVisible}
                        </span>
                        {comentarioVisible ? (
                          <span className="w-full min-w-0 break-words text-xs font-medium uppercase tracking-wide text-muted-foreground">
                            {comentarioVisible}
                          </span>
                        ) : null}
                      </div>
                    </TableCell>
                    <TableCell className="celda-datos min-w-0 text-center">
                      <div className="factura-cant-stepper">
                        <Input
                          ref={(el) => {
                            if (el) cantidadInputRefs.current.set(linea.key, el);
                            else cantidadInputRefs.current.delete(linea.key);
                          }}
                          type="text"
                          inputMode="decimal"
                          className="h-[1.75rem] w-[2.75rem] max-w-[2.75rem] shrink-0 px-0.5 text-center tabular-nums"
                          value={
                            cantidadDrafts[linea.key] ??
                            formatCantidadInputValor(linea.cantidad)
                          }
                          aria-label={`Cantidad de ${linea.descripcion}`}
                          onFocus={(e) => e.currentTarget.select()}
                          onChange={(e) =>
                            actualizarCantidad(linea.key, e.target.value)
                          }
                          onBlur={() =>
                            confirmarCantidadDraft(linea.key, linea.cantidad)
                          }
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              confirmarCantidadYVolverABuscar();
                            }
                          }}
                        />
                        <BotoneraStepperVertical
                          onAumentar={() => ajustarCantidad(linea.key, linea.cantidad, 1)}
                          onDisminuir={() => ajustarCantidad(linea.key, linea.cantidad, -1)}
                          ariaAumentar={`Aumentar cantidad de ${linea.descripcion}`}
                          ariaDisminuir={`Disminuir cantidad de ${linea.descripcion}`}
                        />
                      </div>
                    </TableCell>
                    <TableCell className="celda-datos min-w-0 text-center tabular-nums">
                      {linea.precioEditable ? (
                        <MontoArInput
                          valueNormalized={montoArNumberToNormalizedString(linea.pxLista)}
                          onValueNormalizedChange={(next) => actualizarPxLista(linea.key, next)}
                          className="h-8 w-full min-w-0 text-center tabular-nums"
                          aria-label={`Px. lista de ${linea.descripcion}`}
                        />
                      ) : (
                        <span className="truncate">{`$${fmtPrecio(linea.pxLista)}`}</span>
                      )}
                    </TableCell>
                    <TableCell className="celda-datos min-w-0 text-center">
                      <PorcentajeCentInput
                        valueNormalized={descNorm}
                        onValueNormalizedChange={(next) =>
                          actualizarDescLinea(linea.key, next)
                        }
                        maxCents={FACTURA_DESCUENTO_MAX_CENTS}
                        treatEmptyNormalizedAsBlank
                        pctSuffixAlwaysVisible
                        className={DESC_INPUT_CLASS}
                        aria-label={`Descuento de ${linea.descripcion}`}
                      />
                    </TableCell>
                    <TableCell className="celda-datos min-w-0 truncate text-center tabular-nums">
                      {`$${fmtPrecio(pxDesc)}`}
                    </TableCell>
                    <TableCell className="celda-datos min-w-0 truncate text-center tabular-nums">
                      {`$${fmtPrecio(totalFila)}`}
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>

      <div
        className={cn(
          "pie-pagina flex min-h-12 shrink-0 items-center justify-center gap-2 overflow-hidden rounded-md px-2 py-1.5"
        )}
        aria-label="Resumen de totales"
      >
        <div className={cn("finanzas-resumen-tarjeta", "min-w-0 flex-1")}>
            <span className={PIE_ETIQUETA_CLASS}>CANT. ITEMS</span>
            <span className={PIE_VALOR_CLASS}>{fmtNumero(resumen.totalItem)}</span>
          </div>
          <div className={cn("finanzas-resumen-tarjeta", "min-w-0 flex-1")}>
            <span className={PIE_ETIQUETA_CLASS}>TOTAL S/ DESC.</span>
            <span className={PIE_VALOR_CLASS}>{`$${fmtPrecio(resumen.totalLista)}`}</span>
          </div>
          <div className={cn("finanzas-resumen-tarjeta", "min-w-0 flex-1")}>
            <span className={PIE_ETIQUETA_CLASS}>DESC. PROMEDIO</span>
            <span className={PIE_VALOR_CLASS}>
              {fmtPorcentajeTabla(resumen.descPctPromedio)}
            </span>
          </div>
          <div className={cn("finanzas-resumen-tarjeta", "min-w-0 flex-1")}>
            <span className={PIE_ETIQUETA_CLASS}>DESC.</span>
            <span className={PIE_VALOR_CLASS}>{`$${fmtPrecio(resumen.descPesos)}`}</span>
          </div>
          <div className={cn("finanzas-resumen-tarjeta", "min-w-0 flex-1")}>
            <span className={PIE_ETIQUETA_CLASS}>TOTAL C/ DESC.</span>
            <span className={PIE_VALOR_CLASS}>{`$${fmtPrecio(resumen.totalConDesc)}`}</span>
          </div>
      </div>

      {abierto && puedeBuscar ? (
        <div className="pointer-events-none absolute inset-4 z-[70]">
          <div
            id={listboxId}
            role="listbox"
            className={cn(
              TYPEAHEAD_LISTBOX_PANEL_CLASS,
              TYPEAHEAD_LISTBOX_PANEL_FILL_BLOCK_CLASS,
              "pointer-events-auto"
            )}
          >
            {loading || isDebouncing ? (
              <p className="px-3 py-3 text-sm text-muted-foreground">Buscando…</p>
            ) : sugerencias.length === 0 ? (
              <p className="px-3 py-3 text-sm text-muted-foreground">
                Sin resultados.
              </p>
            ) : (
              <FacturaProductoBusquedaLista
                items={sugerencias}
                sucursalCodigo={sucursalUsuario}
                activoIndex={highlight}
                onActivar={setHighlight}
                onElegir={(item) => elegirProductoBusqueda(item)}
                onVerStock={(item) => {
                  setAbierto(false);
                  setStockDesdeAvanzada(false);
                  setStockCantidadLinea(null);
                  setStockModalItem(item);
                }}
                onVerEspeciales={(item) => {
                  setAbierto(false);
                  setEspecialesDesdeAvanzada(false);
                  setEspecialesModalItem(item);
                }}
                descuento={descuento}
                lineas={lineas}
                className="min-h-0 flex-1"
              />
            )}
          </div>
        </div>
      ) : null}

      <FacturaPxSugeridosModal
        open={pxSugeridosOpen}
        onOpenChange={setPxSugeridosOpen}
        onElegir={(fila) => {
          void agregarDesdePxSugerido(fila);
        }}
        elegirOcupado={cargandoPxSugerido}
      />

      <FacturaBusquedaAvanzadaModal
        key={busquedaAvanzadaOpen ? "busqueda-avanzada-abierta" : "busqueda-avanzada-cerrada"}
        open={
          busquedaAvanzadaOpen &&
          stockModalItem == null &&
          especialesModalItem == null &&
          prioridadOferta == null
        }
        onOpenChange={(open) => {
          if (!open && (stockDesdeAvanzada || especialesDesdeAvanzada || prioridadDesdeAvanzada)) return;
          setBusquedaAvanzadaOpen(open);
          if (!open) {
            setStockDesdeAvanzada(false);
            setEspecialesDesdeAvanzada(false);
          }
        }}
        sucursalCodigo={sucursalUsuario}
        descuento={descuento}
        lineas={lineas}
        onElegir={(item) => {
          elegirProductoBusqueda(item, { desdeAvanzada: true, mantenerBusqueda: true });
        }}
        onVerStock={(item) => {
          setStockDesdeAvanzada(true);
          setStockCantidadLinea(null);
          setStockModalItem(item);
        }}
        onVerEspeciales={(item) => {
          setEspecialesDesdeAvanzada(true);
          setEspecialesModalItem(item);
        }}
      />

      <FacturaPrioridadOfertaModal
        item={prioridadOferta}
        descuento={descuento}
        lineas={lineas}
        onOpenChange={(open) => {
          if (open) return;
          const desdeAvanzada = prioridadDesdeAvanzada;
          setPrioridadOferta(null);
          setPrioridadDesdeAvanzada(false);
          setPrioridadMantenerBusqueda(false);
          if (desdeAvanzada) return;
          const qActual = q.trim();
          if (qActual.length >= FACTURA_BUSQUEDA_PRODUCTOS_MIN_CHARS) {
            void fetchSugerencias(qActual);
            setAbierto(true);
          }
        }}
        onElegir={confirmarPrioridadOferta}
      />

      <FacturaProductoStockModal
        open={stockModalOpen}
        onOpenChange={(open) => {
          if (!open) {
            const volverAvanzada = stockDesdeAvanzada;
            const desdeLinea = stockCantidadLinea != null;
            setStockModalItem(null);
            setStockDesdeAvanzada(false);
            setStockCantidadLinea(null);
            if (volverAvanzada || desdeLinea) return;
            const qActual = q.trim();
            if (qActual.length >= FACTURA_BUSQUEDA_PRODUCTOS_MIN_CHARS) {
              void fetchSugerencias(qActual);
              setAbierto(true);
            }
            queueMicrotask(() => {
              ref.current?.focus();
            });
          }
        }}
        producto={stockModalItem}
        sucursalCodigo={sucursalUsuario}
        cantidadSolicitada={stockCantidadLinea}
      />

      <FacturaDescEspecialesItemModal
        open={especialesModalOpen}
        onOpenChange={(open) => {
          if (!open) {
            const volverAvanzada = especialesDesdeAvanzada;
            setEspecialesModalItem(null);
            setEspecialesDesdeAvanzada(false);
            if (volverAvanzada) return;
            const qActual = q.trim();
            if (qActual.length >= FACTURA_BUSQUEDA_PRODUCTOS_MIN_CHARS) {
              void fetchSugerencias(qActual);
              setAbierto(true);
            }
            queueMicrotask(() => {
              ref.current?.focus();
            });
          }
        }}
        producto={especialesModalItem}
      />

      <FacturaDescuentoModal
        key={descuentoModalOpen ? "factura-desc-open" : "factura-desc-closed"}
        open={descuentoModalOpen}
        onOpenChange={setDescuentoModalOpen}
        totalLista={resumen.totalLista}
        descuentoActual={descuento}
        promosFormaPago={promosFormaPago}
        onAplicar={aplicarDescuentoDesdeModal}
      />

      {tintometricoPendiente ? (
        <FacturaTintometricoModal
          key={`tint-${tintometricoPendiente.item.codTienda}`}
          open
          onOpenChange={(open) => {
            if (open) return;
            setTintometricoPendiente(null);
            if (pendingFocusCantidadKeyRef.current == null) {
              queueMicrotask(() => ref.current?.focus());
            }
          }}
          descripcion={tintometricoPendiente.item.descripcion}
          idMarcaProducto={tintometricoPendiente.item.tintometrico?.idMarca ?? null}
          onConfirmar={(datos) =>
            agregarItem(
              tintometricoPendiente.item,
              { mantenerBusqueda: tintometricoPendiente.mantenerBusqueda },
              datos
            )
          }
        />
      ) : null}

      {comentarioLinea ? (
        <FacturaLineaComentarioModal
          key={`comentario-${comentarioLinea.key}`}
          open={comentarioModalOpen}
          onOpenChange={(open) => {
            if (!open) setComentarioLineaKey(null);
          }}
          descripcionItem={comentarioLinea.descripcion}
          comentarioInicial={comentarioLinea.comentario}
          onGuardar={(comentario) =>
            actualizarComentarioLinea(comentarioLinea.key, comentario)
          }
        />
      ) : null}
    </div>
  );
}
