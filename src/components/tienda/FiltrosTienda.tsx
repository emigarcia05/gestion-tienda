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

const FOCUS_KEY = "filtros-tienda-focus";

interface Props {
  marcas: string[];
  rubros: string[];
  subRubros: string[];
  lineas: string[];
  colores: string[];
  presentaciones: string[];
  qActual: string;
  marcaActual: string;
  rubroActual: string;
  subRubroActual: string;
  lineaActual: string;
  colorActual: string;
  presentacionActual: string;
  vinculadoActual: string;
}

export default function FiltrosTienda({
  marcas,
  rubros,
  subRubros,
  lineas,
  colores,
  presentaciones,
  qActual,
  marcaActual,
  rubroActual,
  subRubroActual,
  lineaActual,
  colorActual,
  presentacionActual,
  vinculadoActual,
}: Props) {
  const pathname = usePathname();
  const router = useRouter();

  const {
    q,
    setQ,
    ref: inputRef,
    handleQChange,
    isDebouncing,
    prepareNavigate,
  } = useFiltrosConBusqueda({
    qActual,
    debounceMs: 700,
    focusStorageKey: FOCUS_KEY,
    onDebouncedSearch: (value) => {
      prepareNavigate();
      navigate({ q: value });
    },
  });

  function navigate(updates: {
    q?: string;
    marca?: string;
    rubro?: string;
    subRubro?: string;
    linea?: string;
    color?: string;
    presentacion?: string;
    vinculado?: string;
  }) {
    const p = new URLSearchParams();
    const qVal = updates.q !== undefined ? updates.q : q;
    const marcaVal = updates.marca !== undefined ? updates.marca : marcaActual;
    const rubroVal = updates.rubro !== undefined ? updates.rubro : rubroActual;
    const subRubroVal = updates.subRubro !== undefined ? updates.subRubro : subRubroActual;
    const lineaVal = updates.linea !== undefined ? updates.linea : lineaActual;
    const colorVal = updates.color !== undefined ? updates.color : colorActual;
    const presentacionVal =
      updates.presentacion !== undefined ? updates.presentacion : presentacionActual;
    const vincVal = updates.vinculado !== undefined ? updates.vinculado : vinculadoActual;
    if (qVal) p.set("q", qVal);
    if (rubroVal) p.set("rubro", rubroVal);
    if (subRubroVal) p.set("subRubro", subRubroVal);
    if (marcaVal) p.set("marca", marcaVal);
    if (lineaVal) p.set("linea", lineaVal);
    if (colorVal) p.set("color", colorVal);
    if (presentacionVal) p.set("presentacion", presentacionVal);
    if (vincVal) p.set("vinculado", vincVal);
    const query = p.toString();
    router.push(query ? `${pathname}?${query}` : pathname);
  }

  function limpiarFiltros() {
    setQ("");
    router.push(pathname);
  }

  return (
    <FilterBar className="filtros-contenedor-tienda bg-card">
      <FilterRowSelection>
        <FilaFiltrosDesplegables columnas={7}>
          <FiltroCatalogo
            id="filtro-tienda-rubro"
            placeholder="RUBRO"
            etiquetaSin="SIN RUBRO"
            value={rubroActual}
            opciones={rubros}
            onChange={(value) => navigate({ rubro: value, subRubro: "" })}
          />
          <FiltroCatalogo
            id="filtro-tienda-sub-rubro"
            placeholder="SUB-RUBRO"
            etiquetaSin="SIN SUB-RUBRO"
            value={subRubroActual}
            opciones={subRubros}
            onChange={(value) => navigate({ subRubro: value })}
          />
          <FiltroCatalogo
            id="filtro-tienda-marca"
            placeholder="MARCA"
            etiquetaSin="SIN MARCA"
            value={marcaActual}
            opciones={marcas}
            onChange={(value) => navigate({ marca: value, linea: "" })}
          />
          <FiltroCatalogo
            id="filtro-tienda-linea"
            placeholder="LÍNEA"
            etiquetaSin="SIN LÍNEA"
            value={lineaActual}
            opciones={lineas}
            onChange={(value) => navigate({ linea: value })}
          />
          <FiltroCatalogo
            id="filtro-tienda-color"
            placeholder="COLOR"
            etiquetaSin="SIN COLOR"
            value={colorActual}
            opciones={colores}
            onChange={(value) => navigate({ color: value })}
          />
          <FiltroCatalogo
            id="filtro-tienda-presentacion"
            placeholder="PRESENTACIÓN"
            etiquetaSin="SIN PRESENTACIÓN"
            value={presentacionActual}
            opciones={presentaciones}
            onChange={(value) => navigate({ presentacion: value })}
          />
          <FiltroIndividualContainer
            className={FILTER_SELECT_WRAPPER_CLASS}
            activo={Boolean(vinculadoActual)}
            onLimpiar={() => navigate({ vinculado: "" })}
          >
            <Select value={vinculadoActual ?? ""} onValueChange={(v) => navigate({ vinculado: v })}>
              <SelectTrigger id="filtro-tienda-vinculado" className="input-filtro-unificado">
                <SelectValue placeholder="VINCULADO" />
              </SelectTrigger>
              <SelectContent position="popper" side="bottom" align="start" className="select-content-filtro">
                <SelectItem value="no">NO</SelectItem>
                <SelectItem value="si">SI</SelectItem>
              </SelectContent>
            </Select>
          </FiltroIndividualContainer>
        </FilaFiltrosDesplegables>
      </FilterRowSelection>
      <div className="flex items-center gap-3">
        <FilterRowSearch className="flex-1">
          <FiltroBusquedaInput
            id="filtro-tienda-busqueda"
            placeholder="BUSCAR POR DESCRIPCIÓN, CÓDIGO O MARCA..."
            value={q}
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

function FiltroCatalogo({
  id,
  placeholder,
  etiquetaSin,
  value,
  opciones,
  onChange,
}: {
  id: string;
  placeholder: string;
  etiquetaSin: string;
  value: string;
  opciones: string[];
  onChange: (value: string) => void;
}) {
  return (
    <FiltroIndividualContainer
      className={FILTER_SELECT_WRAPPER_CLASS}
      activo={Boolean(value)}
      onLimpiar={() => onChange("")}
    >
      <Select value={value ?? ""} onValueChange={onChange}>
        <SelectTrigger id={id} className="input-filtro-unificado">
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent position="popper" side="bottom" align="start" className="select-content-filtro">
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
