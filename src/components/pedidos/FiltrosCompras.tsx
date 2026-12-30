"use client";

import { useRef, useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import FilterBar, {
  FiltroIndividualContainer,
  FilaFiltrosDesplegables,
  FilterRowSelection,
  FilterRowSearch,
  FILTER_SELECT_WRAPPER_CLASS,
  LimpiarFiltrosButton,
  SELECT_TRIGGER_FILTER_CLASS,
} from "@/components/FilterBar";
import FiltroBusquedaInput from "@/components/shared/FiltroBusquedaInput";
import { useFiltrosConBusqueda } from "@/lib/hooks/useFiltrosConBusqueda";
import { SUCURSALES_PREFERIDAS } from "@/lib/sucursalPreferida";
import {
  FILTROS_CONTENEDOR_TIENDA_CARD_CLASS,
  FLEX_ITEMS_CENTER_GAP_3_CLASS,
} from "@/lib/ui-classes";

interface Props {
  proveedores: Array<{ id: string; nombre: string; prefijo: string }>;
  proveedorId: string;
  sucursalCodigo: string;
  q: string;
}

export default function FiltrosCompras({ proveedores, proveedorId, sucursalCodigo, q }: Props) {
  const pathname = usePathname();
  const router = useRouter();
  const qLocalRef = useRef(q);

  function applyNavigate(
    updates: Partial<{ proveedorId: string; sucursalCodigo: string; q: string }>
  ) {
    const nextProveedor = updates.proveedorId ?? proveedorId;
    const nextSucursal = updates.sucursalCodigo ?? sucursalCodigo;
    const nextQ = updates.q ?? qLocalRef.current;

    const search = new URLSearchParams();
    search.set("pagina", "1");
    if (nextProveedor.trim()) search.set("proveedor", nextProveedor.trim());
    if (nextSucursal) search.set("sucursal", nextSucursal);
    if (nextQ.trim()) search.set("q", nextQ.trim());
    router.push(`${pathname}?${search.toString()}`);
  }

  const {
    q: qLocal,
    setQ: setQLocal,
    ref: inputRef,
    handleQChange,
    isDebouncing,
    prepareNavigate,
  } = useFiltrosConBusqueda({
    qActual: q,
    debounceMs: 700,
    focusStorageKey: "filtros-compras-focus",
    onDebouncedSearch: (value) => {
      prepareNavigate();
      applyNavigate({ q: value });
    },
  });

  useEffect(() => {
    qLocalRef.current = qLocal;
  }, [qLocal]);

  function limpiarFiltros() {
    setQLocal("");
    applyNavigate({ proveedorId: "", sucursalCodigo: "", q: "" });
  }

  return (
    <FilterBar className={FILTROS_CONTENEDOR_TIENDA_CARD_CLASS}>
      <FilterRowSelection>
        <FilaFiltrosDesplegables>
          <FiltroIndividualContainer
            className={FILTER_SELECT_WRAPPER_CLASS}
            activo={Boolean(proveedorId.trim())}
            onLimpiar={() => applyNavigate({ proveedorId: "" })}
          >
            <Select value={proveedorId} onValueChange={(v) => applyNavigate({ proveedorId: v })}>
              <SelectTrigger className={SELECT_TRIGGER_FILTER_CLASS}>
                <SelectValue placeholder="PROVEEDOR" />
              </SelectTrigger>
              <SelectContent
                position="popper"
                side="bottom"
                align="start"
                className="select-content-filtro"
              >
                {proveedores.map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    [{p.prefijo}] {p.nombre}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FiltroIndividualContainer>

          <FiltroIndividualContainer
            className={FILTER_SELECT_WRAPPER_CLASS}
            activo={Boolean(sucursalCodigo)}
            onLimpiar={() => applyNavigate({ sucursalCodigo: "" })}
          >
            <Select
              value={sucursalCodigo}
              onValueChange={(v) => applyNavigate({ sucursalCodigo: v })}
            >
              <SelectTrigger className={SELECT_TRIGGER_FILTER_CLASS}>
                <SelectValue placeholder="SUCURSAL" />
              </SelectTrigger>
              <SelectContent
                position="popper"
                side="bottom"
                align="start"
                className="select-content-filtro"
              >
                {SUCURSALES_PREFERIDAS.map((s) => (
                  <SelectItem key={s.value} value={s.value}>
                    {s.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FiltroIndividualContainer>

          <div />
          <div />
          <div />
        </FilaFiltrosDesplegables>
      </FilterRowSelection>

      <div className={FLEX_ITEMS_CENTER_GAP_3_CLASS}>
        <FilterRowSearch className="flex-1">
          <FiltroBusquedaInput
            id="filtro-compras-busqueda"
            placeholder="BUSCAR POR N° DE COMPROBANTE..."
            value={qLocal}
            onChange={handleQChange}
            isDebouncing={isDebouncing}
            inputRef={inputRef}
          />
        </FilterRowSearch>
        <LimpiarFiltrosButton onClick={limpiarFiltros} />
      </div>
    </FilterBar>
  );
}
