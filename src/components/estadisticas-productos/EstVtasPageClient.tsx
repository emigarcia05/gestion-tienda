"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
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
  SELECT_TRIGGER_FILTER_CLASS,
} from "@/components/FilterBar";
import FiltroBusquedaInput from "@/components/shared/FiltroBusquedaInput";
import FiltroMultiSelect from "@/components/shared/FiltroMultiSelect";
import ClassicFilteredTableLayout from "@/components/shared/ClassicFilteredTableLayout";
import EstVtasFiltroTiempoSelect from "@/components/estadisticas-productos/EstVtasFiltroTiempoSelect";
import EstVtasGraficoBarrasMensual from "@/components/estadisticas-productos/EstVtasGraficoBarrasMensual";
import EstVtasGraficoTopProductos from "@/components/estadisticas-productos/EstVtasGraficoTopProductos";
import EstVtasGraficoVarianteBarras from "@/components/estadisticas-productos/EstVtasGraficoVarianteBarras";
import { matchByMultiTerm } from "@/lib/busqueda";
import {
  cumpleFiltroIn,
  cumpleFiltroListaOSentinel,
  pruneSelected,
} from "@/lib/estFiltrosMulti";
import { filterItemsBySelectSearch } from "@/lib/selectSearch";
import SelectSearchInput from "@/components/shared/SelectSearchInput";
import {
  agregarTopProductos,
  agregarUnidadesPorDobleDimension,
  agregarUnidadesPorEjeTiempo,
  agregarUnidadesPorEjeY,
  agregarUnidadesPorMesAnio,
  combinarBarrasHistoricoProyectado,
  filtroProductoDesdeDimension,
  type EjeTiempoUnidades,
} from "@/lib/estVtasAgregar";
import { EJES_TIEMPO_VTAS } from "@/lib/estVtasIva";
import {
  esEstVtasEjeY,
  esEstVtasTipoEnConstruccion,
  opcionesDesgloseTiempoEstVtas,
  etiquetaEstVtasTipoEnConstruccion,
  opcionesDimensionEstVtas,
  type EstVtasDesglose,
  type EstVtasDimensionGrafico,
  type EstVtasFiltroDimension,
  type EstVtasModoMedida,
  type EstVtasTipoVista,
  type EstVtasProductoItem,
  type EstVtasSeleccionDesglose,
  type EstVtasVentaItem,
} from "@/lib/estVtasTypes";
import type { SucursalEstOption } from "@/lib/estPorProdTypes";
import {
  clavePeriodoEstPorProd,
  clavePeriodoMasRecienteConVentas,
  etiquetaMesCortoEstPorProd,
  etiquetaMesEstPorProd,
  listarPeriodosCargaEstPorProd,
  parseClavePeriodoEstPorProd,
} from "@/lib/estPorProdPeriodo";
import { useFiltrosConBusqueda } from "@/lib/hooks/useFiltrosConBusqueda";
import {
  aniosSimulablesProyeccion,
  destinosProyeccion,
  destinosVentanaEjeProyeccion,
  mesesEjeProyeccion,
  mesesSimulablesProyeccion,
  mesSimulableProyeccion,
  paresHistoricosProyeccion,
  proyectarIngresosEst,
  proyectarVentasEst,
  tramosBaseProyeccion,
  ventaHastaHoyProyeccion,
  ventasHistoricasParesProyeccion,
} from "@/lib/estProyecciones";
import {
  factorMezclaIngresos,
  mcPesosDesdeIngreso,
  type BaseIngresosProyeccion,
} from "@/lib/estProyeccionIngresos";
import { fmtIngresosEstadistica, fmtPctMcProyeccion } from "@/lib/format";
import {
  agregarMcPctPorDobleDimension,
  agregarMcPctPorEjeY,
  agregarMcPesosPorEjeTiempo,
  agregarMcPesosPorMesAnio,
  agregarTopProductosMcPct,
  combinarMcPctHistoricoProyectado,
} from "@/lib/estVtasMcPct";
import { cn } from "@/lib/utils";
import { CalendarDays, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import ToolbarActionButton from "@/components/shared/ToolbarActionButton";
import GestionarDiasFeriadosProyeccionModal from "@/components/estadisticas-productos/GestionarDiasFeriadosProyeccionModal";
import type { FeriadoProyeccion } from "@/lib/estProyeccionCalendario";

const FILTRO_TODOS = "none";
const PERIODO_GRAFICO_VACIO: number[] = [];
const FILTRO_SIN_COLOR = "__SIN_COLOR__";
const FILTRO_SIN_TERMINACION = "__SIN_TERMINACION__";
const FILTRO_SIN_PRESENTACION = "__SIN_PRESENTACION__";
const FILTRO_SIN_LINEA = "__SIN_LINEA__";
const EXTRA_SIN_COLOR = [{ value: FILTRO_SIN_COLOR, label: "SIN COLOR" }] as const;
const EXTRA_SIN_TERMINACION = [
  { value: FILTRO_SIN_TERMINACION, label: "SIN TERMINACION" },
] as const;
const EXTRA_SIN_PRESENTACION = [
  { value: FILTRO_SIN_PRESENTACION, label: "SIN PRESENTACION" },
] as const;
const EXTRA_SIN_LINEA = [{ value: FILTRO_SIN_LINEA, label: "SIN LINEA" }] as const;

const FOCUS_KEY = "filtros-est-vtas-focus";
const FERIADOS_PROYECCION_VACIOS: FeriadoProyeccion[] = [];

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

interface Props {
  filas: EstVtasProductoItem[];
  ventas: EstVtasVentaItem[];
  sucursales: SucursalEstOption[];
  mesActual: number;
  anioActual: number;
  /** Día del mes calendario en Argentina. Lo usa la base de Proyecciones. */
  diaActual?: number;
  /** Proyecciones: meses desde el actual y cantidades de la base histórica. */
  modo?: "ventas" | "proyecciones";
  /** PX actual, M.C. promedio de la marcación y mix de formas de pago. Solo lo carga Proyecciones. */
  baseIngresos?: BaseIngresosProyeccion | null;
  /** Feriados que pisan el peso del día. Solo Proyecciones. */
  feriados?: FeriadoProyeccion[];
  esEditor?: boolean;
}

function opcionesOrdenadas(valores: string[]): string[] {
  return [...new Set(valores.filter((v) => v.trim() !== ""))].sort((a, b) =>
    a.localeCompare(b, "es", { sensitivity: "base" })
  );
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
    return (
      MESES_CALENDARIO.find((m) => m.valor === sorted[0])?.etiqueta ??
      etiquetaMesEstPorProd(sorted[0]!).toLocaleUpperCase("es-AR")
    );
  }
  return sorted.map((n) => etiquetaMesCortoEstPorProd(n)).join(" · ");
}

/** Primera dimensión que el gráfico 1 no está usando. */
function dimensionLibreEstVtas(
  ocupadas: readonly EstVtasDimensionGrafico[]
): EstVtasDimensionGrafico {
  const libre = opcionesDimensionEstVtas("ninguno").find(
    (opt) => !ocupadas.includes(opt.value)
  );
  return libre?.value ?? "marca";
}

export default function EstVtasPageClient({
  filas,
  ventas,
  sucursales,
  mesActual,
  anioActual,
  diaActual = 1,
  modo = "ventas",
  baseIngresos = null,
  feriados: feriadosIniciales = FERIADOS_PROYECCION_VACIOS,
  esEditor = false,
}: Props) {
  const esProyeccion = modo === "proyecciones";
  const periodoDefault = useMemo(() => {
    if (esProyeccion) return { mes: mesActual, anio: anioActual };
    const clave = clavePeriodoMasRecienteConVentas(ventas, {
      mes: mesActual,
      anio: anioActual,
    });
    return (
      parseClavePeriodoEstPorProd(clave) ?? {
        mes: mesActual,
        anio: anioActual,
      }
    );
  }, [esProyeccion, ventas, mesActual, anioActual]);

  const [filtMarca, setFiltMarca] = useState<string[]>([]);
  const [filtLinea, setFiltLinea] = useState<string[]>([]);
  const [filtRubro, setFiltRubro] = useState<string[]>([]);
  const [filtSubRubro, setFiltSubRubro] = useState<string[]>([]);
  const [filtColor, setFiltColor] = useState<string[]>([]);
  const [filtTerminacion, setFiltTerminacion] = useState<string[]>([]);
  const [filtPresentacion, setFiltPresentacion] = useState<string[]>([]);
  const [filtSucursalId, setFiltSucursalId] = useState(FILTRO_TODOS);
  const [filtAnios, setFiltAnios] = useState<number[]>([periodoDefault.anio]);
  const [filtMeses, setFiltMeses] = useState<number[]>([periodoDefault.mes]);
  const [filtUnidad, setFiltUnidad] = useState<EstVtasTipoVista>("unidad");
  const mideIngresos = esProyeccion && filtUnidad === "ingresos";
  const mideMcPct = esProyeccion && filtUnidad === "mc";
  const mideMcPesos = esProyeccion && filtUnidad === "mcPesos";
  const mideMc = mideMcPct || mideMcPesos;
  const midePesos = mideIngresos || mideMc;
  const modoUnidad: EstVtasModoMedida = mideMc
    ? "mc"
    : mideIngresos
      ? "ingresos"
      : filtUnidad === "suma"
        ? "suma"
        : "unidad";
  const tipoEnConstruccion = esEstVtasTipoEnConstruccion(filtUnidad);
  const [aniosOpen, setAniosOpen] = useState(false);
  const [mesesOpen, setMesesOpen] = useState(false);
  const [aniosQuery, setAniosQuery] = useState("");
  const [mesesQuery, setMesesQuery] = useState("");
  const aniosMultiRef = useRef<HTMLDivElement>(null);
  const mesesMultiRef = useRef<HTMLDivElement>(null);
  const [dimension1, setDimension1] =
    useState<EstVtasDimensionGrafico>("rubro");
  const [dimension2, setDimension2] =
    useState<EstVtasDimensionGrafico>("subRubro");
  const [desglose1, setDesglose1] = useState<EstVtasDesglose>("ninguno");
  const [desglose2, setDesglose2] = useState<EstVtasDesglose>("ninguno");
  const [seleccionGrafico1, setSeleccionGrafico1] = useState<string | null>(null);
  const [seleccionDesglose1, setSeleccionDesglose1] =
    useState<EstVtasSeleccionDesglose | null>(null);
  const [seleccionGrafico2, setSeleccionGrafico2] = useState<string | null>(null);
  const [seleccionDesglose2, setSeleccionDesglose2] =
    useState<EstVtasSeleccionDesglose | null>(null);
  /** `codTienda` del producto elegido en el Top 10. */
  const [seleccionProductoTop, setSeleccionProductoTop] = useState<string | null>(
    null
  );
  /** Columna 3: unidades por mes, o el Top 10. */
  const [graficoColumna3, setGraficoColumna3] = useState<"mes" | "top">("mes");
  const [ejeTiempo, setEjeTiempo] = useState<EjeTiempoUnidades>("meses");
  const [tiempoSigueFiltros, setTiempoSigueFiltros] = useState(false);
  const [desgloseTiempo, setDesgloseTiempo] = useState<EstVtasDesglose>("ninguno");
  const [tiempoExpandido, setTiempoExpandido] = useState(false);
  const [qDebounced, setQDebounced] = useState("");

  const periodosConVentas = useMemo(() => {
    const keys = new Set(
      ventas.map((v) => clavePeriodoEstPorProd(v.mes, v.anio))
    );
    return keys;
  }, [ventas]);

  useEffect(() => {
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
    if (aniosOpen || mesesOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      return () => document.removeEventListener("mousedown", handleClickOutside);
    }
  }, [aniosOpen, mesesOpen]);

  const {
    q,
    setQ,
    ref: inputRef,
    handleQChange,
    isDebouncing,
  } = useFiltrosConBusqueda({
    qActual: qDebounced,
    debounceMs: 300,
    focusStorageKey: FOCUS_KEY,
    onDebouncedSearch: (value) => {
      setQDebounced(value);
    },
  });

  const periodos = useMemo(
    () =>
      esProyeccion
        ? aniosSimulablesProyeccion(anioActual).flatMap((anio) =>
            MESES_CALENDARIO.filter((m) =>
              mesSimulableProyeccion(m.valor, [anio], { mes: mesActual, anio: anioActual })
            ).map((m) => ({ mes: m.valor, anio }))
          )
        : listarPeriodosCargaEstPorProd({ mes: mesActual, anio: anioActual }),
    [esProyeccion, mesActual, anioActual]
  );

  const aniosOpciones = useMemo(() => {
    const set = new Set(periodos.map((p) => p.anio));
    return [...set].sort((a, b) => (esProyeccion ? a - b : b - a));
  }, [periodos, esProyeccion]);

  const aniosFiltrados = useMemo(
    () =>
      filterItemsBySelectSearch(aniosOpciones, aniosQuery, (a) => {
        const conDatos = [...periodosConVentas].some((k) => k.startsWith(`${a}-`));
        return conDatos ? String(a) : `${a} (SIN DATOS)`;
      }),
    [aniosOpciones, aniosQuery, periodosConVentas]
  );

  const mesesFiltrados = useMemo(() => {
    const calendario = esProyeccion
      ? MESES_CALENDARIO.filter((m) =>
          mesSimulableProyeccion(m.valor, filtAnios, { mes: mesActual, anio: anioActual })
        )
      : MESES_CALENDARIO;
    return filterItemsBySelectSearch(calendario, mesesQuery, (m) => m.etiqueta);
  }, [esProyeccion, filtAnios, mesActual, anioActual, mesesQuery]);

  const labelAnios = etiquetaAniosSeleccionados(filtAnios);
  const labelMeses = etiquetaMesesSeleccionados(filtMeses);
  const aniosFiltroActivo = !mismosNumeros(filtAnios, [periodoDefault.anio]);
  const mesesFiltroActivo = !mismosNumeros(filtMeses, [periodoDefault.mes]);

  function toggleAnio(anioValor: number) {
    const tiene = filtAnios.includes(anioValor);
    if (tiene && filtAnios.length === 1) {
      toast.info("Dejá al menos un año seleccionado.");
      return;
    }
    const siguiente = tiene
      ? filtAnios.filter((a) => a !== anioValor)
      : [...filtAnios, anioValor];
    setFiltAnios(siguiente);
    if (esProyeccion) {
      setFiltMeses(
        mesesSimulablesProyeccion(filtMeses, siguiente, { mes: mesActual, anio: anioActual })
      );
    }
  }

  function toggleMes(mesValor: number) {
    if (
      esProyeccion &&
      !mesSimulableProyeccion(mesValor, filtAnios, { mes: mesActual, anio: anioActual })
    ) {
      return;
    }
    const tiene = filtMeses.includes(mesValor);
    if (tiene && filtMeses.length === 1) {
      toast.info("Dejá al menos un mes seleccionado.");
      return;
    }
    setFiltMeses(
      tiene
        ? filtMeses.filter((m) => m !== mesValor)
        : [...filtMeses, mesValor]
    );
  }

  const marcas = useMemo(
    () => opcionesOrdenadas(filas.map((f) => f.marca)),
    [filas]
  );

  const rubros = useMemo(
    () => opcionesOrdenadas(filas.map((f) => f.rubro)),
    [filas]
  );

  const subRubros = useMemo(() => {
    const base =
      filtRubro.length === 0
        ? filas
        : filas.filter((f) => filtRubro.includes(f.rubro));
    return opcionesOrdenadas(base.map((f) => f.subRubro));
  }, [filas, filtRubro]);

  const lineas = useMemo(() => {
    const base =
      filtMarca.length === 0
        ? filas
        : filas.filter((f) => filtMarca.includes(f.marca));
    return opcionesOrdenadas(base.map((f) => f.linea));
  }, [filas, filtMarca]);

  const colores = useMemo(() => {
    const names = filas.flatMap((f) => f.colores);
    return opcionesOrdenadas(names);
  }, [filas]);

  const terminacionesOpciones = useMemo(() => {
    const names = filas.flatMap((f) => f.terminaciones);
    return opcionesOrdenadas(names);
  }, [filas]);

  const presentacionOpciones = useMemo(() => {
    return opcionesOrdenadas(
      filas.map((f) => f.presentacionEtiqueta).filter((v) => v.trim() !== "")
    );
  }, [filas]);

  function handleMarcaChange(nextMarcas: string[]) {
    setFiltMarca(nextMarcas);
    const base =
      nextMarcas.length === 0
        ? filas
        : filas.filter((f) => nextMarcas.includes(f.marca));
    setFiltLinea(
      pruneSelected(filtLinea, [
        ...opcionesOrdenadas(base.map((f) => f.linea)),
        FILTRO_SIN_LINEA,
      ])
    );
  }

  function handleRubroChange(nextRubros: string[]) {
    setFiltRubro(nextRubros);
    const base =
      nextRubros.length === 0
        ? filas
        : filas.filter((f) => nextRubros.includes(f.rubro));
    setFiltSubRubro(
      pruneSelected(filtSubRubro, opcionesOrdenadas(base.map((f) => f.subRubro)))
    );
  }

  const filasFiltradas = useMemo(() => {
    let out = filas;
    if (filtMarca.length > 0) {
      out = out.filter((f) => cumpleFiltroIn(filtMarca, f.marca));
    }
    if (filtRubro.length > 0) {
      out = out.filter((f) => cumpleFiltroIn(filtRubro, f.rubro));
    }
    if (filtSubRubro.length > 0) {
      out = out.filter((f) => cumpleFiltroIn(filtSubRubro, f.subRubro));
    }
    out = out.filter((f) => {
      const linea = f.linea.trim();
      return cumpleFiltroListaOSentinel(
        filtLinea,
        linea === "" ? [] : [linea],
        FILTRO_SIN_LINEA
      );
    });
    if (filtUnidad === "suma") {
      out = out.filter((f) => f.factorLitros != null);
    }
    out = out.filter((f) =>
      cumpleFiltroListaOSentinel(filtColor, f.colores, FILTRO_SIN_COLOR)
    );
    out = out.filter((f) =>
      cumpleFiltroListaOSentinel(
        filtTerminacion,
        f.terminaciones,
        FILTRO_SIN_TERMINACION
      )
    );
    out = out.filter((f) => {
      const etiqueta = f.presentacionEtiqueta.trim();
      return cumpleFiltroListaOSentinel(
        filtPresentacion,
        etiqueta === "" ? [] : [f.presentacionEtiqueta],
        FILTRO_SIN_PRESENTACION
      );
    });
    const qTrim = qDebounced.trim();
    if (qTrim) {
      out = out.filter((f) => matchByMultiTerm([f.descripcionTienda], qTrim));
    }
    return out;
  }, [
    filas,
    filtMarca,
    filtLinea,
    filtUnidad,
    filtRubro,
    filtSubRubro,
    filtColor,
    filtTerminacion,
    filtPresentacion,
    qDebounced,
  ]);

  const hoyProyeccion = useMemo(
    () => ({ mes: mesActual, anio: anioActual, dia: diaActual }),
    [mesActual, anioActual, diaActual]
  );
  const periodosBase = useMemo(
    () => tramosBaseProyeccion(hoyProyeccion),
    [hoyProyeccion]
  );
  const destinos = useMemo(
    () =>
      esProyeccion
        ? destinosProyeccion(filtAnios, filtMeses, { mes: mesActual, anio: anioActual })
        : [],
    [esProyeccion, filtAnios, filtMeses, mesActual, anioActual]
  );
  const paresHistoricos = useMemo(
    () =>
      esProyeccion
        ? paresHistoricosProyeccion(filtAnios, filtMeses, { mes: mesActual, anio: anioActual })
        : [],
    [esProyeccion, filtAnios, filtMeses, mesActual, anioActual]
  );
  const [feriados, setFeriados] = useState<FeriadoProyeccion[]>(feriadosIniciales);
  const [feriadosOpen, setFeriadosOpen] = useState(false);
  const proyectarDestinos = useCallback((
    destinosMes: readonly { mes: number; anio: number }[]
  ): EstVtasVentaItem[] => {
    if (midePesos && baseIngresos != null) {
      const mezcla = factorMezclaIngresos({
        periodos: periodosBase,
        formas: baseIngresos.formas,
        descuentosActuales: baseIngresos.descuentosActuales,
      });
      const factorPorCod: Record<string, number> = {};
      for (const fila of filas) {
        factorPorCod[fila.codTienda] = (baseIngresos.pxPorCod[fila.codTienda] ?? 0) * mezcla;
      }
      return proyectarIngresosEst({
        ventas,
        hoy: hoyProyeccion,
        destinos: destinosMes,
        feriados,
        factorPorCod,
      });
    }
    return proyectarVentasEst({
      ventas,
      hoy: hoyProyeccion,
      destinos: destinosMes,
      feriados,
    });
  }, [midePesos, baseIngresos, periodosBase, filas, ventas, hoyProyeccion, feriados]);
  const ventasGrafico = useMemo(() => {
    if (!esProyeccion) return ventas;
    return [
      ...ventasHistoricasParesProyeccion(ventas, paresHistoricos, hoyProyeccion),
      ...proyectarDestinos(destinos),
    ];
  }, [esProyeccion, destinos, paresHistoricos, proyectarDestinos, ventas, hoyProyeccion]);
  const destinosVentana = useMemo(
    () => (esProyeccion ? destinosVentanaEjeProyeccion(hoyProyeccion) : []),
    [esProyeccion, hoyProyeccion]
  );
  const ventasGraficoVentana = useMemo(() => {
    if (!esProyeccion) return ventas;
    return proyectarDestinos(destinosVentana);
  }, [esProyeccion, destinosVentana, proyectarDestinos, ventas]);
  const periodosEjeProyeccion = useMemo(
    () => (esProyeccion ? mesesEjeProyeccion(hoyProyeccion) : []),
    [esProyeccion, hoyProyeccion]
  );
  const aniosGrafico = esProyeccion ? PERIODO_GRAFICO_VACIO : filtAnios;
  const mesesGrafico = esProyeccion ? PERIODO_GRAFICO_VACIO : filtMeses;
  const filasParaGraficos = useMemo(() => {
    if (!midePesos || baseIngresos == null) return filasFiltradas;
    const mezcla = factorMezclaIngresos({
      periodos: periodosBase,
      formas: baseIngresos.formas,
      descuentosActuales: baseIngresos.descuentosActuales,
    });
    return filasFiltradas.map((fila) => {
      const factorIngresos = (baseIngresos.pxPorCod[fila.codTienda] ?? 0) * mezcla;
      return {
        ...fila,
        factorIngresos,
        factorMc: mcPesosDesdeIngreso(
          factorIngresos,
          baseIngresos.mcPondPromPorCod[fila.codTienda]
        ),
      };
    });
  }, [midePesos, baseIngresos, filasFiltradas, periodosBase]);
  const filasProyectadas = useMemo(() => {
    if (!esProyeccion || !midePesos || baseIngresos == null) return filasParaGraficos;
    return filasFiltradas.map((fila) => ({
      ...fila,
      factorIngresos: 1,
      factorMc: mcPesosDesdeIngreso(1, baseIngresos.mcPondPromPorCod[fila.codTienda]),
    }));
  }, [esProyeccion, midePesos, baseIngresos, filasFiltradas, filasParaGraficos]);

  const desgloseActivo = desglose1 !== "ninguno";

  const barrasCategoria1 = useMemo(() => {
    if (mideMcPct) {
      return agregarMcPctPorEjeY({
        productosFiltrados: filasProyectadas,
        ventas: ventasGrafico,
        sucursalId: filtSucursalId,
        anios: aniosGrafico,
        meses: mesesGrafico,
        ejeY: dimension1,
        sucursales,
      });
    }
    return agregarUnidadesPorEjeY({
      productosFiltrados: filasProyectadas,
      ventas: ventasGrafico,
      sucursalId: filtSucursalId,
      anios: aniosGrafico,
      meses: mesesGrafico,
      modoUnidad,
      ejeY: dimension1,
      sucursales,
    });
  }, [
    mideMcPct,
    filasProyectadas,
    ventasGrafico,
    filtSucursalId,
    aniosGrafico,
    mesesGrafico,
    modoUnidad,
    dimension1,
    sucursales,
  ]);

  const gruposGrafico1 = useMemo(() => {
    if (desglose1 === "ninguno") return null;
    if (mideMcPct) {
      return agregarMcPctPorDobleDimension({
        productosFiltrados: filasProyectadas,
        ventas: ventasGrafico,
        anios: aniosGrafico,
        meses: mesesGrafico,
        dimension: dimension1,
        desglose: desglose1,
        sucursales,
      });
    }
    return agregarUnidadesPorDobleDimension({
      productosFiltrados: filasProyectadas,
      ventas: ventasGrafico,
      anios: aniosGrafico,
      meses: mesesGrafico,
      modoUnidad,
      dimension: dimension1,
      desglose: desglose1,
      sucursales,
    });
  }, [
    mideMcPct,
    desglose1,
    filasProyectadas,
    ventasGrafico,
    aniosGrafico,
    mesesGrafico,
    modoUnidad,
    dimension1,
    sucursales,
  ]);

  const seleccionDesgloseValida = useMemo(() => {
    if (!desgloseActivo || !seleccionDesglose1 || !gruposGrafico1) return null;
    const ok = gruposGrafico1.some(
      (g) =>
        g.id === seleccionDesglose1.categoriaId &&
        g.hijos.some((h) => h.id === seleccionDesglose1.hijoId)
    );
    return ok ? seleccionDesglose1 : null;
  }, [desgloseActivo, seleccionDesglose1, gruposGrafico1]);

  const seleccionCategoria1Valida = useMemo(() => {
    if (desgloseActivo) {
      if (seleccionDesgloseValida) return seleccionDesgloseValida.categoria;
      if (
        seleccionGrafico1 &&
        gruposGrafico1?.some((g) => g.etiqueta === seleccionGrafico1)
      ) {
        return seleccionGrafico1;
      }
      return null;
    }
    if (
      seleccionGrafico1 &&
      barrasCategoria1.some((b) => b.etiqueta === seleccionGrafico1)
    ) {
      return seleccionGrafico1;
    }
    return null;
  }, [
    desgloseActivo,
    seleccionDesgloseValida,
    seleccionGrafico1,
    gruposGrafico1,
    barrasCategoria1,
  ]);

  /** Sucursal efectiva: selección G1 (plano o desglose) o filtro global. */
  const sucursalIdEfectiva = useMemo(() => {
    if (desgloseActivo && seleccionDesgloseValida) {
      if (dimension1 === "sucursal") return seleccionDesgloseValida.categoriaId;
      if (desglose1 === "sucursal") return seleccionDesgloseValida.hijoId;
    } else if (
      desgloseActivo &&
      seleccionCategoria1Valida &&
      dimension1 === "sucursal"
    ) {
      const grupo = gruposGrafico1?.find(
        (g) => g.etiqueta === seleccionCategoria1Valida
      );
      if (grupo?.id) return grupo.id;
    } else if (!desgloseActivo && seleccionCategoria1Valida && dimension1 === "sucursal") {
      const barra = barrasCategoria1.find(
        (b) => b.etiqueta === seleccionCategoria1Valida
      );
      if (barra?.id) return barra.id;
    }
    return filtSucursalId;
  }, [
    desgloseActivo,
    seleccionDesgloseValida,
    dimension1,
    desglose1,
    seleccionCategoria1Valida,
    gruposGrafico1,
    barrasCategoria1,
    filtSucursalId,
  ]);

  /** Filtros de producto derivados de la selección del gráfico 1. */
  const filtrosDimensionG1 = useMemo((): EstVtasFiltroDimension[] | null => {
    if (!seleccionCategoria1Valida) return null;

    if (seleccionDesgloseValida && desglose1 !== "ninguno") {
      const out: EstVtasFiltroDimension[] = [];
      const fCat = filtroProductoDesdeDimension(
        dimension1,
        seleccionDesgloseValida.categoria
      );
      if (fCat) out.push(fCat);
      const fHijo = filtroProductoDesdeDimension(
        desglose1,
        seleccionDesgloseValida.hijoEtiqueta
      );
      if (fHijo) out.push(fHijo);
      return out.length > 0 ? out : null;
    }

    if (esEstVtasEjeY(dimension1)) {
      return [{ ejeY: dimension1, etiqueta: seleccionCategoria1Valida }];
    }
    return null;
  }, [
    seleccionCategoria1Valida,
    seleccionDesgloseValida,
    desglose1,
    dimension1,
  ]);

  const dimensionesOcupadasGrafico1 = useMemo(() => {
    const ocupadas: EstVtasDimensionGrafico[] = [dimension1];
    if (desglose1 !== "ninguno") ocupadas.push(desglose1);
    return ocupadas;
  }, [dimension1, desglose1]);

  const dimension2Efectiva = dimensionesOcupadasGrafico1.includes(dimension2)
    ? dimensionLibreEstVtas(dimensionesOcupadasGrafico1)
    : dimension2;

  const desglose2Efectivo: EstVtasDesglose =
    desglose2 !== "ninguno" &&
    desglose2 !== dimension2Efectiva &&
    !dimensionesOcupadasGrafico1.includes(desglose2)
      ? desglose2
      : "ninguno";

  /** Sin barra elegida en el gráfico 1, el gráfico 2 no tiene universo. */
  const universoGrafico1 = seleccionCategoria1Valida != null;

  const gruposGrafico2 = useMemo(() => {
    if (!universoGrafico1 || desglose2Efectivo === "ninguno") return null;
    if (mideMcPct) {
      return agregarMcPctPorDobleDimension({
        productosFiltrados: filasProyectadas,
        ventas: ventasGrafico,
        anios: aniosGrafico,
        meses: mesesGrafico,
        dimension: dimension2Efectiva,
        desglose: desglose2Efectivo,
        sucursales,
        filtros: filtrosDimensionG1,
        sucursalId: sucursalIdEfectiva,
      });
    }
    return agregarUnidadesPorDobleDimension({
      productosFiltrados: filasProyectadas,
      ventas: ventasGrafico,
      anios: aniosGrafico,
      meses: mesesGrafico,
      modoUnidad,
      dimension: dimension2Efectiva,
      desglose: desglose2Efectivo,
      sucursales,
      filtros: filtrosDimensionG1,
      sucursalId: sucursalIdEfectiva,
    });
  }, [
    universoGrafico1,
    mideMcPct,
    desglose2Efectivo,
    filasProyectadas,
    ventasGrafico,
    aniosGrafico,
    mesesGrafico,
    modoUnidad,
    dimension2Efectiva,
    sucursales,
    filtrosDimensionG1,
    sucursalIdEfectiva,
  ]);

  const barrasGrafico2 = useMemo(() => {
    if (!universoGrafico1 || desglose2Efectivo !== "ninguno") return [];
    if (mideMcPct) {
      return agregarMcPctPorEjeY({
        productosFiltrados: filasProyectadas,
        ventas: ventasGrafico,
        sucursalId: sucursalIdEfectiva,
        anios: aniosGrafico,
        meses: mesesGrafico,
        ejeY: dimension2Efectiva,
        filtros: filtrosDimensionG1,
        sucursales,
      });
    }
    return agregarUnidadesPorEjeY({
      productosFiltrados: filasProyectadas,
      ventas: ventasGrafico,
      sucursalId: sucursalIdEfectiva,
      anios: aniosGrafico,
      meses: mesesGrafico,
      modoUnidad,
      ejeY: dimension2Efectiva,
      filtros: filtrosDimensionG1,
      sucursales,
    });
  }, [
    universoGrafico1,
    mideMcPct,
    filasProyectadas,
    ventasGrafico,
    sucursalIdEfectiva,
    aniosGrafico,
    mesesGrafico,
    modoUnidad,
    dimension2Efectiva,
    filtrosDimensionG1,
    sucursales,
    desglose2Efectivo,
  ]);

  const desglose2Activo = desglose2Efectivo !== "ninguno";

  const seleccionDesglose2Valida = useMemo(() => {
    if (!desglose2Activo || !seleccionDesglose2 || !gruposGrafico2) return null;
    const ok = gruposGrafico2.some(
      (g) =>
        g.id === seleccionDesglose2.categoriaId &&
        g.hijos.some((h) => h.id === seleccionDesglose2.hijoId)
    );
    return ok ? seleccionDesglose2 : null;
  }, [desglose2Activo, seleccionDesglose2, gruposGrafico2]);

  const seleccionGrafico2Valida = useMemo(() => {
    if (!seleccionGrafico2) return null;
    if (desglose2Activo) {
      if (seleccionDesglose2Valida) return seleccionDesglose2Valida.categoria;
      return gruposGrafico2?.some((g) => g.etiqueta === seleccionGrafico2)
        ? seleccionGrafico2
        : null;
    }
    return barrasGrafico2.some((b) => b.etiqueta === seleccionGrafico2)
      ? seleccionGrafico2
      : null;
  }, [
    seleccionGrafico2,
    desglose2Activo,
    seleccionDesglose2Valida,
    gruposGrafico2,
    barrasGrafico2,
  ]);

  const filtrosGrafico2 = useMemo((): EstVtasFiltroDimension[] | null => {
    if (!seleccionGrafico2Valida) return null;
    if (seleccionDesglose2Valida && desglose2Efectivo !== "ninguno") {
      const out: EstVtasFiltroDimension[] = [];
      const fCat = filtroProductoDesdeDimension(
        dimension2Efectiva,
        seleccionDesglose2Valida.categoria
      );
      if (fCat) out.push(fCat);
      const fHijo = filtroProductoDesdeDimension(
        desglose2Efectivo,
        seleccionDesglose2Valida.hijoEtiqueta
      );
      if (fHijo) out.push(fHijo);
      return out.length > 0 ? out : null;
    }
    if (!esEstVtasEjeY(dimension2Efectiva)) return null;
    return [{ ejeY: dimension2Efectiva, etiqueta: seleccionGrafico2Valida }];
  }, [
    seleccionGrafico2Valida,
    seleccionDesglose2Valida,
    desglose2Efectivo,
    dimension2Efectiva,
  ]);

  const filtrosColumna3 = useMemo((): EstVtasFiltroDimension[] | null => {
    const todos = [...(filtrosDimensionG1 ?? []), ...(filtrosGrafico2 ?? [])];
    return todos.length > 0 ? todos : null;
  }, [filtrosDimensionG1, filtrosGrafico2]);

  const sucursalIdColumna3 = useMemo(() => {
    if (desglose2Activo && seleccionDesglose2Valida) {
      if (dimension2Efectiva === "sucursal") return seleccionDesglose2Valida.categoriaId;
      if (desglose2Efectivo === "sucursal") return seleccionDesglose2Valida.hijoId;
    } else if (
      desglose2Activo &&
      seleccionGrafico2Valida &&
      dimension2Efectiva === "sucursal"
    ) {
      const grupo = gruposGrafico2?.find(
        (g) => g.etiqueta === seleccionGrafico2Valida
      );
      if (grupo?.id) return grupo.id;
    } else if (dimension2Efectiva === "sucursal" && seleccionGrafico2Valida) {
      const barra = barrasGrafico2.find(
        (b) => b.etiqueta === seleccionGrafico2Valida
      );
      if (barra?.id) return barra.id;
    }
    return sucursalIdEfectiva;
  }, [
    desglose2Activo,
    seleccionDesglose2Valida,
    dimension2Efectiva,
    desglose2Efectivo,
    seleccionGrafico2Valida,
    gruposGrafico2,
    barrasGrafico2,
    sucursalIdEfectiva,
  ]);

  const topProductos = useMemo(() => {
    if (mideMcPct) {
      return agregarTopProductosMcPct({
        productosFiltrados: filasProyectadas,
        ventas: ventasGrafico,
        sucursalId: sucursalIdColumna3,
        anios: esProyeccion ? filtAnios : aniosGrafico,
        meses: esProyeccion ? filtMeses : mesesGrafico,
        filtros: filtrosColumna3,
        topN: 10,
      });
    }
    return agregarTopProductos({
      productosFiltrados: filasProyectadas,
      ventas: ventasGrafico,
      sucursalId: sucursalIdColumna3,
      anios: esProyeccion ? filtAnios : aniosGrafico,
      meses: esProyeccion ? filtMeses : mesesGrafico,
      modoUnidad,
      filtros: filtrosColumna3,
      topN: 10,
    });
  }, [
    mideMcPct,
    esProyeccion,
    filasProyectadas,
    ventasGrafico,
    sucursalIdColumna3,
    aniosGrafico,
    mesesGrafico,
    filtAnios,
    filtMeses,
    modoUnidad,
    filtrosColumna3,
  ]);

  const seleccionProductoTopValida =
    seleccionProductoTop &&
    topProductos.filas.some((b) => b.codTienda === seleccionProductoTop)
      ? seleccionProductoTop
      : null;

  const periodoTiempo = useMemo(() => {
    if (esProyeccion) {
      const anioVista = filtAnios.length === 1 ? filtAnios[0]! : null;
      if (tiempoSigueFiltros) {
        return {
          anios: filtAnios,
          meses: filtMeses,
          mesMarca: filtMeses.length === 1 ? filtMeses[0]! : null,
        };
      }
      if (ejeTiempo === "meses") {
        return {
          anios: anioVista != null ? [anioVista] : filtAnios,
          meses: [] as number[],
          mesMarca: anioVista === anioActual ? mesActual : null,
        };
      }
      const mesesDia =
        anioVista === anioActual || anioVista == null
          ? [mesActual]
          : filtMeses;
      return {
        anios: anioVista != null ? [anioVista] : filtAnios,
        meses: mesesDia.length > 0 ? mesesDia : [mesActual],
        mesMarca: null,
      };
    }
    return tiempoSigueFiltros
      ? {
          anios: aniosGrafico,
          meses: mesesGrafico,
          mesMarca: filtMeses.length === 1 ? filtMeses[0]! : null,
        }
      : ejeTiempo === "meses"
        ? { anios: [anioActual], meses: [] as number[], mesMarca: mesActual }
        : { anios: [anioActual], meses: [mesActual], mesMarca: null };
  }, [esProyeccion, tiempoSigueFiltros, filtAnios, aniosGrafico, mesesGrafico, filtMeses, ejeTiempo, anioActual, mesActual]);

  const barrasTiempo = useMemo(() => {
    const desglose = desgloseTiempo !== "ninguno" ? desgloseTiempo : null;
    const base = {
      productosFiltrados: filasParaGraficos,
      sucursalId: sucursalIdColumna3,
      modoUnidad,
      anios: periodoTiempo.anios,
      meses: periodoTiempo.meses,
      filtros: filtrosColumna3,
      codTienda: seleccionProductoTopValida,
      eje: ejeTiempo,
      mesMarca: periodoTiempo.mesMarca,
      desglose,
      sucursales,
    };
    if (!esProyeccion) {
      return agregarUnidadesPorEjeTiempo({ ...base, ventas: ventasGrafico });
    }
    if (mideMcPct) {
      if (ejeTiempo === "meses") {
        const aniosEje = new Set(periodosEjeProyeccion.map((periodo) => periodo.anio));
        const ejeMes = {
          productosFiltrados: filasParaGraficos,
          sucursalId: sucursalIdColumna3,
          periodos: periodosEjeProyeccion,
          filtros: filtrosColumna3,
          codTienda: seleccionProductoTopValida,
          desglose,
          sucursales,
          conAnioEnEtiqueta: aniosEje.size > 1,
        };
        const historico = agregarMcPesosPorMesAnio({
          ...ejeMes,
          ventas: ventas.filter((venta) => ventaHastaHoyProyeccion(venta, hoyProyeccion)),
        });
        const proyectado = agregarMcPesosPorMesAnio({
          ...ejeMes,
          productosFiltrados: filasProyectadas,
          ventas: ventasGraficoVentana.filter(
            (venta) => !ventaHastaHoyProyeccion(venta, hoyProyeccion)
          ),
        });
        return combinarMcPctHistoricoProyectado(historico, proyectado);
      }
      const baseMc = {
        productosFiltrados: filasParaGraficos,
        sucursalId: sucursalIdColumna3,
        anios: periodoTiempo.anios,
        meses: periodoTiempo.meses,
        filtros: filtrosColumna3,
        codTienda: seleccionProductoTopValida,
        eje: ejeTiempo,
        mesMarca: periodoTiempo.mesMarca,
        desglose,
        sucursales,
      };
      const historico = agregarMcPesosPorEjeTiempo({
        ...baseMc,
        ventas: ventas.filter((venta) => ventaHastaHoyProyeccion(venta, hoyProyeccion)),
      });
      const proyectado = agregarMcPesosPorEjeTiempo({
        ...baseMc,
        productosFiltrados: filasProyectadas,
        ventas: ventasGrafico.filter((venta) => !ventaHastaHoyProyeccion(venta, hoyProyeccion)),
      });
      return combinarMcPctHistoricoProyectado(historico, proyectado);
    }
    if (ejeTiempo === "meses") {
      const aniosEje = new Set(periodosEjeProyeccion.map((periodo) => periodo.anio));
      const ejeMes = {
        productosFiltrados: filasParaGraficos,
        sucursalId: sucursalIdColumna3,
        modoUnidad,
        periodos: periodosEjeProyeccion,
        filtros: filtrosColumna3,
        codTienda: seleccionProductoTopValida,
        desglose,
        sucursales,
        conAnioEnEtiqueta: aniosEje.size > 1,
      };
      const historico = agregarUnidadesPorMesAnio({
        ...ejeMes,
        ventas: ventas.filter((venta) => ventaHastaHoyProyeccion(venta, hoyProyeccion)),
      });
      const proyectado = agregarUnidadesPorMesAnio({
        ...ejeMes,
        productosFiltrados: filasProyectadas,
        ventas: ventasGraficoVentana.filter(
          (venta) => !ventaHastaHoyProyeccion(venta, hoyProyeccion)
        ),
      });
      return combinarBarrasHistoricoProyectado(historico, proyectado);
    }
    const historico = agregarUnidadesPorEjeTiempo({
      ...base,
      ventas: ventas.filter((venta) => ventaHastaHoyProyeccion(venta, hoyProyeccion)),
    });
    const proyectado = agregarUnidadesPorEjeTiempo({
      ...base,
      productosFiltrados: filasProyectadas,
      ventas: ventasGrafico.filter((venta) => !ventaHastaHoyProyeccion(venta, hoyProyeccion)),
    });
    return combinarBarrasHistoricoProyectado(historico, proyectado);
  }, [
    esProyeccion,
    mideMcPct,
    filasParaGraficos,
    filasProyectadas,
    ventas,
    ventasGrafico,
    ventasGraficoVentana,
    periodosEjeProyeccion,
    hoyProyeccion,
    sucursalIdColumna3,
    modoUnidad,
    periodoTiempo,
    filtrosColumna3,
    seleccionProductoTopValida,
    ejeTiempo,
    desgloseTiempo,
    sucursales,
  ]);

  function handleDimension1Change(dim: EstVtasDimensionGrafico) {
    setDimension1(dim);
    if (desglose1 === dim) {
      setDesglose1("ninguno");
    }
    setSeleccionGrafico1(null);
    setSeleccionDesglose1(null);
    setSeleccionGrafico2(null);
    setSeleccionDesglose2(null);
    setSeleccionProductoTop(null);
  }

  function handleDesglose1Change(desglose: EstVtasDesglose) {
    // Opciones de UI ya excluyen la dimensión activa; defensivo si coinciden.
    setDesglose1(
      desglose !== "ninguno" && desglose === dimension1 ? "ninguno" : desglose
    );
    setSeleccionGrafico1(null);
    setSeleccionDesglose1(null);
    setSeleccionGrafico2(null);
    setSeleccionDesglose2(null);
    setSeleccionProductoTop(null);
  }

  function handleSeleccionarGrafico1(etiqueta: string | null) {
    setSeleccionGrafico1(etiqueta);
    setSeleccionDesglose1(null);
    setSeleccionGrafico2(null);
    setSeleccionDesglose2(null);
    setSeleccionProductoTop(null);
  }

  function handleSeleccionarDesglose1(sel: EstVtasSeleccionDesglose | null) {
    setSeleccionDesglose1(sel);
    setSeleccionGrafico1(sel?.categoria ?? null);
    setSeleccionGrafico2(null);
    setSeleccionDesglose2(null);
    setSeleccionProductoTop(null);
  }

  function handleDimension2Change(dim: EstVtasDimensionGrafico) {
    setDimension2(dim);
    if (desglose2 === dim) setDesglose2("ninguno");
    setSeleccionGrafico2(null);
    setSeleccionDesglose2(null);
    setSeleccionProductoTop(null);
  }

  function handleDesglose2Change(desglose: EstVtasDesglose) {
    setDesglose2(
      desglose !== "ninguno" && desglose === dimension2Efectiva
        ? "ninguno"
        : desglose
    );
    setSeleccionGrafico2(null);
    setSeleccionDesglose2(null);
    setSeleccionProductoTop(null);
  }

  function handleSeleccionarGrafico2(etiqueta: string | null) {
    setSeleccionGrafico2(etiqueta);
    setSeleccionDesglose2(null);
    setSeleccionProductoTop(null);
  }

  function handleSeleccionarDesglose2(sel: EstVtasSeleccionDesglose | null) {
    setSeleccionDesglose2(sel);
    setSeleccionGrafico2(sel?.categoria ?? null);
    setSeleccionProductoTop(null);
  }

  function limpiarFiltros() {
    setFiltMarca([]);
    setFiltLinea([]);
    setFiltRubro([]);
    setFiltSubRubro([]);
    setFiltColor([]);
    setFiltTerminacion([]);
    setFiltPresentacion([]);
    setFiltSucursalId(FILTRO_TODOS);
    setFiltAnios([periodoDefault.anio]);
    setFiltMeses([periodoDefault.mes]);
    setFiltUnidad("unidad");
    setQ("");
    setQDebounced("");
  }

  const botonCambiarGrafico = (
    <Button
      type="button"
      variant="outline"
      className="est-vtas-cambiar-grafico"
      aria-label={
        graficoColumna3 === "mes"
          ? "Ver Top 10 productos"
          : "Ver unidades vendidas por mes"
      }
      onClick={() =>
        setGraficoColumna3((actual) => (actual === "mes" ? "top" : "mes"))
      }
    >
      {graficoColumna3 === "mes" ? "Top 10" : "Por mes"}
    </Button>
  );

  const botonFiltroTiempo = (
    <EstVtasFiltroTiempoSelect activo={tiempoSigueFiltros} onChange={setTiempoSigueFiltros} />
  );
  const mensajeSinPesos = mideMc
    ? "No hay M.C. para la base."
    : "No hay ingresos para la base.";
  const graficoPesos = mideMcPct
    ? {
        titulo: "M.C. %",
        leyenda: "M.C. %",
        etiquetaSerie: "M.C. %",
        mensajeSinCargadas: mensajeSinPesos,
        formatearValor: fmtPctMcProyeccion,
        padLeft: 44,
      }
    : mideMcPesos
      ? {
          titulo: "M.C.",
          leyenda: "M.C.",
          etiquetaSerie: "M.C.",
          mensajeSinCargadas: mensajeSinPesos,
          formatearValor: fmtIngresosEstadistica,
          padLeft: 52,
        }
      : mideIngresos
        ? {
            titulo: "Ingresos",
            leyenda: "Ingresos",
            etiquetaSerie: "Ingresos",
            mensajeSinCargadas: mensajeSinPesos,
            formatearValor: fmtIngresosEstadistica,
            padLeft: 52,
          }
        : {};

  return (
    <ClassicFilteredTableLayout
      title={esProyeccion ? "ESTADÍSTICAS" : "ESTADÍSTICAS PRODUCTOS"}
      subtitle={esProyeccion ? "Vtas & Proyecciones" : "Vtas por Prod."}
      contentWidth="full"
      actions={
        esProyeccion ? (
          <ToolbarActionButton
            label="Gestionar Días Feriados"
            icon={<CalendarDays />}
            onClick={() => setFeriadosOpen(true)}
          />
        ) : undefined
      }
      filters={
        <div className="filtros-doble-bloque-compacto">
          <FilterBar className="filtros-contenedor-tienda bg-card">
            <FilterRowSelection className="w-full min-w-0">
              <FilaFiltrosDesplegables>
                <FiltroIndividualContainer
                  className={FILTER_SELECT_WRAPPER_CLASS}
                  activo={filtUnidad !== "unidad"}
                  onLimpiar={() => setFiltUnidad("unidad")}
                >
                  <Select
                    value={filtUnidad}
                    onValueChange={(v) => {
                      if (v === "unidad" || v === "suma") {
                        setFiltUnidad(v);
                        return;
                      }
                      if (esProyeccion && (v === "ingresos" || v === "mc" || v === "mcPesos")) {
                        setFiltUnidad(v);
                      }
                    }}
                  >
                    <SelectTrigger
                      className="input-filtro-unificado"
                      aria-label="Tipo"
                    >
                      <SelectValue placeholder="TIPO" />
                    </SelectTrigger>
                    <SelectContent
                      position="popper"
                      side="bottom"
                      align="start"
                      className="select-content-filtro"
                    >
                      <SelectItem value="unidad">UNIDADES</SelectItem>
                      <SelectItem value="suma">LITROS</SelectItem>
                      {esProyeccion ? (
                        <>
                          <SelectItem value="ingresos">INGRESOS</SelectItem>
                          <SelectItem value="mc">M.C. EN %</SelectItem>
                          <SelectItem value="mcPesos">M.C. EN $</SelectItem>
                        </>
                      ) : null}
                    </SelectContent>
                  </Select>
                </FiltroIndividualContainer>

                <FiltroIndividualContainer
                  className={FILTER_SELECT_WRAPPER_CLASS}
                  activo={filtSucursalId !== FILTRO_TODOS}
                  onLimpiar={() => setFiltSucursalId(FILTRO_TODOS)}
                >
                  <Select value={filtSucursalId} onValueChange={setFiltSucursalId}>
                    <SelectTrigger
                      className="input-filtro-unificado"
                      aria-label="Sucursal"
                    >
                      <SelectValue placeholder="SUCURSAL" />
                    </SelectTrigger>
                    <SelectContent
                      position="popper"
                      side="bottom"
                      align="start"
                      className="select-content-filtro max-h-60"
                    >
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
                  activo={mesesFiltroActivo}
                  onLimpiar={() => setFiltMeses([periodoDefault.mes])}
                >
                  <div className="relative" ref={mesesMultiRef}>
                    <button
                      type="button"
                      onClick={() => {
                        setAniosOpen(false);
                        setAniosQuery("");
                        setMesesOpen((o) => {
                          const next = !o;
                          if (!next) setMesesQuery("");
                          return next;
                        });
                      }}
                      className={cn(
                        SELECT_TRIGGER_FILTER_CLASS,
                        "flex w-full items-center justify-between gap-2 text-left font-semibold"
                      )}
                      aria-expanded={mesesOpen}
                      aria-haspopup="listbox"
                      aria-label={esProyeccion ? "Mes a proyectar (selección múltiple)" : "Mes (selección múltiple)"}
                    >
                      <span className="truncate">{labelMeses}</span>
                      <ChevronDown
                        className="h-4 w-4 shrink-0 opacity-50"
                        aria-hidden
                      />
                    </button>
                    {mesesOpen ? (
                      <div
                        className="absolute top-full left-0 z-50 mt-1 flex max-h-72 min-w-full flex-col overflow-hidden rounded-md border border-border bg-popover shadow-md"
                        role="listbox"
                        aria-multiselectable="true"
                      >
                        <div className="shrink-0 border-b border-border p-1">
                          <SelectSearchInput
                            value={mesesQuery}
                            onValueChange={setMesesQuery}
                            autoFocus
                          />
                        </div>
                        <div className="min-h-0 flex-1 overflow-y-auto p-1">
                          {mesesFiltrados.length === 0 ? (
                            <p className="px-2 py-1.5 text-sm text-muted-foreground" role="status">
                              SIN RESULTADOS
                            </p>
                          ) : (
                            mesesFiltrados.map((m) => {
                              const selected = filtMeses.includes(m.valor);
                              return (
                                <label
                                  key={m.valor}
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
                                    onChange={() => toggleMes(m.valor)}
                                    className="h-4 w-4 shrink-0 cursor-pointer accent-primary"
                                    aria-label={m.etiqueta}
                                  />
                                  <span>{m.etiqueta}</span>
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
                  activo={aniosFiltroActivo}
                  onLimpiar={() => setFiltAnios([periodoDefault.anio])}
                >
                  <div className="relative" ref={aniosMultiRef}>
                    <button
                      type="button"
                      onClick={() => {
                        setMesesOpen(false);
                        setMesesQuery("");
                        setAniosOpen((o) => {
                          const next = !o;
                          if (!next) setAniosQuery("");
                          return next;
                        });
                      }}
                      className={cn(
                        SELECT_TRIGGER_FILTER_CLASS,
                        "flex w-full items-center justify-between gap-2 text-left font-semibold"
                      )}
                      aria-expanded={aniosOpen}
                      aria-haspopup="listbox"
                      aria-label={esProyeccion ? "Año a proyectar (selección múltiple)" : "Año (selección múltiple)"}
                    >
                      <span className="truncate">{labelAnios}</span>
                      <ChevronDown
                        className="h-4 w-4 shrink-0 opacity-50"
                        aria-hidden
                      />
                    </button>
                    {aniosOpen ? (
                      <div
                        className="absolute top-full left-0 z-50 mt-1 flex max-h-72 min-w-full flex-col overflow-hidden rounded-md border border-border bg-popover shadow-md"
                        role="listbox"
                        aria-multiselectable="true"
                      >
                        <div className="shrink-0 border-b border-border p-1">
                          <SelectSearchInput
                            value={aniosQuery}
                            onValueChange={setAniosQuery}
                            autoFocus
                          />
                        </div>
                        <div className="min-h-0 flex-1 overflow-y-auto p-1">
                          {aniosFiltrados.length === 0 ? (
                            <p className="px-2 py-1.5 text-sm text-muted-foreground" role="status">
                              SIN RESULTADOS
                            </p>
                          ) : (
                            aniosFiltrados.map((a) => {
                              const selected = filtAnios.includes(a);
                              const conDatos = [...periodosConVentas].some((k) =>
                                k.startsWith(`${a}-`)
                              );
                              return (
                                <label
                                  key={a}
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
                                    onChange={() => toggleAnio(a)}
                                    className="h-4 w-4 shrink-0 cursor-pointer accent-primary"
                                    aria-label={String(a)}
                                  />
                                  <span>
                                    {esProyeccion || conDatos ? a : `${a} (SIN DATOS)`}
                                  </span>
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

          <FilterBar className="filtros-contenedor-tienda bg-card">
            <FilterRowSelection className="w-full min-w-0">
              <FilaFiltrosDesplegables columnas={7}>
                <FiltroIndividualContainer
                  className={cn(FILTER_SELECT_WRAPPER_CLASS, "relative")}
                  activo={filtRubro.length > 0}
                  onLimpiar={() => {
                    setFiltRubro([]);
                    setFiltSubRubro([]);
                  }}
                >
                  <FiltroMultiSelect
                    opciones={rubros}
                    selected={filtRubro}
                    onChange={handleRubroChange}
                    placeholder="RUBRO"
                    ariaLabel="Rubro"
                  />
                </FiltroIndividualContainer>

                <FiltroIndividualContainer
                  className={cn(FILTER_SELECT_WRAPPER_CLASS, "relative")}
                  activo={filtSubRubro.length > 0}
                  onLimpiar={() => setFiltSubRubro([])}
                >
                  <FiltroMultiSelect
                    opciones={subRubros}
                    selected={filtSubRubro}
                    onChange={setFiltSubRubro}
                    placeholder="SUB RUBRO"
                    ariaLabel="Sub Rubro"
                  />
                </FiltroIndividualContainer>

                <FiltroIndividualContainer
                  className={cn(FILTER_SELECT_WRAPPER_CLASS, "relative")}
                  activo={filtMarca.length > 0}
                  onLimpiar={() => {
                    setFiltMarca([]);
                    setFiltLinea([]);
                  }}
                >
                  <FiltroMultiSelect
                    opciones={marcas}
                    selected={filtMarca}
                    onChange={handleMarcaChange}
                    placeholder="MARCA"
                    ariaLabel="Marca"
                  />
                </FiltroIndividualContainer>

                <FiltroIndividualContainer
                  className={cn(FILTER_SELECT_WRAPPER_CLASS, "relative")}
                  activo={filtLinea.length > 0}
                  onLimpiar={() => setFiltLinea([])}
                >
                  <FiltroMultiSelect
                    opciones={lineas}
                    extras={EXTRA_SIN_LINEA}
                    selected={filtLinea}
                    onChange={setFiltLinea}
                    placeholder="LINEA"
                    ariaLabel="Linea"
                  />
                </FiltroIndividualContainer>

                <FiltroIndividualContainer
                  className={cn(FILTER_SELECT_WRAPPER_CLASS, "relative")}
                  activo={filtPresentacion.length > 0}
                  onLimpiar={() => setFiltPresentacion([])}
                >
                  <FiltroMultiSelect
                    opciones={presentacionOpciones}
                    extras={EXTRA_SIN_PRESENTACION}
                    selected={filtPresentacion}
                    onChange={setFiltPresentacion}
                    placeholder="PRESENTACION"
                    ariaLabel="Presentacion"
                  />
                </FiltroIndividualContainer>

                <FiltroIndividualContainer
                  className={cn(FILTER_SELECT_WRAPPER_CLASS, "relative")}
                  activo={filtColor.length > 0}
                  onLimpiar={() => setFiltColor([])}
                >
                  <FiltroMultiSelect
                    opciones={colores}
                    extras={EXTRA_SIN_COLOR}
                    selected={filtColor}
                    onChange={setFiltColor}
                    placeholder="COLOR"
                    ariaLabel="Color"
                  />
                </FiltroIndividualContainer>

                <FiltroIndividualContainer
                  className={cn(FILTER_SELECT_WRAPPER_CLASS, "relative")}
                  activo={filtTerminacion.length > 0}
                  onLimpiar={() => setFiltTerminacion([])}
                >
                  <FiltroMultiSelect
                    opciones={terminacionesOpciones}
                    extras={EXTRA_SIN_TERMINACION}
                    selected={filtTerminacion}
                    onChange={setFiltTerminacion}
                    placeholder="TERMINACION"
                    ariaLabel="Terminacion"
                  />
                </FiltroIndividualContainer>
              </FilaFiltrosDesplegables>
            </FilterRowSelection>

            <div className="flex items-center gap-3">
              <FilterRowSearch className="flex-1">
                <FiltroBusquedaInput
                  id="filtro-est-vtas-descripcion"
                  placeholder="BUSCAR POR DESCRIPCIÓN..."
                  value={q}
                  onChange={(value) => {
                    handleQChange(value);
                  }}
                  isDebouncing={isDebouncing}
                  inputRef={inputRef}
                />
              </FilterRowSearch>
              <LimpiarFiltrosButton onClick={limpiarFiltros} />
            </div>
          </FilterBar>
        </div>
      }
    >
      {tipoEnConstruccion ? (
        <section
          className="flex min-h-0 flex-1 items-center justify-center rounded-lg border border-border bg-card p-4 shadow-sm"
          aria-label={etiquetaEstVtasTipoEnConstruccion(filtUnidad)}
        >
          <p className="text-sm font-semibold tracking-wide text-muted-foreground uppercase">
            {etiquetaEstVtasTipoEnConstruccion(filtUnidad)} · En construcción
          </p>
        </section>
      ) : (
      <div className="relative flex min-h-0 flex-1 gap-4 overflow-hidden">
        <EstVtasGraficoVarianteBarras
          barras={barrasCategoria1}
          grupos={gruposGrafico1}
          dimension={dimension1}
          onDimensionChange={handleDimension1Change}
          desglose={desglose1}
          onDesgloseChange={handleDesglose1Change}
          seleccionada={seleccionCategoria1Valida}
          onSeleccionar={handleSeleccionarGrafico1}
          seleccionDesglose={seleccionDesgloseValida}
          onSeleccionarDesglose={
            desgloseActivo ? handleSeleccionarDesglose1 : undefined
          }
          sinVentasCargadas={ventasGrafico.length === 0}
          enPesos={mideIngresos || mideMcPesos}
          enPorcentaje={mideMcPct}
          mensajeSinCargadas={midePesos ? mensajeSinPesos : undefined}
          ariaLabelDimension="Dimensión del eje Y — gráfico 1"
          ariaLabelDesglose="Desglose del gráfico 1"
          className="h-full max-h-full min-w-0 flex-1 self-start"
        />
        <EstVtasGraficoVarianteBarras
          barras={barrasGrafico2}
          grupos={gruposGrafico2}
          dimension={dimension2Efectiva}
          onDimensionChange={handleDimension2Change}
          desglose={desglose2Efectivo}
          onDesgloseChange={
            universoGrafico1 ? handleDesglose2Change : undefined
          }
          excluirDimensiones={dimensionesOcupadasGrafico1}
          seleccionada={seleccionGrafico2Valida}
          onSeleccionar={
            universoGrafico1 ? handleSeleccionarGrafico2 : undefined
          }
          seleccionDesglose={seleccionDesglose2Valida}
          onSeleccionarDesglose={
            universoGrafico1 && desglose2Activo
              ? handleSeleccionarDesglose2
              : undefined
          }
          vacioPorDependencia={
            universoGrafico1 ? null : "Elegí una barra en el gráfico 1."
          }
          sinVentasCargadas={ventasGrafico.length === 0}
          enPesos={mideIngresos || mideMcPesos}
          enPorcentaje={mideMcPct}
          mensajeSinCargadas={midePesos ? mensajeSinPesos : undefined}
          ariaLabelDimension="Dimensión del eje Y — gráfico 2"
          ariaLabelDesglose="Desglose del gráfico 2"
          className="h-full max-h-full min-w-0 flex-1 self-start"
        />
        <div className="relative flex h-full max-h-full min-w-0 flex-1 self-start">
          {graficoColumna3 === "mes" ? (
            <EstVtasGraficoBarrasMensual
              puntos={[]}
              barras={barrasTiempo}
              anio={
                esProyeccion
                  ? periodosEjeProyeccion.length > 0 &&
                    periodosEjeProyeccion.every(
                      (periodo) => periodo.anio === periodosEjeProyeccion[0]!.anio
                    )
                    ? periodosEjeProyeccion[0]!.anio
                    : null
                  : tiempoSigueFiltros
                    ? filtAnios.length === 1
                      ? filtAnios[0]!
                      : null
                    : anioActual
              }
              sinVentasCargadas={
                esProyeccion
                  ? ventas.length === 0 && ventasGrafico.length === 0
                  : ventasGrafico.length === 0
              }
              {...graficoPesos}
              ejes={EJES_TIEMPO_VTAS}
              ejeId={ejeTiempo}
              onEjeChange={(id) => {
                const eje = EJES_TIEMPO_VTAS.find((item) => item.id === id);
                if (eje) setEjeTiempo(eje.id);
              }}
              desgloses={opcionesDesgloseTiempoEstVtas().map((opcion) => ({
                id: opcion.value,
                etiqueta: opcion.label,
              }))}
              desgloseId={desgloseTiempo}
              onDesgloseChange={(id) => {
                if (id === "ninguno") {
                  setDesgloseTiempo("ninguno");
                  return;
                }
                if (opcionesDesgloseTiempoEstVtas().some((opcion) => opcion.value === id)) {
                  setDesgloseTiempo(id as EstVtasDesglose);
                }
              }}
              onExpandir={() => setTiempoExpandido((actual) => !actual)}
              expandido={false}
              accionTitulo={botonCambiarGrafico}
              accionDerecha={botonFiltroTiempo}
              className="h-full max-h-full w-full min-w-0"
            />
          ) : (
            <EstVtasGraficoTopProductos
              filas={topProductos.filas}
              totalFiltrado={topProductos.totalUnidades}
              seleccionadoCod={seleccionProductoTopValida}
              onSeleccionar={setSeleccionProductoTop}
              sinVentasCargadas={ventasGrafico.length === 0}
              enPesos={mideIngresos || mideMcPesos}
              enPorcentaje={mideMcPct}
              mensajeSinCargadas={midePesos ? mensajeSinPesos : undefined}
              accionTitulo={botonCambiarGrafico}
              className="h-full max-h-full w-full min-w-0"
            />
          )}
        </div>
        {tiempoExpandido && graficoColumna3 === "mes" ? (
          <div className="absolute inset-0 z-20 flex bg-background">
            <EstVtasGraficoBarrasMensual
              puntos={[]}
              barras={barrasTiempo}
              anio={
                esProyeccion
                  ? periodosEjeProyeccion.length > 0 &&
                    periodosEjeProyeccion.every(
                      (periodo) => periodo.anio === periodosEjeProyeccion[0]!.anio
                    )
                    ? periodosEjeProyeccion[0]!.anio
                    : null
                  : tiempoSigueFiltros
                    ? filtAnios.length === 1
                      ? filtAnios[0]!
                      : null
                    : anioActual
              }
              sinVentasCargadas={
                esProyeccion
                  ? ventas.length === 0 && ventasGrafico.length === 0
                  : ventasGrafico.length === 0
              }
              {...graficoPesos}
              ejes={EJES_TIEMPO_VTAS}
              ejeId={ejeTiempo}
              onEjeChange={(id) => {
                const eje = EJES_TIEMPO_VTAS.find((item) => item.id === id);
                if (eje) setEjeTiempo(eje.id);
              }}
              desgloses={opcionesDesgloseTiempoEstVtas().map((opcion) => ({
                id: opcion.value,
                etiqueta: opcion.label,
              }))}
              desgloseId={desgloseTiempo}
              onDesgloseChange={(id) => {
                if (id === "ninguno") {
                  setDesgloseTiempo("ninguno");
                  return;
                }
                if (opcionesDesgloseTiempoEstVtas().some((opcion) => opcion.value === id)) {
                  setDesgloseTiempo(id as EstVtasDesglose);
                }
              }}
              onExpandir={() => setTiempoExpandido(false)}
              expandido
              accionDerecha={botonFiltroTiempo}
              className="h-full min-h-0 w-full flex-1"
            />
          </div>
        ) : null}
      </div>
      )}
      {esProyeccion ? (
        <GestionarDiasFeriadosProyeccionModal
          open={feriadosOpen}
          onOpenChange={setFeriadosOpen}
          itemsIniciales={feriados}
          esEditor={esEditor}
          onFeriadosChanged={setFeriados}
        />
      ) : null}
    </ClassicFilteredTableLayout>
  );
}
