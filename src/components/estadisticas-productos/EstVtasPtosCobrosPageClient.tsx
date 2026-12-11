"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import { toast } from "sonner";
import FilterBar, {
  FILTER_SELECT_WRAPPER_CLASS,
  FilaFiltrosDesplegables,
  FiltroIndividualContainer,
  FilterRowSelection,
  SELECT_TRIGGER_FILTER_CLASS,
} from "@/components/FilterBar";
import ClassicFilteredTableLayout from "@/components/shared/ClassicFilteredTableLayout";
import SelectSearchInput from "@/components/shared/SelectSearchInput";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { fmtCx } from "@/lib/balCxMercVend";
import type { SucursalEstOption } from "@/lib/estPorProdTypes";
import {
  etiquetaMesCortoEstPorProd,
  etiquetaMesEstPorProd,
  listarPeriodosCargaEstPorProd,
} from "@/lib/estPorProdPeriodo";
import { sumarVtasIva, type VentaIvaMesSucursal } from "@/lib/estVtasIva";
import { fmtPctParticipacion } from "@/lib/format";
import { filterItemsBySelectSearch } from "@/lib/selectSearch";
import { cn } from "@/lib/utils";

const FILTRO_TODOS = "none";

const MESES_CALENDARIO: { valor: number; etiqueta: string }[] = Array.from({ length: 12 }, (_, i) => {
  const valor = i + 1;
  return { valor, etiqueta: etiquetaMesEstPorProd(valor).toLocaleUpperCase("es-AR") };
});

interface Props {
  filas: VentaIvaMesSucursal[];
  sucursales: SucursalEstOption[];
  mesActual: number;
  anioActual: number;
}

function mismosNumeros(a: number[], b: number[]): boolean {
  if (a.length !== b.length) return false;
  const sa = [...a].sort((x, y) => x - y);
  const sb = [...b].sort((x, y) => x - y);
  return sa.every((v, i) => v === sb[i]);
}

function etiquetaAniosSeleccionados(aniosSel: number[]): string {
  if (aniosSel.length === 0) return "AÑO";
  const sorted = [...aniosSel].sort((a, b) => a - b);
  if (sorted.length === 1) return String(sorted[0]);
  return sorted.join(" · ");
}

function etiquetaMesesSeleccionados(mesesSel: number[]): string {
  if (mesesSel.length === 0) return "MES";
  const sorted = [...mesesSel].sort((a, b) => a - b);
  if (sorted.length === 1) {
    return MESES_CALENDARIO.find((m) => m.valor === sorted[0])?.etiqueta ?? "MES";
  }
  return sorted.map((n) => etiquetaMesCortoEstPorProd(n)).join(" · ");
}

function anchoBarra(monto: number, max: number): number {
  if (max <= 0 || monto <= 0) return 0;
  return Math.max((monto / max) * 100, 2);
}

export default function EstVtasPtosCobrosPageClient({
  filas,
  sucursales,
  mesActual,
  anioActual,
}: Props) {
  const [filtSucursalId, setFiltSucursalId] = useState(FILTRO_TODOS);
  const [filtAnios, setFiltAnios] = useState<number[]>([anioActual]);
  const [filtMeses, setFiltMeses] = useState<number[]>([mesActual]);
  const [aniosOpen, setAniosOpen] = useState(false);
  const [mesesOpen, setMesesOpen] = useState(false);
  const [aniosQuery, setAniosQuery] = useState("");
  const [mesesQuery, setMesesQuery] = useState("");
  const aniosMultiRef = useRef<HTMLDivElement>(null);
  const mesesMultiRef = useRef<HTMLDivElement>(null);

  const aniosConDatos = useMemo(() => {
    const set = new Set<number>();
    for (const fila of filas) {
      if (fila.iva !== 0 || fila.noIva !== 0) set.add(fila.anio);
    }
    return set;
  }, [filas]);

  const aniosOpciones = useMemo(() => {
    const set = new Set(listarPeriodosCargaEstPorProd({ mes: mesActual, anio: anioActual }).map((p) => p.anio));
    set.add(anioActual);
    return [...set].sort((a, b) => b - a);
  }, [mesActual, anioActual]);

  const aniosFiltrados = useMemo(
    () =>
      filterItemsBySelectSearch(aniosOpciones, aniosQuery, (anio) =>
        aniosConDatos.has(anio) ? String(anio) : `${anio} (SIN DATOS)`
      ),
    [aniosOpciones, aniosQuery, aniosConDatos]
  );

  const mesesFiltrados = useMemo(
    () => filterItemsBySelectSearch(MESES_CALENDARIO, mesesQuery, (m) => m.etiqueta),
    [mesesQuery]
  );

  useEffect(() => {
    if (!aniosOpen && !mesesOpen) return;
    function handleClickOutside(e: MouseEvent) {
      const t = e.target as Node;
      if (aniosMultiRef.current && !aniosMultiRef.current.contains(t)) {
        setAniosOpen(false);
        setAniosQuery("");
      }
      if (mesesMultiRef.current && !mesesMultiRef.current.contains(t)) {
        setMesesOpen(false);
        setMesesQuery("");
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [aniosOpen, mesesOpen]);

  function toggleAnio(anioValor: number) {
    const tiene = filtAnios.includes(anioValor);
    if (tiene && filtAnios.length === 1) {
      toast.info("Dejá al menos un año seleccionado.");
      return;
    }
    setFiltAnios(tiene ? filtAnios.filter((a) => a !== anioValor) : [...filtAnios, anioValor]);
  }

  function toggleMes(mesValor: number) {
    const tiene = filtMeses.includes(mesValor);
    if (tiene && filtMeses.length === 1) {
      toast.info("Dejá al menos un mes seleccionado.");
      return;
    }
    setFiltMeses(tiene ? filtMeses.filter((m) => m !== mesValor) : [...filtMeses, mesValor]);
  }

  const suma = useMemo(
    () =>
      sumarVtasIva(filas, {
        sucursalId: filtSucursalId === FILTRO_TODOS ? null : filtSucursalId,
        anios: filtAnios,
        meses: filtMeses,
      }),
    [filas, filtSucursalId, filtAnios, filtMeses]
  );

  const maxBarra = Math.max(suma.iva, suma.noIva, 0);
  const vacio = suma.iva === 0 && suma.noIva === 0;
  const filasGrafico = [
    { etiqueta: "IVA", monto: suma.iva, barra: "bg-primary" },
    { etiqueta: "NO IVA", monto: suma.noIva, barra: "bg-accent2" },
  ] as const;

  return (
    <ClassicFilteredTableLayout
      title="ESTADÍSTICAS"
      subtitle="Vtas, Ptos y Cobros"
      contentWidth="full"
      filters={
        <FilterBar className="filtros-contenedor-tienda bg-card">
          <FilterRowSelection className="w-full min-w-0">
            <FilaFiltrosDesplegables>
              <FiltroIndividualContainer
                className={FILTER_SELECT_WRAPPER_CLASS}
                activo={filtSucursalId !== FILTRO_TODOS}
                onLimpiar={() => setFiltSucursalId(FILTRO_TODOS)}
              >
                <Select value={filtSucursalId} onValueChange={setFiltSucursalId}>
                  <SelectTrigger className="input-filtro-unificado" aria-label="Sucursal">
                    <SelectValue placeholder="SUCURSAL" />
                  </SelectTrigger>
                  <SelectContent position="popper" side="bottom" align="start" className="select-content-filtro max-h-60">
                    <SelectItem value={FILTRO_TODOS}>SUCURSAL</SelectItem>
                    {sucursales.map((s) => (
                      <SelectItem key={s.id} value={s.id}>
                        {s.nombre}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </FiltroIndividualContainer>

              <FiltroIndividualContainer
                className={cn(FILTER_SELECT_WRAPPER_CLASS, "relative")}
                activo={!mismosNumeros(filtAnios, [anioActual])}
                onLimpiar={() => setFiltAnios([anioActual])}
              >
                <div className="relative" ref={aniosMultiRef}>
                  <button
                    type="button"
                    onClick={() => {
                      setMesesOpen(false);
                      setMesesQuery("");
                      setAniosOpen((abierto) => {
                        if (abierto) setAniosQuery("");
                        return !abierto;
                      });
                    }}
                    className={cn(
                      SELECT_TRIGGER_FILTER_CLASS,
                      "flex w-full items-center justify-between gap-2 text-left font-semibold"
                    )}
                    aria-expanded={aniosOpen}
                    aria-haspopup="listbox"
                    aria-label="Año (selección múltiple)"
                  >
                    <span className="truncate">{etiquetaAniosSeleccionados(filtAnios)}</span>
                    <ChevronDown className="h-4 w-4 shrink-0 opacity-50" aria-hidden />
                  </button>
                  {aniosOpen ? (
                    <div
                      className="absolute top-full left-0 z-50 mt-1 flex max-h-72 min-w-full flex-col overflow-hidden rounded-md border border-border bg-popover shadow-md"
                      role="listbox"
                      aria-multiselectable="true"
                    >
                      <div className="shrink-0 border-b border-border p-1">
                        <SelectSearchInput value={aniosQuery} onValueChange={setAniosQuery} autoFocus />
                      </div>
                      <div className="min-h-0 flex-1 overflow-y-auto p-1">
                        {aniosFiltrados.length === 0 ? (
                          <p className="px-2 py-1.5 text-sm text-muted-foreground" role="status">
                            SIN RESULTADOS
                          </p>
                        ) : (
                          aniosFiltrados.map((anio) => {
                            const selected = filtAnios.includes(anio);
                            return (
                              <label
                                key={anio}
                                role="option"
                                aria-selected={selected}
                                className={cn(
                                  "flex w-full cursor-pointer items-center gap-2 rounded px-2 py-1.5 text-sm font-medium hover:bg-muted",
                                  selected && "bg-muted"
                                )}
                              >
                                <input
                                  type="checkbox"
                                  checked={selected}
                                  onChange={() => toggleAnio(anio)}
                                  className="h-4 w-4 shrink-0 cursor-pointer accent-primary"
                                  aria-label={String(anio)}
                                />
                                <span>{aniosConDatos.has(anio) ? anio : `${anio} (SIN DATOS)`}</span>
                              </label>
                            );
                          })
                        )}
                      </div>
                    </div>
                  ) : null}
                </div>
              </FiltroIndividualContainer>

              <FiltroIndividualContainer
                className={cn(FILTER_SELECT_WRAPPER_CLASS, "relative")}
                activo={!mismosNumeros(filtMeses, [mesActual])}
                onLimpiar={() => setFiltMeses([mesActual])}
              >
                <div className="relative" ref={mesesMultiRef}>
                  <button
                    type="button"
                    onClick={() => {
                      setAniosOpen(false);
                      setAniosQuery("");
                      setMesesOpen((abierto) => {
                        if (abierto) setMesesQuery("");
                        return !abierto;
                      });
                    }}
                    className={cn(
                      SELECT_TRIGGER_FILTER_CLASS,
                      "flex w-full items-center justify-between gap-2 text-left font-semibold"
                    )}
                    aria-expanded={mesesOpen}
                    aria-haspopup="listbox"
                    aria-label="Mes (selección múltiple)"
                  >
                    <span className="truncate">{etiquetaMesesSeleccionados(filtMeses)}</span>
                    <ChevronDown className="h-4 w-4 shrink-0 opacity-50" aria-hidden />
                  </button>
                  {mesesOpen ? (
                    <div
                      className="absolute top-full left-0 z-50 mt-1 flex max-h-72 min-w-full flex-col overflow-hidden rounded-md border border-border bg-popover shadow-md"
                      role="listbox"
                      aria-multiselectable="true"
                    >
                      <div className="shrink-0 border-b border-border p-1">
                        <SelectSearchInput value={mesesQuery} onValueChange={setMesesQuery} autoFocus />
                      </div>
                      <div className="min-h-0 flex-1 overflow-y-auto p-1">
                        {mesesFiltrados.length === 0 ? (
                          <p className="px-2 py-1.5 text-sm text-muted-foreground" role="status">
                            SIN RESULTADOS
                          </p>
                        ) : (
                          mesesFiltrados.map((mes) => {
                            const selected = filtMeses.includes(mes.valor);
                            return (
                              <label
                                key={mes.valor}
                                role="option"
                                aria-selected={selected}
                                className={cn(
                                  "flex w-full cursor-pointer items-center gap-2 rounded px-2 py-1.5 text-sm font-medium hover:bg-muted",
                                  selected && "bg-muted"
                                )}
                              >
                                <input
                                  type="checkbox"
                                  checked={selected}
                                  onChange={() => toggleMes(mes.valor)}
                                  className="h-4 w-4 shrink-0 cursor-pointer accent-primary"
                                  aria-label={mes.etiqueta}
                                />
                                <span>{mes.etiqueta}</span>
                              </label>
                            );
                          })
                        )}
                      </div>
                    </div>
                  ) : null}
                </div>
              </FiltroIndividualContainer>
            </FilaFiltrosDesplegables>
          </FilterRowSelection>
        </FilterBar>
      }
    >
      <section
        className="flex max-w-3xl flex-col gap-3 rounded-lg border border-border bg-card p-4 shadow-sm"
        aria-label="Total de ventas por IVA y no IVA"
      >
        <header className="flex justify-center">
          <h2 className="est-vtas-titulo-pildora">Total Vtas</h2>
        </header>
        {vacio ? (
          <p className="py-8 text-center text-xs text-muted-foreground">No hay ventas en el período.</p>
        ) : (
          <div className="flex flex-col gap-2">
            <p className="text-center text-sm font-semibold tabular-nums text-foreground">{fmtCx(suma.total)}</p>
            <div className="grid grid-cols-[5.5rem_minmax(0,1fr)_auto] items-center gap-x-2 text-[9px] font-bold uppercase tracking-wide text-foreground">
              <span />
              <span />
              <span className="flex justify-end gap-2">
                <span className="w-24 text-center">$</span>
                <span className="w-10 text-center">%</span>
              </span>
            </div>
            {filasGrafico.map((fila) => (
              <div
                key={fila.etiqueta}
                className="grid grid-cols-[5.5rem_minmax(0,1fr)_auto] items-center gap-x-2"
              >
                <span className="text-xs font-medium text-foreground">{fila.etiqueta}</span>
                <div className="min-w-0 overflow-hidden rounded-full bg-muted/35">
                  <div
                    className={cn("h-3.5 rounded-full", fila.barra)}
                    style={{ width: `${anchoBarra(fila.monto, maxBarra)}%` }}
                  />
                </div>
                <span className="flex justify-end gap-2">
                  <span
                    className={cn(
                      "w-24 text-center text-[11px] tabular-nums text-foreground",
                      fila.monto < 0 && "text-destructive"
                    )}
                  >
                    {fmtCx(fila.monto)}
                  </span>
                  <span className="w-10 text-center text-[11px] tabular-nums text-foreground">
                    {fmtPctParticipacion(fila.monto, suma.total, false)}
                  </span>
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </ClassicFilteredTableLayout>
  );
}
