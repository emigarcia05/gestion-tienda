"use client";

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
  FilterRowSelection,
  FilterRowSearch,
  FilaFiltrosDesplegables,
  FILTER_SELECT_WRAPPER_CLASS,
  LimpiarFiltrosButton,
} from "@/components/FilterBar";
import FiltroBusquedaInput from "@/components/shared/FiltroBusquedaInput";
import { useFiltrosConBusqueda } from "@/lib/hooks/useFiltrosConBusqueda";
import { FILTRO_CATALOGO_SIN } from "@/lib/filtroCatalogoProducto";
import type { ControlStockData, Sucursal } from "@/actions/stock";

interface Props {
  data: ControlStockData;
  sucursalActual: Sucursal | null;
  qActual: string;
  rubroActual: string;
  subRubroActual: string;
  marcaActual: string;
  lineaActual: string;
  colorActual: string;
  soloNegativoActual: boolean;
}

type FiltrosStockUpdates = {
  q?: string;
  rubro?: string;
  subRubro?: string;
  marca?: string;
  linea?: string;
  color?: string;
  soloNegativo?: boolean;
};

export default function FiltrosStock({
  data,
  sucursalActual,
  qActual,
  rubroActual,
  subRubroActual,
  marcaActual,
  lineaActual,
  colorActual,
  soloNegativoActual,
}: Props) {
  const pathname = usePathname();
  const router = useRouter();

  const {
    q,
    setQ,
    ref: inputRef,
    handleQChange,
    isDebouncing,
  } = useFiltrosConBusqueda({
    qActual,
    debounceMs: 700,
    onDebouncedSearch: (value) => navigate({ q: value }),
  });

  function buildParams(updates: FiltrosStockUpdates): URLSearchParams {
    const p = new URLSearchParams();
    const qVal = updates.q !== undefined ? updates.q : q;
    const rubroVal = updates.rubro !== undefined ? updates.rubro : rubroActual;
    const subRubroVal =
      updates.subRubro !== undefined ? updates.subRubro : subRubroActual;
    const marcaVal = updates.marca !== undefined ? updates.marca : marcaActual;
    const lineaVal = updates.linea !== undefined ? updates.linea : lineaActual;
    const colorVal = updates.color !== undefined ? updates.color : colorActual;
    const soloVal =
      updates.soloNegativo !== undefined
        ? updates.soloNegativo
        : soloNegativoActual;

    if (sucursalActual) p.set("sucursal", sucursalActual);
    if (qVal) p.set("q", qVal);
    if (rubroVal) p.set("rubro", rubroVal);
    if (subRubroVal) p.set("subRubro", subRubroVal);
    if (marcaVal) p.set("marca", marcaVal);
    if (lineaVal) p.set("linea", lineaVal);
    if (colorVal) p.set("color", colorVal);
    if (soloVal) p.set("soloNegativo", "true");
    return p;
  }

  function navigate(updates: FiltrosStockUpdates) {
    const p = buildParams(updates);
    const query = p.toString();
    router.push(query ? `${pathname}?${query}` : pathname);
  }

  function limpiarFiltros() {
    setQ("");
    if (sucursalActual) {
      router.push(`${pathname}?sucursal=${sucursalActual}`);
    } else {
      router.push(pathname);
    }
  }

  const sucursalSeleccionada = sucursalActual !== null;

  return (
    <FilterBar className="filtros-contenedor-tienda bg-card">
      <FilterRowSelection>
        <FilaFiltrosDesplegables columnas={6}>
          <FiltroCatalogo
            id="filtro-stock-rubro"
            placeholder="RUBRO"
            etiquetaSin="SIN RUBRO"
            value={rubroActual}
            opciones={data.rubros}
            disabled={!sucursalSeleccionada}
            onChange={(value) => navigate({ rubro: value, subRubro: "" })}
          />
          <FiltroCatalogo
            id="filtro-stock-sub-rubro"
            placeholder="SUB-RUBRO"
            etiquetaSin="SIN SUB-RUBRO"
            value={subRubroActual}
            opciones={data.subRubros}
            disabled={!sucursalSeleccionada}
            onChange={(value) => navigate({ subRubro: value })}
          />
          <FiltroCatalogo
            id="filtro-stock-marca"
            placeholder="MARCA"
            etiquetaSin="SIN MARCA"
            value={marcaActual}
            opciones={data.marcas}
            disabled={!sucursalSeleccionada}
            onChange={(value) => navigate({ marca: value, linea: "" })}
          />
          <FiltroCatalogo
            id="filtro-stock-linea"
            placeholder="LÍNEA"
            etiquetaSin="SIN LÍNEA"
            value={lineaActual}
            opciones={data.lineas}
            disabled={!sucursalSeleccionada}
            onChange={(value) => navigate({ linea: value })}
          />
          <FiltroCatalogo
            id="filtro-stock-color"
            placeholder="COLOR"
            etiquetaSin="SIN COLOR"
            value={colorActual}
            opciones={data.colores}
            disabled={!sucursalSeleccionada}
            onChange={(value) => navigate({ color: value })}
          />
          <FiltroIndividualContainer
            className={FILTER_SELECT_WRAPPER_CLASS}
            activo={soloNegativoActual}
            onLimpiar={() => navigate({ soloNegativo: false })}
          >
            <Select
              value={soloNegativoActual ? "negativo" : undefined}
              onValueChange={(value) =>
                navigate({ soloNegativo: value === "negativo" })
              }
              disabled={!sucursalSeleccionada}
            >
              <SelectTrigger
                id="filtro-stock-estado"
                className="input-filtro-unificado"
              >
                <SelectValue placeholder="STOCK" />
              </SelectTrigger>
              <SelectContent
                position="popper"
                side="bottom"
                align="start"
                className="select-content-filtro"
              >
                <SelectItem value="negativo">STOCK NEGATIVO</SelectItem>
              </SelectContent>
            </Select>
          </FiltroIndividualContainer>
        </FilaFiltrosDesplegables>
      </FilterRowSelection>
      <div className="flex items-center gap-3">
        <FilterRowSearch className="flex-1">
          <FiltroBusquedaInput
            id="filtro-stock-busqueda"
            placeholder="BUSCAR POR DESCRIPCIÓN O CÓDIGO..."
            value={q}
            onChange={handleQChange}
            isDebouncing={isDebouncing}
            inputRef={inputRef}
            disabled={!sucursalSeleccionada}
          />
        </FilterRowSearch>
        <LimpiarFiltrosButton onClick={limpiarFiltros} />
      </div>
    </FilterBar>
  );
}

function FiltroCatalogo({
  id,
  placeholder,
  etiquetaSin,
  value,
  opciones,
  disabled,
  onChange,
}: {
  id: string;
  placeholder: string;
  etiquetaSin: string;
  value: string;
  opciones: string[];
  disabled: boolean;
  onChange: (value: string) => void;
}) {
  return (
    <FiltroIndividualContainer
      className={FILTER_SELECT_WRAPPER_CLASS}
      activo={Boolean(value)}
      onLimpiar={() => onChange("")}
    >
      <Select value={value ?? ""} onValueChange={onChange} disabled={disabled}>
        <SelectTrigger id={id} className="input-filtro-unificado">
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent
          position="popper"
          side="bottom"
          align="start"
          className="select-content-filtro"
        >
          <SelectItem value={FILTRO_CATALOGO_SIN}>{etiquetaSin}</SelectItem>
          {opciones
            .filter((opcion) => opcion !== FILTRO_CATALOGO_SIN)
            .map((opcion) => (
              <SelectItem key={opcion} value={opcion}>
                {opcion}
              </SelectItem>
            ))}
        </SelectContent>
      </Select>
    </FiltroIndividualContainer>
  );
}
