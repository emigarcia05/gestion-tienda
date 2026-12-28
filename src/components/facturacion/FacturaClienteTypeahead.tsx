"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { toast } from "sonner";
import { buscarClientesFacturaAction } from "@/actions/factura";
import FacturaClienteTypeaheadLista from "@/components/facturacion/FacturaClienteTypeaheadLista";
import { consultaListadoEsNumero } from "@/lib/busquedaListadoComprobante";
import { INPUT_FILTER_CLASS } from "@/components/FilterBar";
import { Input } from "@/components/ui/input";
import { etiquetaClienteListado, type ClienteListaItem } from "@/lib/envios";
import {
  FACTURA_BUSQUEDA_CLIENTES_MIN_CHARS,
  FACTURA_BUSQUEDA_CLIENTES_TAKE,
} from "@/lib/factura";
import { useFiltrosConBusqueda } from "@/lib/hooks/useFiltrosConBusqueda";
import {
  TYPEAHEAD_LISTBOX_ANCHOR_CLASS,
  TYPEAHEAD_LISTBOX_ANCHOR_OPEN_CLASS,
} from "@/lib/ui-classes";
import { cn } from "@/lib/utils";

interface Props {
  id: string;
  /** Cliente elegido; `null` = input libre para buscar. */
  seleccionado: ClienteListaItem | null;
  /** Elegir de la lista o `null` cuando el usuario vuelve a escribir. */
  onSeleccionar: (item: ClienteListaItem | null) => void;
  /** Texto ya quieto (300 ms). Un N° no abre el listado de clientes. */
  onTextoChange?: (value: string) => void;
  placeholder?: string;
  ariaLabel?: string;
  className?: string;
}

/**
 * Buscador de clientes (≥ 3 caracteres, `buscarClientesFacturaAction`) con lista
 * CLIENTE | PINTOR | SALDO. Solo elige: sin alta ni edición de cliente.
 */
export default function FacturaClienteTypeahead({
  id,
  seleccionado,
  onSeleccionar,
  onTextoChange,
  placeholder = "BUSCAR CLIENTE...",
  ariaLabel = "Cliente",
  className,
}: Props) {
  const listboxId = useId();
  const wrapRef = useRef<HTMLDivElement>(null);
  const seleccionadoIdRef = useRef<string | null>(seleccionado?.id ?? null);
  const [sugerencias, setSugerencias] = useState<ClienteListaItem[]>([]);
  const [highlight, setHighlight] = useState(0);
  const [abierto, setAbierto] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    seleccionadoIdRef.current = seleccionado?.id ?? null;
  }, [seleccionado?.id]);

  const fetchSugerencias = useCallback(async (value: string) => {
    if (seleccionadoIdRef.current != null) return;
    const qTrim = value.trim();
    if (qTrim.length < FACTURA_BUSQUEDA_CLIENTES_MIN_CHARS) {
      setSugerencias([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    const res = await buscarClientesFacturaAction({
      q: qTrim,
      take: FACTURA_BUSQUEDA_CLIENTES_TAKE,
    });
    setLoading(false);
    if (seleccionadoIdRef.current != null) return;
    if (!res.ok) {
      toast.error(res.error ?? "No se pudieron buscar clientes.");
      setSugerencias([]);
      return;
    }
    setSugerencias(res.data.items);
    setHighlight(0);
  }, []);

  const { q, handleQChange, isDebouncing, ref: inputRef } = useFiltrosConBusqueda({
    qActual: seleccionado ? etiquetaClienteListado(seleccionado) : "",
    debounceMs: 300,
    onDebouncedSearch: (value) => {
      onTextoChange?.(value);
      if (consultaListadoEsNumero(value)) {
        setSugerencias([]);
        setAbierto(false);
        setLoading(false);
        return;
      }
      void fetchSugerencias(value);
    },
  });

  const puedeBuscar = q.trim().length >= FACTURA_BUSQUEDA_CLIENTES_MIN_CHARS;
  const listaVisible = abierto && puedeBuscar && seleccionado == null;

  useEffect(() => {
    function onDocPointerDown(e: PointerEvent) {
      const wrap = wrapRef.current;
      if (!wrap || !(e.target instanceof Node) || wrap.contains(e.target)) return;
      setAbierto(false);
    }
    document.addEventListener("pointerdown", onDocPointerDown);
    return () => document.removeEventListener("pointerdown", onDocPointerDown);
  }, []);

  function elegir(item: ClienteListaItem) {
    seleccionadoIdRef.current = item.id;
    setAbierto(false);
    setSugerencias([]);
    onSeleccionar(item);
  }

  function onQChange(next: string) {
    const value = next.toLocaleUpperCase("es-AR");
    if (seleccionado != null) {
      seleccionadoIdRef.current = null;
      onSeleccionar(null);
    }
    handleQChange(value);
    if (consultaListadoEsNumero(value) || value.trim().length < FACTURA_BUSQUEDA_CLIENTES_MIN_CHARS) {
      setAbierto(false);
      setSugerencias([]);
      setLoading(false);
      return;
    }
    setAbierto(true);
  }

  return (
    <div
      ref={wrapRef}
      className={cn(
        TYPEAHEAD_LISTBOX_ANCHOR_CLASS,
        listaVisible && TYPEAHEAD_LISTBOX_ANCHOR_OPEN_CLASS,
        className
      )}
    >
      <Input
        ref={inputRef}
        id={id}
        type="text"
        autoComplete="off"
        role="combobox"
        aria-expanded={listaVisible}
        aria-controls={listboxId}
        aria-autocomplete="list"
        aria-label={ariaLabel}
        placeholder={placeholder}
        value={q}
        onChange={(e) => onQChange(e.target.value)}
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
            setHighlight((h) => (h - 1 + sugerencias.length) % sugerencias.length);
            return;
          }
          if (e.key === "Enter" && listaVisible && sugerencias[highlight]) {
            e.preventDefault();
            elegir(sugerencias[highlight]!);
            return;
          }
          if (e.key === "Escape") setAbierto(false);
        }}
        onFocus={() => {
          if (puedeBuscar) setAbierto(true);
        }}
        className={cn("w-full", INPUT_FILTER_CLASS)}
      />
      {listaVisible ? (
        <FacturaClienteTypeaheadLista
          listboxId={listboxId}
          loading={loading}
          isDebouncing={isDebouncing}
          items={sugerencias}
          highlight={highlight}
          onHighlight={setHighlight}
          onElegir={elegir}
        />
      ) : null}
    </div>
  );
}
