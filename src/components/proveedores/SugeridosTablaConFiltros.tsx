"use client";

import { useState, useEffect } from "react";
import { Check } from "lucide-react";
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
import PieMostrandoPaginacionClient from "@/components/shared/PieMostrandoPaginacionClient";
import TablaListaPreciosVacioFila from "@/components/shared/TablaListaPreciosVacioFila";
import { useFiltrosConBusqueda } from "@/lib/hooks/useFiltrosConBusqueda";
import { etiquetaProveedorConPrefijo } from "@/lib/proveedorEtiqueta";
import { conservarOpcionSeleccionada } from "@/lib/opcionesFiltroConservar";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { fmtPrecio } from "@/lib/format";
import { Button } from "@/components/ui/button";
import {
  TABLE_ROW_CELL_ICON_ACTIONS_FLEX_CLASS,
  TABLE_ROW_ICON_BUTTON_FILLED_BRAND_CLASS,
  FLEX_H_FULL_MIN_H_0_COL_GAP_05_CLASS,
  FILTROS_CONTENEDOR_TIENDA_CARD_CLASS,
  FLEX_ITEMS_CENTER_GAP_3_CLASS,
  W_12_TEXT_CENTER_CLASS,
  CELDA_CENTRO_CLASS,
  CELDA_MONO_NOWRAP_CLASS,
  CELDA_MIN_W_0_OVERFLOW_HIDDEN_CLASS,
  CONTENEDOR_TABLA_NO_SCROLL_X_CLASS,
} from "@/lib/ui-classes";
import { cn } from "@/lib/utils";
import type { FilaListaPrecioParaCliente } from "@/services/listaPrecios.service";
import type { ListaPreciosConOpcionesResult, ListaPreciosFiltrosLecturaInput } from "@/actions/listaPrecios";

type FetchListaPreciosConOpcionesAction = (
  params: ListaPreciosFiltrosLecturaInput
) => Promise<ListaPreciosConOpcionesResult>;

interface ProveedorOption {
  id: string;
  nombre: string;
  prefijo: string;
}

interface MarcaOption {
  id: string;
  nombre: string;
}

interface SugeridosTablaConFiltrosProps {
  proveedores: ProveedorOption[];
  marcas: MarcaOption[];
  fetchListaPreciosConOpcionesAction: FetchListaPreciosConOpcionesAction;
  /** Si está, cada fila ofrece un tilde (carga en el remito). */
  onElegir?: (fila: FilaListaPrecioParaCliente) => void;
  elegirOcupado?: boolean;
}

const MIN_CARACTERES_BUSQUEDA = 3;
const MENSAJE_SIN_FILTRO =
  "Aplicá un filtro (Proveedor o Marca) o escribí al menos 3 caracteres en la búsqueda para ver productos.";

export default function SugeridosTablaConFiltros({
  proveedores,
  marcas,
  fetchListaPreciosConOpcionesAction,
  onElegir,
  elegirOcupado = false,
}: SugeridosTablaConFiltrosProps) {
  const [proveedorId, setProveedorId] = useState<string>("");
  const [marcaNombre, setMarcaNombre] = useState<string>("");
  const [busqueda, setBusqueda] = useState("");
  const {
    q,
    setQ,
    ref: inputRef,
    handleQChange,
    isDebouncing,
  } = useFiltrosConBusqueda({
    qActual: busqueda,
    debounceMs: 700,
    onDebouncedSearch: (value) => {
      setBusqueda(value);
    },
  });
  const [filasData, setFilasData] = useState<FilaListaPrecioParaCliente[]>([]);
  const [proveedoresOptions, setProveedoresOptions] = useState<ProveedorOption[]>(proveedores);
  const [marcasOptions, setMarcasOptions] = useState<MarcaOption[]>(marcas);
  const [loading, setLoading] = useState(false);
  const [pagina, setPagina] = useState(1);
  const [totalPaginas, setTotalPaginas] = useState(1);
  const [total, setTotal] = useState(0);

  const hasFilterActive =
    !!proveedorId || !!marcaNombre || busqueda.trim().length >= MIN_CARACTERES_BUSQUEDA;

  useEffect(() => {
    if (!hasFilterActive) {
      queueMicrotask(() => {
        setProveedoresOptions(proveedores);
        setMarcasOptions(marcas);
      });
    }
  }, [hasFilterActive, proveedores, marcas]);

  useEffect(() => {
    if (!hasFilterActive) {
      queueMicrotask(() => {
        setFilasData([]);
        setTotal(0);
        setTotalPaginas(1);
      });
      return;
    }
    let cancelled = false;
    queueMicrotask(() => setLoading(true));
    fetchListaPreciosConOpcionesAction({
      proveedorId: proveedorId || undefined,
      marcaNombre: marcaNombre || undefined,
      busqueda: busqueda.trim() || undefined,
      habilitado: true,
      opciones: { soloPxSugerido: true },
      pagina,
    })
      .then((res) => {
        if (cancelled) return;
        setFilasData(res.filas);
        setTotal(res.total);
        setTotalPaginas(res.totalPaginas);
        setProveedoresOptions((prev) =>
          conservarOpcionSeleccionada(
            prev,
            res.proveedoresDisponibles,
            proveedorId,
            (p, id) => p.id === id
          )
        );
        setMarcasOptions((prev) =>
          conservarOpcionSeleccionada(
            prev,
            res.marcasDisponibles,
            marcaNombre,
            (m, nombre) => m.nombre === nombre
          )
        );
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [hasFilterActive, proveedorId, marcaNombre, busqueda, pagina, fetchListaPreciosConOpcionesAction]);

  useEffect(() => {
    queueMicrotask(() => setPagina(1));
  }, [proveedorId, marcaNombre, busqueda]);

  const filteredFilas = filasData;
  const columnas = onElegir ? 4 : 3;


  function limpiarFiltros() {
    setProveedorId("");
    setMarcaNombre("");
    setQ("");
    setBusqueda("");
  }

  return (
    <div className={FLEX_H_FULL_MIN_H_0_COL_GAP_05_CLASS}>
      <FilterBar className={FILTROS_CONTENEDOR_TIENDA_CARD_CLASS}>
        <FilterRowSelection>
          <FilaFiltrosDesplegables>
            <FiltroIndividualContainer
              className={FILTER_SELECT_WRAPPER_CLASS}
              activo={Boolean(proveedorId)}
              onLimpiar={() => setProveedorId("")}
            >
              <Select
                value={proveedorId ?? ""}
                onValueChange={(v) => setProveedorId(v)}
              >
                <SelectTrigger id="filtro-sugeridos-proveedor" className="input-filtro-unificado">
                  <SelectValue placeholder="PROVEEDOR" />
                </SelectTrigger>
                <SelectContent
                  position="popper"
                  side="bottom"
                  align="start"
                  className="select-content-filtro"
                >
                  {proveedoresOptions.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {etiquetaProveedorConPrefijo(p.prefijo, p.nombre)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FiltroIndividualContainer>
            <FiltroIndividualContainer
              className={FILTER_SELECT_WRAPPER_CLASS}
              activo={Boolean(marcaNombre)}
              onLimpiar={() => setMarcaNombre("")}
            >
              <Select
                value={marcaNombre ?? ""}
                onValueChange={(v) => setMarcaNombre(v)}
              >
                <SelectTrigger id="filtro-sugeridos-marca" className="input-filtro-unificado">
                  <SelectValue placeholder="MARCA" />
                </SelectTrigger>
                <SelectContent
                  position="popper"
                  side="bottom"
                  align="start"
                  className="select-content-filtro"
                >
                  {marcasOptions.map((m) => (
                    <SelectItem key={m.id} value={m.nombre}>
                      {m.nombre}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FiltroIndividualContainer>
          </FilaFiltrosDesplegables>
        </FilterRowSelection>
        <div className={FLEX_ITEMS_CENTER_GAP_3_CLASS}>
          <FilterRowSearch className="flex-1">
            <FiltroBusquedaInput
              id="filtro-sugeridos-busqueda"
              value={q}
              onChange={handleQChange}
              isDebouncing={isDebouncing}
              inputRef={inputRef}
              placeholder="BUSCAR POR DESCRIPCIÓN (MÍN. 3 CARACTERES)"
            />
          </FilterRowSearch>
          <LimpiarFiltrosButton onClick={limpiarFiltros} />
        </div>
      </FilterBar>

      <div className={CONTENEDOR_TABLA_NO_SCROLL_X_CLASS}>
        <Table variant="compact" scrollX={false}>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className="w-28">COD. EXT.</TableHead>
              <TableHead className="min-w-0">DESCRIPCIÓN</TableHead>
              <TableHead className="w-28">PX. LISTA GENERAL</TableHead>
              {onElegir ? (
                <TableHead className={W_12_TEXT_CENTER_CLASS} aria-label="Cargar">
                  <Check className="mx-auto h-4 w-4" aria-hidden />
                </TableHead>
              ) : null}
            </TableRow>
          </TableHeader>
          <TableBody>
            {hasFilterActive && !loading && filteredFilas.map((fila) => (
              <TableRow key={fila.id}>
                <TableCell className={CELDA_MONO_NOWRAP_CLASS}>
                  {fila.codExt}
                </TableCell>
                <TableCell className={CELDA_MIN_W_0_OVERFLOW_HIDDEN_CLASS}>
                  <div className="celda-destacado truncate text-xs font-bold" title={fila.descripcion}>
                    {fila.descripcion}
                  </div>
                </TableCell>
                <TableCell className="celda-datos celda-numero celda-destacado">
                  {fila.pxVtaSugerido != null ? `$${fmtPrecio(Number(fila.pxVtaSugerido))}` : ""}
                </TableCell>
                {onElegir ? (
                  <TableCell className={CELDA_CENTRO_CLASS}>
                    <div className={cn(TABLE_ROW_CELL_ICON_ACTIONS_FLEX_CLASS, "justify-center")}>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className={TABLE_ROW_ICON_BUTTON_FILLED_BRAND_CLASS}
                        title="Cargar en el comprobante"
                        aria-label="Cargar en el comprobante"
                        disabled={elegirOcupado}
                        onClick={() => onElegir(fila)}
                      >
                        <Check className="h-4 w-4" aria-hidden />
                      </Button>
                    </div>
                  </TableCell>
                ) : null}
              </TableRow>
            ))}
            {(!hasFilterActive || loading || filteredFilas.length === 0) && (
              <TablaListaPreciosVacioFila
                colSpan={columnas}
                hasFilterActive={hasFilterActive}
                loading={loading}
                mensajeSinFiltro={MENSAJE_SIN_FILTRO}
              />
            )}
          </TableBody>
        </Table>
      </div>
      <PieMostrandoPaginacionClient
        hasFilterActive={hasFilterActive}
        total={total}
        mostrados={filteredFilas.length}
        pagina={pagina}
        totalPaginas={totalPaginas}
        onPaginaChange={setPagina}
      />
    </div>
  );
}
