"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { toast } from "sonner";
import { FolderTree, Loader2, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import FilterBar, {
  FILTER_SELECT_WRAPPER_CLASS,
  FiltroIndividualContainer,
  FilaFiltrosDesplegables,
  FilterRowSearch,
  FilterRowSelection,
  LimpiarFiltrosButton,
} from "@/components/FilterBar";
import FiltroBusquedaInput from "@/components/shared/FiltroBusquedaInput";
import FiltroMultiCheckboxLista from "@/components/shared/FiltroMultiCheckboxLista";
import { ANIO_BALANCE_MIN, ANIOS_BALANCE } from "@/lib/balancePeriodo";
import { matchByMultiTerm } from "@/lib/busqueda";
import { MESES_CALENDARIO_MAYUS } from "@/lib/estPorProdPeriodo";
import { dateToIsoYmdArgentina, formatIsoYmdDdMmYyyyArgentina } from "@/lib/fechaArgentina";
import { fmtPrecio } from "@/lib/format";
import { useFiltrosConBusqueda } from "@/lib/hooks/useFiltrosConBusqueda";
import ClassicFilteredTableLayout from "@/components/shared/ClassicFilteredTableLayout";
import TablaGastos, { type BalanceGastoMensualFila } from "@/components/finanzas/TablaGastos";
import BalanceMensualGastoHistoricoModal from "@/components/finanzas/BalanceMensualGastoHistoricoModal";
import EliminarFinBalGastoMensualModal from "@/components/finanzas/EliminarFinBalGastoMensualModal";
import FinBalGastosCatalogoPageClient from "@/components/finanzas/FinBalGastosCatalogoPageClient";
import GastoUnicoBalanceModal from "@/components/finanzas/GastoUnicoBalanceModal";
import IvaDiscriminaCargaMesModal from "@/components/finanzas/IvaDiscriminaCargaMesModal";
import RegistrarMontoPagoFinBalGastoMensualModal from "@/components/finanzas/RegistrarMontoPagoFinBalGastoMensualModal";
import {
  cargarFinBalGastoMensualMesAction,
  listarPendientesDiscriminaIvaCargaMesAction,
} from "@/actions/finBalGastoMensualBalance";
import type { PendienteDiscriminaIvaCargaMesItem } from "@/services/finBalGastoMensualBalance.service";
import { cn } from "@/lib/utils";
import { filterItemsBySelectSearch } from "@/lib/selectSearch";
import {
  BTN_H10_PX4_GAP_2_CLASS,
  FILTROS_CONTENEDOR_TIENDA_CARD_CLASS,
  FLEX_ITEMS_CENTER_GAP_3_CLASS,
  W_FULL_MIN_W_0_CLASS,
} from "@/lib/ui-classes";

/** Valores del filtro ESTADO (combinación monto / pago). */
type FiltroEstadoBalanceGastos =
  | ""
  | "con_monto_sin_pago"
  | "con_monto_con_pago"
  | "sin_monto"
  | "sin_monto_o_pendiente";

/** Catálogo recurrente mensual vs gasto eventual (`bal_gasto.gasto_mensual`). */
type FiltroTipoBalanceGastos = "" | "mensual" | "eventual";

function aplicarFiltroTipoFilas(
  rows: BalanceGastoMensualFila[],
  filtroTipo: FiltroTipoBalanceGastos
): BalanceGastoMensualFila[] {
  if (!filtroTipo) return rows;
  if (filtroTipo === "mensual") return rows.filter((r) => r.esGastoMensual);
  return rows.filter((r) => !r.esGastoMensual);
}

function aplicarFiltroEstadoFilas(
  rows: BalanceGastoMensualFila[],
  filtroEstado: FiltroEstadoBalanceGastos
): BalanceGastoMensualFila[] {
  if (!filtroEstado) return rows;
  switch (filtroEstado) {
    case "con_monto_sin_pago":
      // Pendiente de la imputación = monto − pagado: sin pagar, parcial o con "PAGADO" en —; excluye pagado = monto.
      return rows.filter((r) => r.monto > 0 && r.pagado < r.monto);
    case "con_monto_con_pago":
      return rows.filter((r) => r.monto > 0 && r.pagado > 0);
    case "sin_monto":
      return rows.filter((r) => r.monto === 0);
    case "sin_monto_o_pendiente":
      // Unión de SIN MONTO + CON MONTO Y PENDIENTE.
      return rows.filter((r) => r.monto === 0 || (r.monto > 0 && r.pagado < r.monto));
    default:
      return rows;
  }
}

/** Texto de todas las columnas de `TablaGastos` (cada palabra buscada puede estar en una columna distinta). */
function textosBusquedaFila(f: BalanceGastoMensualFila): string[] {
  return [
    formatIsoYmdDdMmYyyyArgentina(f.fechaDevengoIso),
    f.sucursalNombre,
    f.tipoGastoNombre,
    f.proveedorNombre,
    f.rubroNombre,
    f.gastoNombre,
    f.gastoFinalComentarios ?? "",
    f.monto > 0 ? fmtPrecio(f.monto) : "",
    f.pagado > 0 ? fmtPrecio(f.pagado) : "",
  ];
}

/** Filtros TIPO, ESTADO y búsqueda (todo menos SUCURSAL, para poblar sus opciones). */
function filasSinFiltroSucursal(
  filas: BalanceGastoMensualFila[],
  filtTipo: FiltroTipoBalanceGastos,
  filtEstado: FiltroEstadoBalanceGastos,
  q: string
): BalanceGastoMensualFila[] {
  let out = aplicarFiltroTipoFilas(filas, filtTipo);
  out = aplicarFiltroEstadoFilas(out, filtEstado);
  if (q.trim()) out = out.filter((f) => matchByMultiTerm(textosBusquedaFila(f), q));
  return out;
}

/** Filtros de periodo (Balance · Gastos): acotados a los mismos límites que `mesAnioQuerySchema`. */
const MESES_CALENDARIO = MESES_CALENDARIO_MAYUS;

interface Props {
  filas: BalanceGastoMensualFila[];
  esEditor: boolean;
  /** Meses 1–12 seleccionados (URL `mes=6` o `mes=6,7,8`). */
  meses: number[];
  anio: number;
  /** Selectores de sucursal para gasto eventual. */
  sucursalesCentroCosto: { id: string; nombre: string }[];
}

function etiquetaMesesSeleccionados(mesesSel: number[]): string {
  if (mesesSel.length === 0) return "MES";
  if (mesesSel.length === 1) {
    return MESES_CALENDARIO.find((m) => m.valor === mesesSel[0])?.etiqueta ?? "MES";
  }
  return mesesSel
    .map((n) => MESES_CALENDARIO.find((m) => m.valor === n)?.etiqueta ?? String(n))
    .join(", ");
}

export default function FinanzasBalanceGastosPageClient({
  filas,
  esEditor,
  meses,
  anio,
  sucursalesCentroCosto,
}: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const [loading, setLoading] = useState(false);
  const mesesMultiRef = useRef<HTMLDivElement>(null);
  const [mesesOpen, setMesesOpen] = useState(false);
  const [mesesQuery, setMesesQuery] = useState("");
  const mesesFiltrados = useMemo(
    () => filterItemsBySelectSearch(MESES_CALENDARIO, mesesQuery, (m) => m.etiqueta),
    [mesesQuery]
  );

  const [filtSucursal, setFiltSucursal] = useState("");
  const [qDebounced, setQDebounced] = useState("");
  const { q, setQ, handleQChange, isDebouncing, ref: searchRef } = useFiltrosConBusqueda({
    qActual: qDebounced,
    debounceMs: 300,
    onDebouncedSearch: setQDebounced,
  });
  /** Filtro ESTADO (monto + pago); vacío = sin filtrar por estado. */
  const [filtEstado, setFiltEstado] = useState<FiltroEstadoBalanceGastos>("");
  /** MENSUAL vs EVENTUAL (`gasto_mensual` en catálogo). */
  const [filtTipo, setFiltTipo] = useState<FiltroTipoBalanceGastos>("");

  const [filaRegistrarMontoPago, setFilaRegistrarMontoPago] = useState<BalanceGastoMensualFila | null>(null);
  const [eliminar, setEliminar] = useState<{ id: string; etiqueta: string } | null>(null);
  const [gastoUnicoOpen, setGastoUnicoOpen] = useState(false);
  const [catalogoOpen, setCatalogoOpen] = useState(false);
  const [historicoOpen, setHistoricoOpen] = useState(false);
  const [historicoGastoFinalId, setHistoricoGastoFinalId] = useState<string | null>(null);
  const [ivaCargaMesModalOpen, setIvaCargaMesModalOpen] = useState(false);
  const [pendientesIvaCargaMes, setPendientesIvaCargaMes] = useState<PendienteDiscriminaIvaCargaMesItem[]>([]);

  const { mesHoy, anioHoy } = useMemo(() => {
    const iso = dateToIsoYmdArgentina(new Date());
    const [yStr, mStr] = iso.split("-");
    const anioN = Number.parseInt(yStr ?? "", 10);
    const mesN = Number.parseInt(mStr ?? "", 10);
    return {
      mesHoy: Number.isFinite(mesN) ? mesN : 1,
      anioHoy: Number.isFinite(anioN) ? anioN : ANIO_BALANCE_MIN,
    };
  }, []);

  const filasSinSucursal = useMemo(
    () => filasSinFiltroSucursal(filas, filtTipo, filtEstado, qDebounced),
    [filas, filtTipo, filtEstado, qDebounced]
  );

  const sucursalesOpciones = useMemo(
    () =>
      [...new Set(filasSinSucursal.map((f) => f.sucursalNombre))].sort((a, b) =>
        a.localeCompare(b, "es")
      ),
    [filasSinSucursal]
  );

  useEffect(() => {
    if (filtSucursal && !sucursalesOpciones.includes(filtSucursal)) setFiltSucursal("");
  }, [filtSucursal, sucursalesOpciones]);

  const filasFiltradas = useMemo(
    () =>
      filtSucursal
        ? filasSinSucursal.filter((f) => f.sucursalNombre === filtSucursal)
        : filasSinSucursal,
    [filasSinSucursal, filtSucursal]
  );

  /** Periodo: cero o más meses + `anio`. Sin meses = todo el año. */
  function navegarPeriodo(nuevosMeses: number[], nuevoAnio: number) {
    const mesesNorm = [
      ...new Set(nuevosMeses.filter((m) => m >= 1 && m <= 12)),
    ].sort((a, b) => a - b);
    const q = new URLSearchParams();
    if (mesesNorm.length > 0) {
      q.set("mes", mesesNorm.join(","));
    }
    q.set("anio", String(nuevoAnio));
    router.replace(`${pathname}?${q.toString()}`);
    router.refresh();
  }

  function onCambioAnio(nuevoAnioStr: string) {
    const nuevoAnio = parseInt(nuevoAnioStr, 10);
    navegarPeriodo(meses, nuevoAnio);
  }

  function toggleMes(mesValor: number) {
    const tiene = meses.includes(mesValor);
    const next = tiene
      ? meses.filter((m) => m !== mesValor)
      : [...meses, mesValor];
    navegarPeriodo(next, anio);
  }

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (mesesMultiRef.current && !mesesMultiRef.current.contains(e.target as Node)) {
        setMesesOpen(false);
        setMesesQuery("");
      }
    }
    if (mesesOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      return () => document.removeEventListener("mousedown", handleClickOutside);
    }
  }, [mesesOpen]);

  /** Mes concreto para alta: si hay uno solo, ese; si no, mes calendario AR. */
  const mesUnico = meses.length === 1 ? meses[0] : null;
  const mesParaAlta = mesUnico ?? mesHoy;
  const mesesFiltroActivo = meses.length > 0;
  const labelMeses = etiquetaMesesSeleccionados(meses);

  function limpiarFiltros() {
    setFiltSucursal("");
    setQ("");
    setQDebounced("");
    setFiltEstado("");
    setFiltTipo("");
  }

  async function ejecutarCargaMesDesdeCatalogo(ivaPorGastoFinalId?: Record<string, boolean>) {
    const res = await cargarFinBalGastoMensualMesAction({
      mes: mesParaAlta,
      anio,
      ...(ivaPorGastoFinalId && Object.keys(ivaPorGastoFinalId).length > 0 ? { ivaPorGastoFinalId } : {}),
    });
    if (!res.ok) {
      toast.error(res.error ?? "No se pudo cargar el mes.");
      return;
    }
    const { creados, yaExistentes } = res.data;
    if (creados > 0) {
      toast.success(
        creados === 1
          ? "Se cargó 1 imputación del mes."
          : `Se cargaron ${creados} imputaciones del mes.`
      );
    } else if (yaExistentes > 0) {
      toast.info("Las imputaciones del mes ya estaban cargadas.");
    } else {
      toast.info("No hay gastos mensuales en el catálogo para cargar.");
    }
    router.refresh();
  }

  async function handleCargarMes() {
    if (mesUnico === null) {
      toast.info("Elegí un solo mes para cargar gastos fijos.");
      return;
    }
    setLoading(true);
    try {
      const pre = await listarPendientesDiscriminaIvaCargaMesAction({ mes: mesUnico, anio });
      if (!pre.ok) {
        toast.error(pre.error ?? "No se pudo verificar el alta del mes.");
        return;
      }
      if (pre.data.pendientesPregunta.length > 0) {
        setPendientesIvaCargaMes(pre.data.pendientesPregunta);
        setIvaCargaMesModalOpen(true);
        return;
      }
      await ejecutarCargaMesDesdeCatalogo();
    } finally {
      setLoading(false);
    }
  }

  function handleConfirmIvaCargaMes(ivaPorGastoFinalId: Record<string, boolean>) {
    void (async () => {
      setLoading(true);
      try {
        await ejecutarCargaMesDesdeCatalogo(ivaPorGastoFinalId);
      } finally {
        setLoading(false);
      }
    })();
  }

  const emptyMessage =
    filas.length > 0 && filasFiltradas.length === 0
      ? "Ningún gasto coincide con los filtros seleccionados."
      : undefined;

  return (
    <div className="area-page-shell">
      <ClassicFilteredTableLayout
        title="Balance"
        subtitle="Gastos"
        contentWidth="full"
        actions={
          <>
            {esEditor ? (
              <Button
                type="button"
                onClick={() => void handleCargarMes()}
                disabled={loading || mesUnico === null}
                title={
                  mesUnico === null
                    ? "Elegí un solo mes para cargar gastos fijos"
                    : undefined
                }
                className={BTN_H10_PX4_GAP_2_CLASS}
              >
                {loading ? (
                  <Loader2 className="h-4 w-4 shrink-0 animate-spin" aria-hidden />
                ) : (
                  <Plus className="h-4 w-4 shrink-0" aria-hidden />
                )}
                Nuevo Gasto Fijo
              </Button>
            ) : null}
            {esEditor ? (
              <Button
                type="button"
                onClick={() => setGastoUnicoOpen(true)}
                disabled={loading}
                className={BTN_H10_PX4_GAP_2_CLASS}
              >
                <Plus className="h-4 w-4 shrink-0" aria-hidden />
                Nuevo Gasto Eventual
              </Button>
            ) : null}
            <Button
              type="button"
              onClick={() => setCatalogoOpen(true)}
              className={BTN_H10_PX4_GAP_2_CLASS}
            >
              <FolderTree className="h-4 w-4 shrink-0" aria-hidden />
              Gestionar Gastos
            </Button>
          </>
        }
        filters={
          <FilterBar className={FILTROS_CONTENEDOR_TIENDA_CARD_CLASS}>
            <FilterRowSelection className={W_FULL_MIN_W_0_CLASS}>
              <FilaFiltrosDesplegables>
                <FiltroIndividualContainer
                  className={FILTER_SELECT_WRAPPER_CLASS}
                  activo={Boolean(filtSucursal)}
                  onLimpiar={() => setFiltSucursal("")}
                >
                  <Select
                    value={filtSucursal ?? ""}
                    onValueChange={(v) => setFiltSucursal(v)}
                  >
                    <SelectTrigger className="input-filtro-unificado">
                      <SelectValue placeholder="SUCURSAL" />
                    </SelectTrigger>
                    <SelectContent
                      position="popper"
                      side="bottom"
                      align="start"
                      className="select-content-filtro"
                    >
                      {sucursalesOpciones.map((s) => (
                        <SelectItem key={s} value={s}>
                          {s}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </FiltroIndividualContainer>

                <FiltroIndividualContainer
                  className={FILTER_SELECT_WRAPPER_CLASS}
                  activo={Boolean(filtTipo)}
                  onLimpiar={() => setFiltTipo("")}
                >
                  <Select
                    value={filtTipo ?? ""}
                    onValueChange={(v) => setFiltTipo(v as FiltroTipoBalanceGastos)}
                  >
                    <SelectTrigger className="input-filtro-unificado" aria-label="Tipo de gasto (mensual / eventual)">
                      <SelectValue placeholder="TIPO" />
                    </SelectTrigger>
                    <SelectContent
                      position="popper"
                      side="bottom"
                      align="start"
                      className="select-content-filtro"
                    >
                      <SelectItem value="mensual">MENSUAL</SelectItem>
                      <SelectItem value="eventual">EVENTUAL</SelectItem>
                    </SelectContent>
                  </Select>
                </FiltroIndividualContainer>

                <FiltroIndividualContainer
                  className={FILTER_SELECT_WRAPPER_CLASS}
                  activo={Boolean(filtEstado)}
                  onLimpiar={() => setFiltEstado("")}
                >
                  <Select
                    value={filtEstado ?? ""}
                    onValueChange={(v) => setFiltEstado(v as FiltroEstadoBalanceGastos)}
                  >
                    <SelectTrigger className="input-filtro-unificado" aria-label="Estado (monto / pagado)">
                      <SelectValue placeholder="ESTADO" />
                    </SelectTrigger>
                    <SelectContent
                      position="popper"
                      side="bottom"
                      align="start"
                      className="select-content-filtro"
                    >
                      <SelectItem value="con_monto_con_pago">CON MONTO Y PAGADO</SelectItem>
                      <SelectItem value="con_monto_sin_pago">CON MONTO Y PENDIENTE</SelectItem>
                      <SelectItem value="sin_monto">SIN MONTO</SelectItem>
                      <SelectItem value="sin_monto_o_pendiente">SIN MONTO O PENDIENTE</SelectItem>
                    </SelectContent>
                  </Select>
                </FiltroIndividualContainer>

                <FiltroIndividualContainer
                  className={FILTER_SELECT_WRAPPER_CLASS}
                  activo={anio !== anioHoy}
                  onLimpiar={() => navegarPeriodo(meses, anioHoy)}
                >
                  <Select value={String(anio)} onValueChange={onCambioAnio}>
                    <SelectTrigger className="input-filtro-unificado" aria-label="Año del periodo">
                      <SelectValue placeholder="AÑO" />
                    </SelectTrigger>
                    <SelectContent
                      position="popper"
                      side="bottom"
                      align="start"
                      className="select-content-filtro"
                    >
                      {ANIOS_BALANCE.map((a) => (
                        <SelectItem key={a} value={String(a)}>
                          {a}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </FiltroIndividualContainer>

                <FiltroIndividualContainer
                  className={cn(FILTER_SELECT_WRAPPER_CLASS, "relative")}
                  activo={mesesFiltroActivo}
                  onLimpiar={() => navegarPeriodo([], anio)}
                >
                  <div className="relative" ref={mesesMultiRef}>
                    <FiltroMultiCheckboxLista
                      abierto={mesesOpen}
                      onTriggerClick={() =>
                        setMesesOpen((o) => {
                          const next = !o;
                          if (!next) setMesesQuery("");
                          return next;
                        })
                      }
                      query={mesesQuery}
                      onQueryChange={setMesesQuery}
                      etiquetaTrigger={labelMeses}
                      ariaLabel="Mes del periodo (selección múltiple)"
                      etiquetaMuted={meses.length === 0}
                      opciones={mesesFiltrados.map((m) => ({
                        key: String(m.valor),
                        selected: meses.includes(m.valor),
                        onToggle: () => toggleMes(m.valor),
                        ariaLabel: m.etiqueta,
                        label: m.etiqueta,
                      }))}
                    />
                  </div>
                </FiltroIndividualContainer>
              </FilaFiltrosDesplegables>
            </FilterRowSelection>
            <div className={FLEX_ITEMS_CENTER_GAP_3_CLASS}>
              <FilterRowSearch className="flex-1">
                <FiltroBusquedaInput
                  id="filtro-balance-gastos-busqueda"
                  placeholder="BUSCAR EN FECHA, SUCURSAL, TIPO GASTO, PROVEEDOR, RUBRO, GASTO O MONTO..."
                  value={q}
                  onChange={handleQChange}
                  isDebouncing={isDebouncing}
                  inputRef={searchRef}
                />
              </FilterRowSearch>
              <LimpiarFiltrosButton onClick={limpiarFiltros} />
            </div>
          </FilterBar>
        }
      >
        <TablaGastos
          filas={filasFiltradas}
          emptyMessage={emptyMessage}
          esEditor={esEditor}
          onRegistrarMontoPago={(f) => setFilaRegistrarMontoPago(f)}
          onEliminar={(f) =>
            setEliminar({
              id: f.id,
              etiqueta: `${f.gastoNombre} · ${f.proveedorNombre}`,
            })
          }
          onVerHistorico={(f) => {
            setHistoricoGastoFinalId(f.gastoFinalId);
            setHistoricoOpen(true);
          }}
        />
      </ClassicFilteredTableLayout>

      <RegistrarMontoPagoFinBalGastoMensualModal
        open={filaRegistrarMontoPago !== null}
        onOpenChange={(next) => !next && setFilaRegistrarMontoPago(null)}
        fila={filaRegistrarMontoPago}
        mes={filaRegistrarMontoPago?.mes ?? mesParaAlta}
        anio={filaRegistrarMontoPago?.anio ?? anio}
        onSuccess={() => router.refresh()}
      />

      <EliminarFinBalGastoMensualModal
        open={eliminar !== null}
        onOpenChange={(next) => !next && setEliminar(null)}
        id={eliminar?.id ?? null}
        etiqueta={eliminar?.etiqueta ?? null}
        onSuccess={() => router.refresh()}
      />

      <FinBalGastosCatalogoPageClient
        open={catalogoOpen}
        onOpenChange={setCatalogoOpen}
        esEditor={esEditor}
      />

      <GastoUnicoBalanceModal
        open={gastoUnicoOpen}
        onOpenChange={setGastoUnicoOpen}
        mes={mesParaAlta}
        anio={anio}
        sucursalesCentroCosto={sucursalesCentroCosto}
        onSuccess={() => router.refresh()}
      />

      <IvaDiscriminaCargaMesModal
        open={ivaCargaMesModalOpen}
        onOpenChange={setIvaCargaMesModalOpen}
        items={pendientesIvaCargaMes}
        onConfirm={handleConfirmIvaCargaMes}
      />

      <BalanceMensualGastoHistoricoModal
        key={historicoGastoFinalId ?? "sin-gasto"}
        open={historicoOpen}
        onOpenChange={(open) => {
          setHistoricoOpen(open);
          if (!open) {
            setHistoricoGastoFinalId(null);
          }
        }}
        gastoFinalId={historicoGastoFinalId}
      />
    </div>
  );
}
