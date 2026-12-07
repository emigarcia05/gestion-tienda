"use client";

import { useCallback, useMemo, useRef, useState, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { BarChart2 } from "lucide-react";
import FilterBar, {
  FILTER_INLINE_ACTION_SLOT_CLASS,
  FILTER_SELECT_WRAPPER_CLASS,
  FiltroIndividualContainer,
  FilaFiltrosDesplegables,
  FilterRowSelection,
  LimpiarFiltrosButton,
} from "@/components/FilterBar";
import ClassicFilteredTableLayout from "@/components/shared/ClassicFilteredTableLayout";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { fmtPrecio } from "@/lib/format";
import {
  ETIQUETA_FILA_BALANCE_HISTORIAL,
  esFilaBalanceConHistorialAgregado,
  type BalanceMensualFilaHistorialId,
} from "@/lib/balanceMensualHistorialFila";
import {
  type BalanceMensualBloque,
  type BalanceMensualResumen,
  fmtMargenContribucionPct,
  puntoEquilibrioVentasPesos,
  resumenBalanceMensualDesdeFilas,
} from "@/lib/balanceMensual";
import { cn } from "@/lib/utils";
import {
  CALLOUT_WARNING_CLASS,
  TABLE_ROW_ACTION_ICON_CLASS,
  TABLE_ROW_ICON_BUTTON_FILLED_BRAND_CLASS,
} from "@/lib/ui-classes";
import { Button } from "@/components/ui/button";
import BalanceMensualDetallePorRubroModal from "@/components/finanzas/BalanceMensualDetallePorRubroModal";
import BalanceMensualDetalleResultadoModal, {
  type FilaComposicionResultadoBalance,
} from "@/components/finanzas/BalanceMensualDetalleResultadoModal";
import BalanceMensualDetalleVentasModal from "@/components/finanzas/BalanceMensualDetalleVentasModal";
import BalanceMensualGastoHistoricoModal from "@/components/finanzas/BalanceMensualGastoHistoricoModal";
import type { BalanceGastoMensualFila } from "@/services/finBalGastoMensualBalance.service";
import {
  conFilasIvaIibbEnDetalle,
  listarGastosDescripcionCostoMensual,
  type BalanceMensualColumnaDetalle,
} from "@/lib/balanceMensualDetalle";
import type { ComposicionImpuestosBalanceMensual } from "@/lib/balanceMensualLibros";
import { dateToIsoYmdArgentina } from "@/lib/fechaArgentina";
import {
  cargarFilasBalanceMensualPeriodoAction,
  listarDetalleVentasPorRubroBalanceAction,
} from "@/actions/finBalGastoMensualBalance";
import type { DetalleVentaRubroBalance } from "@/services/ventasMensuales.service";
import { toast } from "sonner";

const ANIO_FILTRO_MIN = 2026;
const ANIO_FILTRO_MAX = 2046;
const ANIOS_FILTRO = Array.from(
  { length: ANIO_FILTRO_MAX - ANIO_FILTRO_MIN + 1 },
  (_, i) => ANIO_FILTRO_MIN + i
);

const MESES_CALENDARIO: { valor: number; etiqueta: string }[] = [
  { valor: 1, etiqueta: "ENERO" },
  { valor: 2, etiqueta: "FEBRERO" },
  { valor: 3, etiqueta: "MARZO" },
  { valor: 4, etiqueta: "ABRIL" },
  { valor: 5, etiqueta: "MAYO" },
  { valor: 6, etiqueta: "JUNIO" },
  { valor: 7, etiqueta: "JULIO" },
  { valor: 8, etiqueta: "AGOSTO" },
  { valor: 9, etiqueta: "SEPTIEMBRE" },
  { valor: 10, etiqueta: "OCTUBRE" },
  { valor: 11, etiqueta: "NOVIEMBRE" },
  { valor: 12, etiqueta: "DICIEMBRE" },
];

function fmtMonto(n: number) {
  if (n === 0) return "—";
  const texto = `$${fmtPrecio(Math.abs(n))}`;
  return n < 0 ? `-${texto}` : texto;
}

/** Entero del valor sobre las ventas de la misma columna. Sin ventas, no hay base. */
function fmtPctSobreVentas(monto: number, ventas: number) {
  if (ventas <= 0) return "—";
  return `${Math.round((monto / ventas) * 100)}%`;
}

function fmtMontoPe(b: BalanceMensualBloque) {
  const pe = puntoEquilibrioVentasPesos(b);
  if (pe === null) return "—";
  return `$${fmtPrecio(pe)}`;
}

/** Línea de contexto en modales de drill-down: `SUCURSAL - AÑO - MES` (mes como en catálogo, mayúsculas). */
function fmtLineaContextoModalBalance(etiquetaColumna: string, mes: number, anio: number): string {
  const mesNom = MESES_CALENDARIO.find((x) => x.valor === mes)?.etiqueta ?? String(mes);
  return `${etiquetaColumna.toUpperCase()} - ${anio} - ${mesNom}`;
}

type ColumnaBalance = {
  key: string;
  titulo: string;
  bloque: BalanceMensualBloque;
  sucursalId: string | null;
};

/** Filas cuyo gráfico abre un detalle al hacer clic en la barra. */
const FILAS_DETALLE_BARRA_HISTORIAL = [
  "ventas",
  "cv",
  "cf",
  "ro",
  "re",
] as const;

type FilaDetalleBarraHistorial = (typeof FILAS_DETALLE_BARRA_HISTORIAL)[number];

function esFilaDetalleBarraHistorial(filaId: string): filaId is FilaDetalleBarraHistorial {
  return (FILAS_DETALLE_BARRA_HISTORIAL as readonly string[]).includes(filaId);
}

/** Contexto de la fila al abrir historial desde la grilla (clic en la barra → detalle). */
type HistoricoDetalleCostosOrigen = {
  filaId: FilaDetalleBarraHistorial;
  columna: BalanceMensualColumnaDetalle;
  etiquetaColumna: string;
};

function filasComposicionResultado(
  filaId: "ro" | "re",
  bloque: BalanceMensualBloque,
): FilaComposicionResultadoBalance[] {
  if (filaId === "ro") {
    return [
      { concepto: "Ventas", monto: bloque.ventas },
      { concepto: "Costos variables", monto: bloque.costosVariables },
      { concepto: "Rdo. operativo", monto: bloque.resultadoOperativo, esTotal: true },
    ];
  }
  return [
    { concepto: "Ventas", monto: bloque.ventas },
    { concepto: "Costos variables", monto: bloque.costosVariables },
    { concepto: "Costos fijos", monto: bloque.costosFijos },
    { concepto: "Rdo. ejercicio", monto: bloque.resultadoEjercicio, esTotal: true },
  ];
}

/** Fondo más claro que el encabezado #0072BB, para filas de resultado. */
const BG_FILA_RESULTADO = "#a9d6f1";
const FG_FILA_RESULTADO = "#063652";

/**
 * Altura fija de cada fila del grid de balance mensual (referencia: «Resultado operativo», una línea).
 * Los botones de icono se escalan a este alto (`h-7 w-7`) para no estirar la fila.
 */
const CLASE_FILA_BALANCE_MENSUAL_GRID = "h-10 min-h-10 max-h-10";
const CLASE_CELDA_BALANCE_MENSUAL = "flex min-h-0 items-center px-3 py-0";
/** Botón ícono compacto en celdas de balance (misma familia visual que tablas de gestión). */
const CLASE_BOTON_ACCION_BALANCE_MENSUAL = cn(
  TABLE_ROW_ICON_BUTTON_FILLED_BRAND_CLASS,
  "!h-7 !w-7 min-h-0 !p-1"
);
/**
 * El grupo % + monto + botón queda centrado en la columna.
 * Anchos fijos y texto a la derecha para que los dígitos coincidan entre filas.
 */
const CLASE_VALOR_BALANCE_MENSUAL = cn(
  "grid w-max max-w-full items-center gap-1.5",
  "grid-cols-[4.5rem_7.75rem_1.75rem]"
);
const CLASE_PCT_BALANCE_MENSUAL = "text-right tabular-nums";
const CLASE_MONTO_BALANCE_MENSUAL = "text-right tabular-nums whitespace-nowrap";

type FilaBalance =
  | {
      id: string;
      tipo: "monto";
      etiquetaConcepto: ReactNode;
      get: (b: BalanceMensualBloque) => number;
      /** Fila de subtotal resultado: fondo azul claro y concepto indentado en negrita. */
      filaResultado?: boolean;
    }
  | {
      id: string;
      tipo: "texto";
      etiquetaConcepto: ReactNode;
      valor: (b: BalanceMensualBloque) => string;
    };

const FILAS_BALANCE: FilaBalance[] = [
  {
    id: "ventas",
    tipo: "monto",
    etiquetaConcepto: "Ventas",
    get: (b) => b.ventas,
  },
  {
    id: "cv",
    tipo: "monto",
    etiquetaConcepto: "Costos Variables",
    get: (b) => b.costosVariables,
  },
  {
    id: "ro",
    tipo: "monto",
    etiquetaConcepto: "Rdo. Operativo",
    get: (b) => b.resultadoOperativo,
    filaResultado: true,
  },
  {
    id: "cf",
    tipo: "monto",
    etiquetaConcepto: "Costos Fijos",
    get: (b) => b.costosFijos,
  },
  {
    id: "re",
    tipo: "monto",
    etiquetaConcepto: "Rdo. Ejercicio",
    get: (b) => b.resultadoEjercicio,
    filaResultado: true,
  },
  {
    id: "mc",
    tipo: "texto",
    etiquetaConcepto: "Margen Contribución",
    valor: (b) => fmtMargenContribucionPct(b.margenContribucionPct),
  },
  {
    id: "pe",
    tipo: "texto",
    etiquetaConcepto: "Punto de Equilibrio",
    valor: (b) => fmtMontoPe(b),
  },
];

function partesCeldaBalance(
  fila: FilaBalance,
  bloque: BalanceMensualBloque,
): { pct: string; monto: string } {
  if (fila.id === "mc") {
    return { pct: fmtMargenContribucionPct(bloque.margenContribucionPct), monto: "—" };
  }
  if (fila.id === "pe") {
    const pe = puntoEquilibrioVentasPesos(bloque);
    if (pe === null) return { pct: "—", monto: "—" };
    return { pct: fmtPctSobreVentas(pe, bloque.ventas), monto: fmtMonto(pe) };
  }
  if (fila.tipo === "monto") {
    const monto = fila.get(bloque);
    return { pct: fmtPctSobreVentas(monto, bloque.ventas), monto: fmtMonto(monto) };
  }
  return { pct: "—", monto: fila.valor(bloque) };
}

function TablaBalanceMensualAlineada({
  columnas,
  onAbrirHistoricoFila,
}: {
  columnas: ColumnaBalance[];
  onAbrirHistoricoFila?: (payload: {
    filaId: BalanceMensualFilaHistorialId;
    columna: BalanceMensualColumnaDetalle;
    etiquetaColumna: string;
  }) => void;
}) {
  const nDatos = columnas.length;
  const gridTemplateColumns = `minmax(20.5rem, 1.25fr) repeat(${nDatos}, minmax(14.25rem, 1fr))`;

  return (
    <div className="overflow-hidden rounded-lg border border-border bg-card shadow-sm">
      <div className="overflow-x-auto">
        <div style={{ minWidth: `calc(20.5rem + ${nDatos} * 14.25rem)` }}>
          <div
            className={cn(
              "grid border-b border-white/20 bg-[#0072BB] text-white",
              CLASE_FILA_BALANCE_MENSUAL_GRID
            )}
            style={{ gridTemplateColumns }}
          >
            <div
              className={cn(
                CLASE_CELDA_BALANCE_MENSUAL,
                "justify-center border-r border-white/20"
              )}
            >
              <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-white">
                Concepto
              </span>
            </div>
            {columnas.map((c) => (
              <div
                key={c.key}
                className={cn(
                  CLASE_CELDA_BALANCE_MENSUAL,
                  "justify-center border-r border-white/20 text-center last:border-r-0"
                )}
              >
                <span className="text-xs font-bold uppercase tracking-[0.06em] text-white">
                  {c.titulo}
                </span>
              </div>
            ))}
          </div>
          {FILAS_BALANCE.map((fila) => {
            const esFilaResultado = fila.tipo === "monto" && Boolean(fila.filaResultado);

            return (
              <div
                key={fila.id}
                className={cn(
                  "grid border-b border-border/60 last:border-b-0",
                  CLASE_FILA_BALANCE_MENSUAL_GRID,
                  esFilaResultado && "border-[#0072BB]/25"
                )}
                style={{
                  gridTemplateColumns,
                  ...(esFilaResultado ? { backgroundColor: BG_FILA_RESULTADO } : {}),
                }}
              >
                <div
                  className={cn(
                    CLASE_CELDA_BALANCE_MENSUAL,
                    "border-r border-border/80 text-sm leading-none whitespace-nowrap",
                    esFilaResultado
                      ? "border-[#0072BB]/20 pl-10 font-bold"
                      : "font-normal text-foreground"
                  )}
                  style={esFilaResultado ? { color: FG_FILA_RESULTADO } : undefined}
                >
                  {fila.etiquetaConcepto}
                </div>
                {columnas.map((c) => {
                  const partes = partesCeldaBalance(fila, c.bloque);
                  const mostrarColumnaConHistorico = Boolean(c.sucursalId) || c.key === "global";
                  const filaConHistorialAgregado =
                    onAbrirHistoricoFila && esFilaBalanceConHistorialAgregado(fila.id);
                  const etiquetaFilaHistorial = esFilaBalanceConHistorialAgregado(fila.id)
                    ? ETIQUETA_FILA_BALANCE_HISTORIAL[fila.id]
                    : fila.id.toUpperCase();

                  return (
                    <div
                      key={`${fila.id}-${c.key}`}
                      className={cn(
                        CLASE_CELDA_BALANCE_MENSUAL,
                        "justify-center",
                        "border-r border-border/80 text-sm last:border-r-0",
                        esFilaResultado ? "border-[#0072BB]/20" : "text-foreground"
                      )}
                      style={esFilaResultado ? { color: FG_FILA_RESULTADO } : undefined}
                    >
                      {fila.id === "mc" || fila.id === "pe" ? (
                        <span className="w-full text-center tabular-nums font-normal">
                          {fila.id === "mc" ? partes.pct : partes.monto}
                        </span>
                      ) : (
                      <div className={CLASE_VALOR_BALANCE_MENSUAL}>
                        <span className={cn(CLASE_PCT_BALANCE_MENSUAL, "font-normal")}>
                          {partes.pct}
                        </span>
                        <span className={cn(CLASE_MONTO_BALANCE_MENSUAL, "font-normal")}>
                          {partes.monto}
                        </span>
                        {mostrarColumnaConHistorico ? (
                          <div className="flex items-center justify-center">
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className={CLASE_BOTON_ACCION_BALANCE_MENSUAL}
                              aria-label={`Ver histórico — ${etiquetaFilaHistorial} — ${c.titulo}`}
                              title={
                                filaConHistorialAgregado
                                  ? "Ver Evolución Mensual De La Fila"
                                  : "Sin historial para esta fila"
                              }
                              onClick={() => {
                                if (!filaConHistorialAgregado || !esFilaBalanceConHistorialAgregado(fila.id)) {
                                  return;
                                }
                                onAbrirHistoricoFila?.({
                                  filaId: fila.id,
                                  columna:
                                    c.key === "global"
                                      ? { ambito: "global" }
                                      : { ambito: "sucursal", nombre: c.titulo },
                                  etiquetaColumna: c.titulo,
                                });
                              }}
                              disabled={!filaConHistorialAgregado}
                            >
                              <BarChart2 className={TABLE_ROW_ACTION_ICON_CLASS} aria-hidden />
                            </Button>
                          </div>
                        ) : (
                          <span aria-hidden />
                        )}
                      </div>
                      )}
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

interface Props {
  mes: number;
  anio: number;
  resumen: BalanceMensualResumen;
  filas: BalanceGastoMensualFila[];
  sucursalesGeneranBalance: { id: string; nombre: string }[];
  ventasPorSucursalNombre: Record<string, number>;
  composicionImpuestos: ComposicionImpuestosBalanceMensual;
}

type DetalleRubrosModalCtx = {
  columna: BalanceMensualColumnaDetalle;
  tipo: "variables" | "fijos";
  etiquetaColumna: string;
  ventasCelda: number;
};

export default function FinanzasBalanceMensualPageClient({
  mes,
  anio,
  resumen,
  filas,
  sucursalesGeneranBalance,
  ventasPorSucursalNombre,
  composicionImpuestos,
}: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const [detalleRubrosOpen, setDetalleRubrosOpen] = useState(false);
  const [detalleVentasOpen, setDetalleVentasOpen] = useState(false);
  const [detalleVentasFilas, setDetalleVentasFilas] = useState<DetalleVentaRubroBalance[]>([]);
  const [detalleVentasEtiqueta, setDetalleVentasEtiqueta] = useState("");
  const [detalleResultadoOpen, setDetalleResultadoOpen] = useState(false);
  const [detalleResultadoTitulo, setDetalleResultadoTitulo] = useState("");
  const [detalleResultadoEtiqueta, setDetalleResultadoEtiqueta] = useState("");
  const [detalleResultadoFilas, setDetalleResultadoFilas] = useState<
    FilaComposicionResultadoBalance[]
  >([]);
  /** El gráfico se cierra para mostrar el detalle: ese cierre no debe borrarlo. */
  const cierreHistoricoPorDetalleRef = useRef(false);
  const [detalleRubrosCtx, setDetalleRubrosCtx] = useState<DetalleRubrosModalCtx | null>(null);
  const [historicoOpen, setHistoricoOpen] = useState(false);
  const [historicoGastoFinalId, setHistoricoGastoFinalId] = useState<string | null>(null);
  const [historicoFilaGrilla, setHistoricoFilaGrilla] = useState<{
    filaId: BalanceMensualFilaHistorialId;
    columna: BalanceMensualColumnaDetalle;
    etiquetaColumna: string;
  } | null>(null);
  /** Origen del historial para ofrecer «Volver» al modal de líneas cuando aplica. */
  const [historicoAbiertoDesde, setHistoricoAbiertoDesde] = useState<
    "grilla" | "gasto" | null
  >(null);
  const [historicoDetalleCostosOrigen, setHistoricoDetalleCostosOrigen] =
    useState<HistoricoDetalleCostosOrigen | null>(null);
  const [filasParaModalesDetalle, setFilasParaModalesDetalle] =
    useState<BalanceGastoMensualFila[] | null>(null);
  const [composicionDetalle, setComposicionDetalle] =
    useState<ComposicionImpuestosBalanceMensual | null>(null);
  const [ventasDetalle, setVentasDetalle] = useState<Record<string, number> | null>(null);
  const [detalleModalesMesAnio, setDetalleModalesMesAnio] = useState<{
    mes: number;
    anio: number;
  } | null>(null);
  /** Detalle por rubro abierto desde barra del historial CV/CF en grilla (volver reabre historial). */
  const [detalleRubrosDesdeHistoricoGrilla, setDetalleRubrosDesdeHistoricoGrilla] =
    useState(false);

  const filasEfectivasDetalle = filasParaModalesDetalle ?? filas;
  const ventasEfectivasDetalle = ventasDetalle ?? ventasPorSucursalNombre;
  const composicionEfectiva = composicionDetalle ?? composicionImpuestos;

  const gastosDescripcion = useMemo(() => {
    if (!detalleRubrosCtx) return [];
    return conFilasIvaIibbEnDetalle(
      listarGastosDescripcionCostoMensual(
        filasEfectivasDetalle,
        sucursalesGeneranBalance,
        detalleRubrosCtx.columna,
        detalleRubrosCtx.tipo,
        ventasEfectivasDetalle,
      ),
      detalleRubrosCtx.tipo,
    );
  }, [
    detalleRubrosCtx,
    filasEfectivasDetalle,
    sucursalesGeneranBalance,
    ventasEfectivasDetalle,
  ]);

  function navegarPeriodo(nuevoMes: number, nuevoAnio: number) {
    const q = new URLSearchParams();
    q.set("mes", String(nuevoMes));
    q.set("anio", String(nuevoAnio));
    router.replace(`${pathname}?${q.toString()}`);
    router.refresh();
  }

  const { mesHoy, anioHoy } = useMemo(() => {
    const iso = dateToIsoYmdArgentina(new Date());
    const [yStr, mStr] = iso.split("-");
    const anioN = Number.parseInt(yStr ?? "", 10);
    const mesN = Number.parseInt(mStr ?? "", 10);
    return {
      mesHoy: Number.isFinite(mesN) ? mesN : 1,
      anioHoy: Number.isFinite(anioN) ? anioN : ANIO_FILTRO_MIN,
    };
  }, []);

  function limpiarFiltrosPeriodo() {
    navegarPeriodo(mesHoy, anioHoy);
  }

  const mesAnioEtiquetaModalesDetalle = detalleModalesMesAnio ?? { mes, anio };

  const cerrarDetalleRubrosModal = useCallback(() => {
    setDetalleRubrosOpen(false);
    setDetalleRubrosCtx(null);
    setFilasParaModalesDetalle(null);
    setVentasDetalle(null);
    setComposicionDetalle(null);
    setDetalleModalesMesAnio(null);
  }, []);

  const volverDesdeDetalleRubros = useCallback(() => {
    const reabrirHistorico = detalleRubrosDesdeHistoricoGrilla;
    cerrarDetalleRubrosModal();
    setDetalleRubrosDesdeHistoricoGrilla(false);
    if (reabrirHistorico) {
      setHistoricoOpen(true);
    }
  }, [cerrarDetalleRubrosModal, detalleRubrosDesdeHistoricoGrilla]);

  const volverDesdeDetalleVentas = useCallback(() => {
    const reabrirHistorico = detalleRubrosDesdeHistoricoGrilla;
    setDetalleVentasOpen(false);
    setDetalleVentasFilas([]);
    setDetalleVentasEtiqueta("");
    setDetalleModalesMesAnio(null);
    setDetalleRubrosDesdeHistoricoGrilla(false);
    if (reabrirHistorico) {
      setHistoricoOpen(true);
    }
  }, [detalleRubrosDesdeHistoricoGrilla]);

  const cerrarDetalleResultado = useCallback(() => {
    setDetalleResultadoOpen(false);
    setDetalleResultadoTitulo("");
    setDetalleResultadoEtiqueta("");
    setDetalleResultadoFilas([]);
    setDetalleModalesMesAnio(null);
  }, []);

  const volverDesdeDetalleResultado = useCallback(() => {
    const reabrirHistorico = detalleRubrosDesdeHistoricoGrilla;
    cerrarDetalleResultado();
    setDetalleRubrosDesdeHistoricoGrilla(false);
    if (reabrirHistorico) {
      setHistoricoOpen(true);
    }
  }, [cerrarDetalleResultado, detalleRubrosDesdeHistoricoGrilla]);

  const handleHistoricoOpenChange = useCallback(
    (nextOpen: boolean) => {
      if (!nextOpen && cierreHistoricoPorDetalleRef.current) {
        cierreHistoricoPorDetalleRef.current = false;
        setHistoricoOpen(false);
        return;
      }
      setHistoricoOpen(nextOpen);
      if (!nextOpen && historicoAbiertoDesde === "gasto") {
        setHistoricoGastoFinalId(null);
        setHistoricoAbiertoDesde(null);
        return;
      }
      if (!nextOpen) {
        setHistoricoGastoFinalId(null);
        setHistoricoFilaGrilla(null);
        setHistoricoDetalleCostosOrigen(null);
        setHistoricoAbiertoDesde(null);
        if (detalleRubrosDesdeHistoricoGrilla) {
          cerrarDetalleRubrosModal();
          setDetalleVentasOpen(false);
          setDetalleVentasFilas([]);
          setDetalleVentasEtiqueta("");
          cerrarDetalleResultado();
          setDetalleRubrosDesdeHistoricoGrilla(false);
        }
      }
    },
    [
      cerrarDetalleResultado,
      cerrarDetalleRubrosModal,
      detalleRubrosDesdeHistoricoGrilla,
      historicoAbiertoDesde,
    ],
  );

  function cerrarHistoricoParaVerDetalle() {
    cierreHistoricoPorDetalleRef.current = true;
    setHistoricoOpen(false);
  }

  async function handleSeleccionarMesEnGraficoHistorico(mesBar: number, anioBar: number) {
    if (!historicoDetalleCostosOrigen) return;
    const { filaId, columna, etiquetaColumna } = historicoDetalleCostosOrigen;
    if (filaId === "ventas") {
      const det = await listarDetalleVentasPorRubroBalanceAction({
        mes: mesBar,
        anio: anioBar,
        columna,
      });
      if (!det.ok) {
        toast.error(det.error);
        return;
      }
      setDetalleVentasFilas(det.data);
      setDetalleVentasEtiqueta(etiquetaColumna);
      setDetalleModalesMesAnio({ mes: mesBar, anio: anioBar });
      setDetalleRubrosDesdeHistoricoGrilla(true);
      cerrarHistoricoParaVerDetalle();
      setDetalleVentasOpen(true);
      return;
    }
    const res = await cargarFilasBalanceMensualPeriodoAction({ mes: mesBar, anio: anioBar });
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    const { filas: filasB, ventasPorSucursalNombre, composicion } = res.data;
    const resumenB = resumenBalanceMensualDesdeFilas(
      filasB,
      ventasPorSucursalNombre,
      sucursalesGeneranBalance,
    );
    const bloque =
      columna.ambito === "global"
        ? resumenB.global
        : resumenB.sucursales.find((s) => s.nombre === columna.nombre)?.bloque;
    if (!bloque) {
      toast.error("No se encontró la columna en el resumen de ese periodo.");
      return;
    }
    setDetalleModalesMesAnio({ mes: mesBar, anio: anioBar });
    setDetalleRubrosDesdeHistoricoGrilla(true);
    if (filaId === "cv" || filaId === "cf") {
      setFilasParaModalesDetalle(filasB);
      setVentasDetalle(ventasPorSucursalNombre);
      setComposicionDetalle(composicion);
      setDetalleRubrosCtx({
        tipo: filaId === "cv" ? "variables" : "fijos",
        columna,
        etiquetaColumna,
        ventasCelda: bloque.ventas,
      });
      cerrarHistoricoParaVerDetalle();
      setDetalleRubrosOpen(true);
      return;
    }
    setDetalleResultadoTitulo(ETIQUETA_FILA_BALANCE_HISTORIAL[filaId]);
    setDetalleResultadoEtiqueta(etiquetaColumna);
    setDetalleResultadoFilas(filasComposicionResultado(filaId, bloque));
    cerrarHistoricoParaVerDetalle();
    setDetalleResultadoOpen(true);
  }

  return (
    <div className="area-page-shell">
      <ClassicFilteredTableLayout
        title="Balance"
        subtitle="Balance mensual"
        contentWidth="full"
        filters={
          <FilterBar className="filtros-contenedor-tienda bg-card">
            <FilterRowSelection className="w-full min-w-0">
              <FilaFiltrosDesplegables>
                <FiltroIndividualContainer
                  className={FILTER_SELECT_WRAPPER_CLASS}
                  activo={anio !== anioHoy}
                  onLimpiar={() => navegarPeriodo(mes, anioHoy)}
                >
                  <Select value={String(anio)} onValueChange={(v) => navegarPeriodo(mes, parseInt(v, 10))}>
                    <SelectTrigger className="input-filtro-unificado" aria-label="Año del periodo">
                      <SelectValue placeholder="AÑO" />
                    </SelectTrigger>
                    <SelectContent
                      position="popper"
                      side="bottom"
                      align="start"
                      className="select-content-filtro"
                    >
                      {ANIOS_FILTRO.map((a) => (
                        <SelectItem key={a} value={String(a)}>
                          {a}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </FiltroIndividualContainer>
                <FiltroIndividualContainer
                  className={FILTER_SELECT_WRAPPER_CLASS}
                  activo={mes !== mesHoy}
                  onLimpiar={() => navegarPeriodo(mesHoy, anio)}
                >
                  <Select
                    value={String(mes)}
                    onValueChange={(v) => navegarPeriodo(parseInt(v, 10), anio)}
                  >
                    <SelectTrigger className="input-filtro-unificado" aria-label="Mes del periodo">
                      <SelectValue placeholder="MES" />
                    </SelectTrigger>
                    <SelectContent
                      position="popper"
                      side="bottom"
                      align="start"
                      className="select-content-filtro"
                    >
                      {MESES_CALENDARIO.map((m) => (
                        <SelectItem key={m.valor} value={String(m.valor)}>
                          {m.etiqueta}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </FiltroIndividualContainer>
                <div className={cn(FILTER_INLINE_ACTION_SLOT_CLASS, "col-span-3")}>
                  <LimpiarFiltrosButton onClick={limpiarFiltrosPeriodo} />
                </div>
              </FilaFiltrosDesplegables>
            </FilterRowSelection>
          </FilterBar>
        }
      >
        <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto pb-4">
          {resumen.sucursales.length === 0 ? (
            <p className={CALLOUT_WARNING_CLASS}>
              No hay sucursales: solo se muestra el bloque global.
            </p>
          ) : null}
          <TablaBalanceMensualAlineada
            columnas={[
              { key: "global", titulo: "Global", bloque: resumen.global, sucursalId: null },
              ...resumen.sucursales.map((s) => ({
                key: s.nombre,
                titulo: s.nombre,
                bloque: s.bloque,
                sucursalId: s.sucursalId || null,
              })),
            ]}
            onAbrirHistoricoFila={(payload) => {
              setHistoricoFilaGrilla({
                filaId: payload.filaId,
                columna: payload.columna,
                etiquetaColumna: payload.etiquetaColumna,
              });
              setHistoricoGastoFinalId(null);
              setHistoricoAbiertoDesde("grilla");
              setHistoricoDetalleCostosOrigen(
                esFilaDetalleBarraHistorial(payload.filaId)
                  ? {
                      filaId: payload.filaId,
                      columna: payload.columna,
                      etiquetaColumna: payload.etiquetaColumna,
                    }
                  : null,
              );
              setHistoricoOpen(true);
            }}
          />
        </div>
      </ClassicFilteredTableLayout>
      <BalanceMensualDetallePorRubroModal
        open={detalleRubrosOpen}
        onOpenChange={(open) => {
          if (!open) {
            volverDesdeDetalleRubros();
            return;
          }
          setDetalleRubrosOpen(true);
        }}
        titulo={
          detalleRubrosCtx
            ? detalleRubrosCtx.tipo === "variables"
              ? "Detalle de gastos variables"
              : "Detalle de gastos fijos"
            : "Detalle de gastos"
        }
        subtitulo={
          detalleRubrosCtx
            ? fmtLineaContextoModalBalance(
                detalleRubrosCtx.etiquetaColumna,
                mesAnioEtiquetaModalesDetalle.mes,
                mesAnioEtiquetaModalesDetalle.anio,
              )
            : ""
        }
        tipo={detalleRubrosCtx?.tipo ?? "variables"}
        ventasCelda={detalleRubrosCtx?.ventasCelda ?? 0}
        gastos={gastosDescripcion}
        composicion={composicionEfectiva}
        onVolver={volverDesdeDetalleRubros}
        onAbrirHistorico={({ gastoFinalId }) => {
          setHistoricoGastoFinalId(gastoFinalId);
          setHistoricoAbiertoDesde("gasto");
          setHistoricoOpen(true);
        }}
      />
      <BalanceMensualDetalleVentasModal
        open={detalleVentasOpen}
        onOpenChange={(open) => {
          if (!open) {
            volverDesdeDetalleVentas();
            return;
          }
          setDetalleVentasOpen(true);
        }}
        titulo="Detalle de ventas"
        subtitulo={
          detalleVentasEtiqueta
            ? fmtLineaContextoModalBalance(
                detalleVentasEtiqueta,
                mesAnioEtiquetaModalesDetalle.mes,
                mesAnioEtiquetaModalesDetalle.anio,
              )
            : ""
        }
        filas={detalleVentasFilas}
        onVolver={volverDesdeDetalleVentas}
      />
      <BalanceMensualGastoHistoricoModal
        key={`${historicoAbiertoDesde ?? ""}-${historicoGastoFinalId ?? ""}-${historicoFilaGrilla?.filaId ?? ""}-${historicoFilaGrilla?.etiquetaColumna ?? ""}`}
        open={historicoOpen}
        onOpenChange={handleHistoricoOpenChange}
        gastoFinalId={historicoAbiertoDesde === "gasto" ? historicoGastoFinalId : null}
        historialFila={
          historicoAbiertoDesde === "gasto" || !historicoFilaGrilla
            ? null
            : {
                filaConceptoId: historicoFilaGrilla.filaId,
                columna: historicoFilaGrilla.columna,
                mesFin: mes,
                anioFin: anio,
              }
        }
        costoClase={
          historicoAbiertoDesde === "gasto"
            ? detalleRubrosCtx?.tipo
            : historicoDetalleCostosOrigen?.filaId === "cf"
              ? "fijos"
              : historicoDetalleCostosOrigen?.filaId === "cv"
                ? "variables"
                : undefined
        }
        onSeleccionarMesEnGrafico={
          historicoAbiertoDesde !== "gasto" && historicoDetalleCostosOrigen
            ? handleSeleccionarMesEnGraficoHistorico
            : undefined
        }
        onVolver={
          historicoAbiertoDesde === "gasto" ? () => handleHistoricoOpenChange(false) : undefined
        }
      />
      <BalanceMensualDetalleResultadoModal
        open={detalleResultadoOpen}
        onOpenChange={(open) => {
          if (!open) {
            volverDesdeDetalleResultado();
            return;
          }
          setDetalleResultadoOpen(true);
        }}
        titulo={detalleResultadoTitulo || "Detalle del resultado"}
        subtitulo={
          detalleResultadoEtiqueta
            ? fmtLineaContextoModalBalance(
                detalleResultadoEtiqueta,
                mesAnioEtiquetaModalesDetalle.mes,
                mesAnioEtiquetaModalesDetalle.anio,
              )
            : ""
        }
        filas={detalleResultadoFilas}
        onVolver={volverDesdeDetalleResultado}
      />
    </div>
  );
}
