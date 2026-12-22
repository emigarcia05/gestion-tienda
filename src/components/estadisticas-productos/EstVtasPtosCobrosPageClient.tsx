"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, Tags } from "lucide-react";
import { toast } from "sonner";
import FilterBar, {
  FILTER_SELECT_WRAPPER_CLASS,
  FilaFiltrosDesplegables,
  FiltroIndividualContainer,
  FilterRowSelection,
  SELECT_TRIGGER_FILTER_CLASS,
} from "@/components/FilterBar";
import EstVtasGraficoBarrasMensual from "@/components/estadisticas-productos/EstVtasGraficoBarrasMensual";
import EstVtasPtosCobrosGrafico from "@/components/estadisticas-productos/EstVtasPtosCobrosGrafico";
import GestionarCatMontoVtasModal from "@/components/estadisticas-productos/GestionarCatMontoVtasModal";
import ClassicFilteredTableLayout from "@/components/shared/ClassicFilteredTableLayout";
import FiltroMultiSelect, { type FiltroMultiSelectOpcion } from "@/components/shared/FiltroMultiSelect";
import SelectSearchInput from "@/components/shared/SelectSearchInput";
import ToolbarActionButton from "@/components/shared/ToolbarActionButton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import EstVtasFiltroTiempoSelect from "@/components/estadisticas-productos/EstVtasFiltroTiempoSelect";
import type { SucursalEstOption } from "@/lib/estPorProdTypes";
import {
  etiquetaMesCortoEstPorProd,
  etiquetaMesEstPorProd,
  listarPeriodosCargaEstPorProd,
} from "@/lib/estPorProdPeriodo";
import { fmtCx } from "@/lib/balCxMercVend";
import { fmtMillonesGraficoTiempo } from "@/lib/format";
import { fmtNumero } from "@/lib/format";
import {
  agruparCeldasPorDesglose,
  agruparCeldasPorEjeTiempo,
  agruparCeldasVtasPtos,
  celdaCoincideDimension,
  dimensionLibreVtasPtos,
  EJES_TIEMPO_VTAS,
  filtrarCeldasVtasPtos,
  FORMA_PAGO_SIN_PAGO_ETIQUETA,
  FORMA_PAGO_SIN_PAGO_ID,
  opcionesDesgloseTiempoVtasPtos,
  type CeldaVtasPtosCobros,
  type DesgloseVtasPtos,
  type DimensionVtasPtos,
  type EjeTiempoVtas,
  type SeleccionDesgloseVtasPtos,
} from "@/lib/estVtasIva";
import { pruneSelected } from "@/lib/estFiltrosMulti";
import { nombreDesdeLimitesCatMonto, type EstVtasMontoCatItem } from "@/lib/estVtasMontoCat";
import { filterItemsBySelectSearch } from "@/lib/selectSearch";
import { cn } from "@/lib/utils";

const FILTRO_TODOS = "none";

const MESES_CALENDARIO: { valor: number; etiqueta: string }[] = Array.from({ length: 12 }, (_, i) => {
  const valor = i + 1;
  return { valor, etiqueta: etiquetaMesEstPorProd(valor).toLocaleUpperCase("es-AR") };
});

const OPCIONES_IVA: readonly FiltroMultiSelectOpcion[] = [
  { value: "si", label: "SI" },
  { value: "no", label: "NO" },
];

interface Props {
  celdas: CeldaVtasPtosCobros[];
  sucursales: SucursalEstOption[];
  categoriasMonto: EstVtasMontoCatItem[];
  esEditor: boolean;
  mesActual: number;
  anioActual: number;
}

function opcionesDistintas(
  celdas: readonly CeldaVtasPtosCobros[],
  idDe: (celda: CeldaVtasPtosCobros) => string,
  etiquetaDe: (celda: CeldaVtasPtosCobros) => string
): FiltroMultiSelectOpcion[] {
  const porId = new Map<string, string>();
  for (const celda of celdas) {
    const id = idDe(celda);
    if (!porId.has(id)) porId.set(id, etiquetaDe(celda));
  }
  return [...porId.entries()]
    .map(([value, label]) => ({ value, label }))
    .sort((a, b) => a.label.localeCompare(b.label, "es", { sensitivity: "base" }));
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

export default function EstVtasPtosCobrosPageClient({
  celdas,
  sucursales,
  categoriasMonto,
  esEditor,
  mesActual,
  anioActual,
}: Props) {
  const [medida, setMedida] = useState<"pesos" | "comprobantes">("pesos");
  const [filtSucursalId, setFiltSucursalId] = useState(FILTRO_TODOS);
  const [filtAnios, setFiltAnios] = useState<number[]>([anioActual]);
  const [filtMeses, setFiltMeses] = useState<number[]>([mesActual]);
  const [filtFormaPagoHabilitada, setFiltFormaPagoHabilitada] = useState<"si" | "no">("si");
  const [filtFormaPago, setFiltFormaPago] = useState<string[]>([]);
  const [filtCuota, setFiltCuota] = useState<string[]>([]);
  const [filtIva, setFiltIva] = useState<string[]>([]);
  const [filtMonto, setFiltMonto] = useState<string[]>([]);
  const [categorias, setCategorias] = useState(categoriasMonto);
  const [gestionarMontoOpen, setGestionarMontoOpen] = useState(false);
  const [ejeTiempo, setEjeTiempo] = useState<EjeTiempoVtas>("meses");
  const [tiempoSigueFiltros, setTiempoSigueFiltros] = useState(false);
  const [desgloseTiempo, setDesgloseTiempo] = useState<DesgloseVtasPtos>("ninguno");
  const [tiempoExpandido, setTiempoExpandido] = useState(false);
  const [dimension1, setDimension1] = useState<DimensionVtasPtos>("iva");
  const [dimension2, setDimension2] = useState<DimensionVtasPtos>("ptoVta");
  const [desglose1, setDesglose1] = useState<DesgloseVtasPtos>("ninguno");
  const [desglose2, setDesglose2] = useState<DesgloseVtasPtos>("ninguno");
  const [seleccion1, setSeleccion1] = useState<string | null>(null);
  const [seleccionDesglose1, setSeleccionDesglose1] = useState<SeleccionDesgloseVtasPtos | null>(null);
  const [seleccion2, setSeleccion2] = useState<string | null>(null);
  const [seleccionDesglose2, setSeleccionDesglose2] = useState<SeleccionDesgloseVtasPtos | null>(null);
  const [aniosOpen, setAniosOpen] = useState(false);
  const [mesesOpen, setMesesOpen] = useState(false);
  const [aniosQuery, setAniosQuery] = useState("");
  const [mesesQuery, setMesesQuery] = useState("");
  const aniosMultiRef = useRef<HTMLDivElement>(null);
  const mesesMultiRef = useRef<HTMLDivElement>(null);

  const aniosConDatos = useMemo(() => {
    const set = new Set<number>();
    for (const celda of celdas) {
      if (celda.monto !== 0) set.add(celda.anio);
    }
    return set;
  }, [celdas]);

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

  useEffect(() => {
    setCategorias(categoriasMonto);
  }, [categoriasMonto]);

  const contarComprobantes = medida === "comprobantes";
  const formatearMedida = medida === "pesos" ? fmtCx : fmtNumero;
  const etiquetaMedida = medida === "pesos" ? "$" : "COMP";

  const celdasPeriodo = useMemo(
    () =>
      filtrarCeldasVtasPtos(celdas, {
        sucursalId: filtSucursalId === FILTRO_TODOS ? null : filtSucursalId,
        anios: filtAnios,
        meses: filtMeses,
        formaPagoHabilitada: filtFormaPagoHabilitada === "no" ? false : undefined,
      }),
    [celdas, filtSucursalId, filtAnios, filtMeses, filtFormaPagoHabilitada]
  );

  const opcionesFormaPago = useMemo(() => {
    const opciones = opcionesDistintas(
      celdasPeriodo,
      (celda) => celda.formaPagoId,
      (celda) => celda.formaPago
    );
    if (
      filtFormaPagoHabilitada !== "no" &&
      !opciones.some((opcion) => opcion.value === FORMA_PAGO_SIN_PAGO_ID)
    ) {
      opciones.push({
        value: FORMA_PAGO_SIN_PAGO_ID,
        label: FORMA_PAGO_SIN_PAGO_ETIQUETA,
      });
      opciones.sort((a, b) => a.label.localeCompare(b.label, "es", { sensitivity: "base" }));
    }
    return opciones;
  }, [celdasPeriodo, filtFormaPagoHabilitada]);
  const opcionesCuota = useMemo(
    () => opcionesDistintas(celdasPeriodo, (celda) => celda.cuotaId, (celda) => celda.cuota),
    [celdasPeriodo]
  );
  const opcionesMonto = useMemo(
    () =>
      categorias.map((cat) => ({
        value: cat.id,
        label: nombreDesdeLimitesCatMonto(cat.desde, cat.hasta),
      })),
    [categorias]
  );
  const formaPagoAplicada = useMemo(
    () => pruneSelected(filtFormaPago, opcionesFormaPago.map((opcion) => opcion.value)),
    [filtFormaPago, opcionesFormaPago]
  );
  const cuotaAplicada = useMemo(
    () => pruneSelected(filtCuota, opcionesCuota.map((opcion) => opcion.value)),
    [filtCuota, opcionesCuota]
  );
  const montoAplicado = useMemo(
    () => pruneSelected(filtMonto, opcionesMonto.map((opcion) => opcion.value)),
    [filtMonto, opcionesMonto]
  );
  const idUltimaCatMonto = useMemo(() => {
    if (categorias.length === 0) return null;
    const ordenadas = [...categorias].sort((a, b) => a.desde - b.desde || a.hasta - b.hasta);
    return ordenadas[ordenadas.length - 1]?.id ?? null;
  }, [categorias]);
  const rangosMonto = useMemo(
    () =>
      categorias
        .filter((cat) => montoAplicado.includes(cat.id))
        .map((cat) => ({
          desde: cat.desde,
          hasta: cat.hasta,
          incluyeHasta: cat.id === idUltimaCatMonto,
        })),
    [categorias, montoAplicado, idUltimaCatMonto]
  );

  const celdasFiltradas = useMemo(
    () =>
      filtrarCeldasVtasPtos(celdasPeriodo, {
        sucursalId: null,
        anios: [],
        meses: [],
        formaPagoIds: formaPagoAplicada,
        cuotaIds: cuotaAplicada,
        ivas: filtIva.filter((valor): valor is "si" | "no" => valor === "si" || valor === "no"),
        rangosMonto,
      }),
    [celdasPeriodo, formaPagoAplicada, cuotaAplicada, filtIva, rangosMonto]
  );

  const desglose1Efectivo: DesgloseVtasPtos = desglose1 === dimension1 ? "ninguno" : desglose1;
  const ocupadasGrafico1: DimensionVtasPtos[] =
    desglose1Efectivo === "ninguno" ? [dimension1] : [dimension1, desglose1Efectivo];
  const dimension2Efectiva = ocupadasGrafico1.includes(dimension2)
    ? dimensionLibreVtasPtos(ocupadasGrafico1)
    : dimension2;
  const desglose2Efectivo: DesgloseVtasPtos =
    desglose2 !== "ninguno" &&
    desglose2 !== dimension2Efectiva &&
    !ocupadasGrafico1.includes(desglose2)
      ? desglose2
      : "ninguno";

  const barras1 = useMemo(
    () => agruparCeldasVtasPtos(celdasFiltradas, dimension1, categorias, contarComprobantes),
    [celdasFiltradas, dimension1, categorias, contarComprobantes]
  );
  const grupos1 = useMemo(
    () =>
      desglose1Efectivo === "ninguno"
        ? null
        : agruparCeldasPorDesglose(
            celdasFiltradas,
            dimension1,
            desglose1Efectivo,
            categorias,
            contarComprobantes
          ),
    [celdasFiltradas, dimension1, desglose1Efectivo, categorias, contarComprobantes]
  );
  const seleccionValida =
    seleccion1 == null
      ? null
      : grupos1
        ? grupos1.some((grupo) => grupo.id === seleccion1)
          ? seleccion1
          : null
        : barras1.some((barra) => barra.id === seleccion1)
          ? seleccion1
          : null;
  const seleccionDesglose1Valida =
    grupos1 && seleccionDesglose1 && seleccionValida === seleccionDesglose1.categoriaId
      ? grupos1
          .find((grupo) => grupo.id === seleccionDesglose1.categoriaId)
          ?.hijos.some((hijo) => hijo.id === seleccionDesglose1.hijoId)
        ? seleccionDesglose1
        : null
      : null;
  const total1 = barras1.reduce((suma, barra) => suma + barra.monto, 0);
  const celdasGrafico2 = useMemo(() => {
    if (seleccionValida == null) return [];
    return celdasFiltradas.filter((celda) => {
      if (!celdaCoincideDimension(celda, dimension1, seleccionValida, categorias)) return false;
      if (seleccionDesglose1Valida && desglose1Efectivo !== "ninguno") {
        return celdaCoincideDimension(
          celda,
          desglose1Efectivo,
          seleccionDesglose1Valida.hijoId,
          categorias
        );
      }
      return true;
    });
  }, [
    celdasFiltradas,
    dimension1,
    seleccionValida,
    seleccionDesglose1Valida,
    desglose1Efectivo,
    categorias,
  ]);
  const barras2 = useMemo(
    () =>
      seleccionValida == null
        ? []
        : agruparCeldasVtasPtos(celdasGrafico2, dimension2Efectiva, categorias, contarComprobantes),
    [celdasGrafico2, dimension2Efectiva, seleccionValida, categorias, contarComprobantes]
  );
  const grupos2 = useMemo(
    () =>
      seleccionValida == null || desglose2Efectivo === "ninguno"
        ? null
        : agruparCeldasPorDesglose(
            celdasGrafico2,
            dimension2Efectiva,
            desglose2Efectivo,
            categorias,
            contarComprobantes
          ),
    [celdasGrafico2, dimension2Efectiva, desglose2Efectivo, seleccionValida, categorias, contarComprobantes]
  );
  const seleccion2Valida =
    seleccion2 == null
      ? null
      : grupos2
        ? grupos2.some((grupo) => grupo.id === seleccion2)
          ? seleccion2
          : null
        : barras2.some((barra) => barra.id === seleccion2)
          ? seleccion2
          : null;
  const seleccionDesglose2Valida =
    grupos2 && seleccionDesglose2 && seleccion2Valida === seleccionDesglose2.categoriaId
      ? grupos2
          .find((grupo) => grupo.id === seleccionDesglose2.categoriaId)
          ?.hijos.some((hijo) => hijo.id === seleccionDesglose2.hijoId)
        ? seleccionDesglose2
        : null
      : null;
  const total2 = barras2.reduce((suma, barra) => suma + barra.monto, 0);
  const periodoTiempo = useMemo(
    () =>
      tiempoSigueFiltros
        ? {
            anios: filtAnios,
            meses: filtMeses,
            mesMarca: filtMeses.length === 1 ? filtMeses[0]! : null,
          }
        : ejeTiempo === "meses"
          ? { anios: [anioActual], meses: [] as number[], mesMarca: mesActual }
          : { anios: [anioActual], meses: [mesActual], mesMarca: null },
    [tiempoSigueFiltros, filtAnios, filtMeses, ejeTiempo, anioActual, mesActual]
  );

  const barrasTiempo = useMemo(() => {
    const base = filtrarCeldasVtasPtos(celdas, {
      sucursalId: filtSucursalId === FILTRO_TODOS ? null : filtSucursalId,
      anios: periodoTiempo.anios,
      meses: periodoTiempo.meses,
      formaPagoHabilitada: filtFormaPagoHabilitada === "no" ? false : undefined,
      formaPagoIds: formaPagoAplicada,
      cuotaIds: cuotaAplicada,
      ivas: filtIva.filter((valor): valor is "si" | "no" => valor === "si" || valor === "no"),
      rangosMonto,
    });
    const acotadas = base.filter((celda) => {
      if (
        seleccionValida != null &&
        !celdaCoincideDimension(celda, dimension1, seleccionValida, categorias)
      ) {
        return false;
      }
      if (
        seleccionDesglose1Valida &&
        desglose1Efectivo !== "ninguno" &&
        !celdaCoincideDimension(celda, desglose1Efectivo, seleccionDesglose1Valida.hijoId, categorias)
      ) {
        return false;
      }
      if (
        seleccion2Valida != null &&
        !celdaCoincideDimension(celda, dimension2Efectiva, seleccion2Valida, categorias)
      ) {
        return false;
      }
      if (
        seleccionDesglose2Valida &&
        desglose2Efectivo !== "ninguno" &&
        !celdaCoincideDimension(
          celda,
          desglose2Efectivo,
          seleccionDesglose2Valida.hijoId,
          categorias
        )
      ) {
        return false;
      }
      return true;
    });
    return agruparCeldasPorEjeTiempo(
      acotadas,
      ejeTiempo,
      periodoTiempo.mesMarca,
      desgloseTiempo === "ninguno" ? null : desgloseTiempo,
      categorias,
      periodoTiempo.meses,
      contarComprobantes
    );
  }, [
    celdas,
    filtSucursalId,
    filtFormaPagoHabilitada,
    formaPagoAplicada,
    cuotaAplicada,
    filtIva,
    rangosMonto,
    periodoTiempo,
    dimension1,
    desglose1Efectivo,
    seleccionValida,
    seleccionDesglose1Valida,
    dimension2Efectiva,
    desglose2Efectivo,
    seleccion2Valida,
    seleccionDesglose2Valida,
    categorias,
    ejeTiempo,
    desgloseTiempo,
    contarComprobantes,
  ]);

  function limpiarSeleccionGrafico2() {
    setSeleccion2(null);
    setSeleccionDesglose2(null);
  }

  function cambiarDimension1(siguiente: DimensionVtasPtos) {
    setDimension1(siguiente);
    setSeleccion1(null);
    setSeleccionDesglose1(null);
    limpiarSeleccionGrafico2();
    const desglose = desglose1 === siguiente ? "ninguno" : desglose1;
    if (desglose1 === siguiente) setDesglose1("ninguno");
    const ocupadas: DimensionVtasPtos[] = desglose === "ninguno" ? [siguiente] : [siguiente, desglose];
    if (ocupadas.includes(dimension2)) setDimension2(dimensionLibreVtasPtos(ocupadas));
    if (desglose2 !== "ninguno" && ocupadas.includes(desglose2)) setDesglose2("ninguno");
  }

  function cambiarDesglose1(siguiente: DesgloseVtasPtos) {
    const desglose = siguiente === dimension1 ? "ninguno" : siguiente;
    setDesglose1(desglose);
    setSeleccion1(null);
    setSeleccionDesglose1(null);
    limpiarSeleccionGrafico2();
    if (desglose !== "ninguno" && desglose === dimension2) {
      setDimension2(dimensionLibreVtasPtos([dimension1, desglose]));
    }
    if (desglose !== "ninguno" && desglose === desglose2) setDesglose2("ninguno");
  }

  function cambiarDimension2(siguiente: DimensionVtasPtos) {
    if (ocupadasGrafico1.includes(siguiente)) return;
    setDimension2(siguiente);
    if (desglose2 === siguiente) setDesglose2("ninguno");
    limpiarSeleccionGrafico2();
  }

  function cambiarDesglose2(siguiente: DesgloseVtasPtos) {
    const desglose =
      siguiente !== "ninguno" && (siguiente === dimension2Efectiva || ocupadasGrafico1.includes(siguiente))
        ? "ninguno"
        : siguiente;
    setDesglose2(desglose);
    limpiarSeleccionGrafico2();
  }

  function elegirBarra1(id: string) {
    setSeleccion1((actual) => (actual === id ? null : id));
    setSeleccionDesglose1(null);
    limpiarSeleccionGrafico2();
  }

  function elegirDesglose1(sel: SeleccionDesgloseVtasPtos | null) {
    setSeleccionDesglose1(sel);
    setSeleccion1(sel?.categoriaId ?? null);
    limpiarSeleccionGrafico2();
  }

  function elegirBarra2(id: string) {
    setSeleccion2((actual) => (actual === id ? null : id));
    setSeleccionDesglose2(null);
  }

  function elegirDesglose2(sel: SeleccionDesgloseVtasPtos | null) {
    setSeleccionDesglose2(sel);
    setSeleccion2(sel?.categoriaId ?? null);
  }

  function graficoTiempo(expandido: boolean) {
    return (
      <EstVtasGraficoBarrasMensual
        puntos={[]}
        barras={barrasTiempo}
        anio={
          tiempoSigueFiltros ? (filtAnios.length === 1 ? filtAnios[0]! : null) : anioActual
        }
        accionDerecha={
          <EstVtasFiltroTiempoSelect activo={tiempoSigueFiltros} onChange={setTiempoSigueFiltros} />
        }
        sinVentasCargadas={celdas.length === 0}
        titulo="Ventas"
        leyenda={medida === "pesos" ? "Ventas" : "Comprobantes"}
        formatearValor={medida === "pesos" ? fmtMillonesGraficoTiempo : formatearMedida}
        padLeft={52}
        etiquetaSerie={medida === "pesos" ? "Ventas" : "Comprobantes"}
        mensajeSinCargadas="No hay ventas en el período."
        ejes={EJES_TIEMPO_VTAS}
        ejeId={ejeTiempo}
        onEjeChange={(id) => {
          const eje = EJES_TIEMPO_VTAS.find((item) => item.id === id);
          if (eje) setEjeTiempo(eje.id);
        }}
        desgloses={opcionesDesgloseTiempoVtasPtos().map((opcion) => ({
          id: opcion.value,
          etiqueta: opcion.label,
        }))}
        desgloseId={desgloseTiempo}
        onDesgloseChange={(id) => {
          const opcion = opcionesDesgloseTiempoVtasPtos().find((item) => item.value === id);
          if (opcion) setDesgloseTiempo(opcion.value);
        }}
        onExpandir={() => setTiempoExpandido((actual) => !actual)}
        expandido={expandido}
        className={
          expandido ? "h-full min-h-0 w-full flex-1" : "h-full max-h-full w-full min-w-0"
        }
      />
    );
  }

  return (
    <ClassicFilteredTableLayout
      title="ESTADÍSTICAS"
      subtitle="Vtas, Ptos y Cobros"
      contentWidth="full"
      actions={
        <ToolbarActionButton
          label="Gestionar Categorias Montos"
          icon={<Tags />}
          onClick={() => setGestionarMontoOpen(true)}
        />
      }
      filters={
        <div className="filtros-doble-bloque-compacto">
          <FilterBar className="filtros-contenedor-tienda bg-card">
            <FilterRowSelection className="w-full min-w-0">
              <FilaFiltrosDesplegables>
              <FiltroIndividualContainer
                className={FILTER_SELECT_WRAPPER_CLASS}
                activo={medida !== "pesos"}
                onLimpiar={() => setMedida("pesos")}
              >
                <Select
                  value={medida}
                  onValueChange={(valor) =>
                    setMedida(valor === "comprobantes" ? "comprobantes" : "pesos")
                  }
                >
                  <SelectTrigger className="input-filtro-unificado" aria-label="Medida">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent
                    position="popper"
                    side="bottom"
                    align="start"
                    className="select-content-filtro"
                  >
                    <SelectItem value="pesos">VTAS. EN $</SelectItem>
                    <SelectItem value="comprobantes">VTAS. CANT. COMPR.</SelectItem>
                  </SelectContent>
                </Select>
              </FiltroIndividualContainer>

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

          <FilterBar className="filtros-contenedor-tienda bg-card">
            <FilterRowSelection className="w-full min-w-0">
              <FilaFiltrosDesplegables columnas={7}>
              <FiltroIndividualContainer
                className={cn(FILTER_SELECT_WRAPPER_CLASS, "relative")}
                activo={formaPagoAplicada.length > 0}
                onLimpiar={() => setFiltFormaPago([])}
              >
                <FiltroMultiSelect
                  opciones={opcionesFormaPago}
                  selected={formaPagoAplicada}
                  onChange={setFiltFormaPago}
                  placeholder="FORMA PAGO"
                  ariaLabel="Forma de pago"
                />
              </FiltroIndividualContainer>

              <FiltroIndividualContainer
                className={cn(FILTER_SELECT_WRAPPER_CLASS, "relative")}
                activo={cuotaAplicada.length > 0}
                onLimpiar={() => setFiltCuota([])}
              >
                <FiltroMultiSelect
                  opciones={opcionesCuota}
                  selected={cuotaAplicada}
                  onChange={setFiltCuota}
                  placeholder="CUOTA"
                  ariaLabel="Cuota"
                />
              </FiltroIndividualContainer>

              <FiltroIndividualContainer
                className={cn(FILTER_SELECT_WRAPPER_CLASS, "relative")}
                activo={montoAplicado.length > 0}
                onLimpiar={() => setFiltMonto([])}
              >
                <FiltroMultiSelect
                  opciones={opcionesMonto}
                  selected={montoAplicado}
                  onChange={setFiltMonto}
                  placeholder="CAT. MONTO"
                  ariaLabel="Categoría de monto"
                />
              </FiltroIndividualContainer>

              <FiltroIndividualContainer
                className={cn(FILTER_SELECT_WRAPPER_CLASS, "relative")}
                activo={filtIva.length > 0}
                onLimpiar={() => setFiltIva([])}
              >
                <FiltroMultiSelect
                  opciones={OPCIONES_IVA}
                  selected={filtIva}
                  onChange={setFiltIva}
                  placeholder="IVA"
                  ariaLabel="IVA"
                />
              </FiltroIndividualContainer>

              <FiltroIndividualContainer
                className={FILTER_SELECT_WRAPPER_CLASS}
                activo={filtFormaPagoHabilitada !== "si"}
                onLimpiar={() => setFiltFormaPagoHabilitada("si")}
              >
                <Select
                  value={filtFormaPagoHabilitada}
                  onValueChange={(valor) => {
                    if (valor === "si" || valor === "no") setFiltFormaPagoHabilitada(valor);
                  }}
                >
                  <SelectTrigger className="input-filtro-unificado" aria-label="Forma de pago habilitada">
                    <SelectValue placeholder="FORM. PAGO HAB" />
                  </SelectTrigger>
                  <SelectContent position="popper" side="bottom" align="start" className="select-content-filtro">
                    <SelectItem value="si">SI</SelectItem>
                    <SelectItem value="no">NO</SelectItem>
                  </SelectContent>
                </Select>
              </FiltroIndividualContainer>
              </FilaFiltrosDesplegables>
            </FilterRowSelection>
          </FilterBar>
        </div>
      }
    >
      <div className="relative flex min-h-0 flex-1 gap-4 overflow-hidden">
        <EstVtasPtosCobrosGrafico
          barras={barras1}
          grupos={grupos1}
          dimension={dimension1}
          onDimensionChange={cambiarDimension1}
          desglose={desglose1Efectivo}
          onDesgloseChange={cambiarDesglose1}
          seleccionada={seleccionValida}
          onSeleccionar={elegirBarra1}
          seleccionDesglose={seleccionDesglose1Valida}
          onSeleccionarDesglose={elegirDesglose1}
          totalPct={total1}
          ariaLabelDimension="Dimensión del eje Y — gráfico 1"
          ariaLabelDesglose="Desglose del gráfico 1"
          formatearValor={formatearMedida}
          etiquetaColumna={etiquetaMedida}
        />
        <EstVtasPtosCobrosGrafico
          barras={barras2}
          grupos={grupos2}
          dimension={dimension2Efectiva}
          onDimensionChange={cambiarDimension2}
          desglose={desglose2Efectivo}
          onDesgloseChange={cambiarDesglose2}
          excluirDimensiones={ocupadasGrafico1}
          seleccionada={seleccion2Valida}
          onSeleccionar={seleccionValida ? elegirBarra2 : undefined}
          seleccionDesglose={seleccionDesglose2Valida}
          onSeleccionarDesglose={seleccionValida ? elegirDesglose2 : undefined}
          totalPct={total2}
          vacioMensaje={seleccionValida == null ? "Elegí una barra en el gráfico 1." : null}
          ariaLabelDimension="Dimensión del eje Y — gráfico 2"
          ariaLabelDesglose="Desglose del gráfico 2"
          formatearValor={formatearMedida}
          etiquetaColumna={etiquetaMedida}
        />
        <div className="relative flex h-full max-h-full min-w-0 flex-1 self-start">
          {graficoTiempo(false)}
        </div>
        {tiempoExpandido ? (
          <div className="absolute inset-0 z-20 flex bg-background">{graficoTiempo(true)}</div>
        ) : null}
      </div>
      <GestionarCatMontoVtasModal
        open={gestionarMontoOpen}
        onOpenChange={setGestionarMontoOpen}
        itemsIniciales={categorias}
        esEditor={esEditor}
        onCatalogoChanged={setCategorias}
      />
    </ClassicFilteredTableLayout>
  );
}
