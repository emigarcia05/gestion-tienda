"use client";

import { useCallback, useMemo, useState } from "react";
import { ArrowDown, ArrowUp, Check, Info, ListTree, Loader2, Pencil, Plus, Trash2 } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  EmptyTableRow,
} from "@/components/ui/table";
import {
  FilaFiltrosDesplegables,
  FiltroIndividualContainer,
  SELECT_TRIGGER_FILTER_CLASS,
} from "@/components/FilterBar";
import ClassicFilteredTableLayout from "@/components/shared/ClassicFilteredTableLayout";
import FiltroBusquedaInput from "@/components/shared/FiltroBusquedaInput";
import { BotoneraStepperVertical } from "@/components/shared/EnteroStepperInput";
import ToolbarActionButton from "@/components/shared/ToolbarActionButton";
import AgregarFamiliaAnalisisCatModal from "@/components/proveedores/analisis-cat/AgregarFamiliaAnalisisCatModal";
import AgregarItemCompraAnalisisCatModal from "@/components/proveedores/analisis-cat/AgregarItemCompraAnalisisCatModal";
import PrioridadEstrategicaAnalisisCatModal from "@/components/proveedores/analisis-cat/PrioridadEstrategicaAnalisisCatModal";
import DetalleCalculoFamiliaAnalisisCatModal, {
  type InfoCalculoFamiliaAnalisisCat,
} from "@/components/proveedores/analisis-cat/DetalleCalculoFamiliaAnalisisCatModal";
import NuevaCombinacionAnalisisCatModal from "@/components/proveedores/analisis-cat/NuevaCombinacionAnalisisCatModal";
import {
  asignarFamiliaCalidadAction,
  asignarItemCompraAnalisisCatAction,
  quitarItemCompraAnalisisCatAction,
  guardarPxRefCompraAnalisisCatAction,
  seleccionarPxRefCompraAnalisisCatAction,
  quitarPxRefCompraAnalisisCatAction,
  crearCombinacionAnalisisCatAction,
  editarCombinacionAnalisisCatAction,
  listarCombinacionesAnalisisCatAction,
  listarFamiliasDisponiblesAnalisisCatAction,
  listarFamiliasPrioridadAnalisisCatAction,
  listarItemsCompraAnalisisCatAction,
  listarColoresParaCombinacionAction,
  listarRubrosParaCombinacionAction,
  listarSubrubrosParaCombinacionAction,
  fijarPrioridadEstrategicaAction,
  quitarCombinacionAnalisisCatAction,
  quitarFamiliaCalidadAction,
} from "@/actions/analisisCatFamilias";
import { matchByMultiTerm } from "@/lib/busqueda";
import { fmtPrecio } from "@/lib/format";
import {
  ANALISIS_CAT_PANEL_ABAJO_CLASS,
  ANALISIS_CAT_PANEL_ARRIBA_CLASS,
  ANALISIS_CAT_STACK_CLASS,
  COMP_CATEGORIAS_CONTENT_WIDTH,
  COMP_CATEGORIAS_PAGE_CONTENT_CLASS,
} from "@/lib/comparacionCategoriasLayout";
import { useFiltrosConBusqueda } from "@/lib/hooks/useFiltrosConBusqueda";
import { PERMISOS, puede, type Rol } from "@/lib/permisos";
import {
  CATALOGO_FINDER_COLUMN_HEADER_COMPACT_CLASS,
  CATALOGO_FINDER_COLUMN_HEADER_TITLE_CLASS,
  CATALOGO_FINDER_COLUMN_NOVO_BUTTON_COMPACT_CLASS,
  CATALOGO_FINDER_ROW_SELECTED_CLASS,
  TABLE_ROW_ACTION_ICON_CLASS,
  TABLE_ROW_CELL_ICON_ACTIONS_FLEX_CLASS,
  TABLE_ROW_ICON_BUTTON_FILLED_BRAND_CLASS,
} from "@/lib/ui-classes";
import { calcMargenSegunPxReferencia } from "@/lib/calculos";
import { resolverCategoriaMargenPxListas } from "@/lib/pxListasPreciosCategoria";
import { TABLA_CONTROL_ITEM_HEAD_ICON_CLASS } from "@/lib/ui-classes";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import type {
  CalidadAnalisisCat,
  ColorAnalisisCat,
  CombinacionAnalisisCat,
  FamiliaPrioridadAnalisisCat,
  ItemCompraAnalisisCat,
  PresentacionAnalisisCat,
  PresentacionCompraDeCombinacion,
  RubroAnalisisCat,
  SubrubroAnalisisCat,
} from "@/services/analisisCatFamilias.service";
import type { FinAnaMcCategoriaItem } from "@/lib/finAnaMcCategorias";
import type { ReferenciaPxCompetenciaCompra } from "@/services/pxCompetenciaPage.service";
import PxCompetenciaReferenciaModal from "@/components/proveedores/analisis-cat/PxCompetenciaReferenciaModal";

interface Props {
  combinaciones: CombinacionAnalisisCat[];
  calidades: CalidadAnalisisCat[];
  /** Catálogo de `prod_presentaciones`. Solo lo usa Comp. Para Compra. */
  presentaciones?: PresentacionAnalisisCat[];
  /** Presentaciones elegidas de cada comparación. Solo Comp. Para Compra. */
  presentacionesPorCombinacion?: PresentacionCompraDeCombinacion[];
    /** Productos de Px Competencia × competidor. La elección no se guarda. */
  referenciasPxCompetencia?: ReferenciaPxCompetenciaCompra[];
  /** Rangos de `fin_ana_mc_cat` para CATEGORÍA M.C. Solo Comp. Para Compra. */
  categoriasMc?: FinAnaMcCategoriaItem[];
  rol: Rol;
  /** Venta compara margen. Compra compara costo y proveedor, sobre las mismas categorías. */
  modo?: "venta" | "compra";
}

const FILTRO_TODOS = "todos";
/** Sin presentación elegida: no se mezclan precios de tamaños distintos. */
const DIF_PX_MIN = -100;
const DIF_PX_MAX = 10;
const DIF_PX_PASO = 5;

const PRESENTACION_NINGUNA = "ninguna";
/** Ítems anteriores que no tienen `presentacion_id`. No se puede agregar ahí. */
const PRESENTACION_SIN = "sin";

function filtrarItemsCompraPorPresentacion(
  items: ItemCompraAnalisisCat[],
  presentacionId: string,
): ItemCompraAnalisisCat[] {
  if (presentacionId === PRESENTACION_SIN) return items.filter((item) => item.presentacionId == null);
  if (presentacionId === PRESENTACION_NINGUNA) return [];
  return items.filter((item) => item.presentacionId === presentacionId);
}

function presentacionInicial(items: ItemCompraAnalisisCat[]): string {
  const referencia = items.find((item) => item.costo != null) ?? items[0];
  if (!referencia) return PRESENTACION_NINGUNA;
  if (referencia.presentacionId) return referencia.presentacionId;
  if (items.some((item) => item.presentacionId == null)) return PRESENTACION_SIN;
  return PRESENTACION_NINGUNA;
}

function distintosPorId<T extends { id: string; nombre: string }>(items: T[]): T[] {
  const vistos = new Set<string>();
  const salida: T[] = [];
  for (const item of items) {
    if (vistos.has(item.id)) continue;
    vistos.add(item.id);
    salida.push(item);
  }
  return salida.sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
}

function fmtDifPx(valor: number): string {
  return `${valor.toLocaleString("es-AR")}%`;
}

/** Precio de lista con IVA después de aplicar DIF. PX. */
function pxListaConDif(pxLista: number, difPct: number): number {
  return Math.round(pxLista * (100 + difPct)) / 100;
}

function fmtPorcUtilidad(valor: number | null): string {
  if (valor == null || Number.isNaN(valor)) return "";
  const redondeado = Math.round(valor * 100) / 100;
  return `${redondeado.toLocaleString("es-AR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}%`;
}

function fmtMcPonderado(valor: number | null): string {
  if (valor == null || Number.isNaN(valor)) return "";
  return `$${fmtPrecio(valor)}`;
}

function fmtCostoCompra(valor: number | null): string {
  if (valor == null || Number.isNaN(valor)) return "";
  return `$${valor.toLocaleString("es-AR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function fmtDifCxPct(costo: number, base: number): { texto: string; sentido: "menos" | "mas" | "igual" } {
  const pct = Math.round(((costo - base) / base) * 100);
  return {
    texto: `${Math.abs(pct).toLocaleString("es-AR")}%`,
    sentido: pct < 0 ? "menos" : pct > 0 ? "mas" : "igual",
  };
}

export default function AnalisisCatClient({
  combinaciones: combinacionesIniciales,
  calidades,
  presentaciones = [],
  presentacionesPorCombinacion = [],
  referenciasPxCompetencia = [],
  categoriasMc = [],
  rol,
  modo = "venta",
}: Props) {
  const esCompra = modo === "compra";
  const puedeEditar = puede(rol, PERMISOS.comparacionCategorias.editar);
  const [combinaciones, setCombinaciones] = useState(combinacionesIniciales);
  const [comparacionId, setComparacionId] = useState<string | null>(null);
  const [familias, setFamilias] = useState<FamiliaPrioridadAnalisisCat[]>([]);
  const [itemsCompra, setItemsCompra] = useState<ItemCompraAnalisisCat[]>([]);
  const [presentacionCompraId, setPresentacionCompraId] = useState(PRESENTACION_NINGUNA);
  const [presentacionesAbiertasId, setPresentacionesAbiertasId] = useState<string | null>(null);
  const [presentacionesGuardadas, setPresentacionesGuardadas] = useState(presentacionesPorCombinacion);
  const [presentacionComboIds, setPresentacionComboIds] = useState<string[]>([]);
  const [modalPxCompetencia, setModalPxCompetencia] = useState(false);
  const [referenciaPxId, setReferenciaPxId] = useState<string | null>(null);
  const [difPxPorItem, setDifPxPorItem] = useState<Record<string, number>>({});
  const [baseCompraId, setBaseCompraId] = useState<string | null>(null);
  const [infoCalculo, setInfoCalculo] = useState<InfoCalculoFamiliaAnalisisCat | null>(null);
  const [cargandoFamilias, setCargandoFamilias] = useState(false);
  const [quitarPendingId, setQuitarPendingId] = useState<string | null>(null);
  const [quitarPxRefPendingId, setQuitarPxRefPendingId] = useState<string | null>(null);
  const [quitarCombinacionPendingId, setQuitarCombinacionPendingId] = useState<string | null>(null);
  const [prioridadEditando, setPrioridadEditando] = useState<FamiliaPrioridadAnalisisCat | null>(null);
  const [guardandoPrioridad, setGuardandoPrioridad] = useState(false);
  const [modalCombinacion, setModalCombinacion] = useState(false);
  const [combinacionEditandoId, setCombinacionEditandoId] = useState<string | null>(null);
  const [guardandoCombinacion, setGuardandoCombinacion] = useState(false);
  const [rubrosCombo, setRubrosCombo] = useState<RubroAnalisisCat[]>([]);
  const [subrubrosCombo, setSubrubrosCombo] = useState<SubrubroAnalisisCat[]>([]);
  const [rubroComboId, setRubroComboId] = useState("");
  const [subrubroComboId, setSubrubroComboId] = useState("");
  const [calidadComboId, setCalidadComboId] = useState("");
  const [coloresCombo, setColoresCombo] = useState<ColorAnalisisCat[]>([]);
  const [colorComboId, setColorComboId] = useState("");
  const [terminacionCombo, setTerminacionCombo] = useState("");
  const [cargandoRubrosCombo, setCargandoRubrosCombo] = useState(false);
  const [cargandoSubrubrosCombo, setCargandoSubrubrosCombo] = useState(false);
  const [modalFamilia, setModalFamilia] = useState(false);
  const [modalItemCompra, setModalItemCompra] = useState(false);
  const [disponibles, setDisponibles] = useState<{ id: string; familiaNombre: string }[]>([]);
  const [cargandoDisponibles, setCargandoDisponibles] = useState(false);
  const [asignarPendingId, setAsignarPendingId] = useState<string | null>(null);
  const [consulta, setConsulta] = useState("");
  const [filtroRubroId, setFiltroRubroId] = useState(FILTRO_TODOS);
  const [filtroSubrubroId, setFiltroSubrubroId] = useState(FILTRO_TODOS);
  const [filtroColorId, setFiltroColorId] = useState(FILTRO_TODOS);
  const [filtroTerminacion, setFiltroTerminacion] = useState(FILTRO_TODOS);
  const [filtroCalidadId, setFiltroCalidadId] = useState(FILTRO_TODOS);
  const { q, handleQChange, isDebouncing, ref } = useFiltrosConBusqueda({
    qActual: "",
    debounceMs: 300,
    onDebouncedSearch: setConsulta,
  });

  const presentacionesDeCombinacion = useMemo(() => {
    const mapa = new Map<string, PresentacionAnalisisCat[]>();
    for (const fila of presentacionesGuardadas) {
      const lista = mapa.get(fila.combinacionId) ?? [];
      lista.push({ id: fila.id, texto: fila.texto });
      mapa.set(fila.combinacionId, lista);
    }
    return mapa;
  }, [presentacionesGuardadas]);
  const comparacion = combinaciones.find((fila) => fila.id === comparacionId) ?? null;
  const referenciasGuardadas = useMemo(() => {
    const ids = comparacion?.pxRefIds ?? [];
    return ids.flatMap((id) => {
      const item = referenciasPxCompetencia.find((fila) => fila.id === id);
      return item ? [item] : [];
    });
  }, [comparacion, referenciasPxCompetencia]);
  const itemsVisibles = useMemo(
    () => (esCompra ? filtrarItemsCompraPorPresentacion(itemsCompra, presentacionCompraId) : []),
    [esCompra, itemsCompra, presentacionCompraId],
  );
  const presentacionParaAgregar =
    presentacionCompraId !== PRESENTACION_NINGUNA && presentacionCompraId !== PRESENTACION_SIN;
  const idBaseCompra = itemsVisibles.some((item) => item.id === baseCompraId && item.costo != null)
    ? baseCompraId
    : (itemsVisibles.find((item) => item.costo != null)?.id ?? null);
  const costoBaseCompra = itemsVisibles.find((item) => item.id === idBaseCompra)?.costo ?? null;
  const opcionesRubro = useMemo(
    () => distintosPorId(combinaciones.map((fila) => fila.rubro)),
    [combinaciones],
  );
  const opcionesSubrubro = useMemo(
    () =>
      distintosPorId(
        combinaciones
          .filter((fila) => filtroRubroId === FILTRO_TODOS || fila.rubro.id === filtroRubroId)
          .flatMap((fila) => (fila.subrubro ? [fila.subrubro] : [])),
      ),
    [combinaciones, filtroRubroId],
  );
  const opcionesColor = useMemo(
    () =>
      distintosPorId(
        combinaciones
          .filter(
            (fila) =>
              (filtroRubroId === FILTRO_TODOS || fila.rubro.id === filtroRubroId) &&
              (filtroSubrubroId === FILTRO_TODOS || fila.subrubro?.id === filtroSubrubroId),
          )
          .flatMap((fila) => (fila.color ? [fila.color] : [])),
      ),
    [combinaciones, filtroRubroId, filtroSubrubroId],
  );
  const opcionesTerminacion = useMemo(() => {
    const vistas = new Set<string>();
    for (const fila of combinaciones) {
      if (filtroRubroId !== FILTRO_TODOS && fila.rubro.id !== filtroRubroId) continue;
      if (filtroSubrubroId !== FILTRO_TODOS && fila.subrubro?.id !== filtroSubrubroId) continue;
      if (filtroColorId !== FILTRO_TODOS && fila.color?.id !== filtroColorId) continue;
      if (fila.terminacion) vistas.add(fila.terminacion);
    }
    return [...vistas].sort((a, b) => a.localeCompare(b, "es"));
  }, [combinaciones, filtroRubroId, filtroSubrubroId, filtroColorId]);
  const opcionesCalidad = useMemo(
    () =>
      distintosPorId(
        combinaciones
          .filter(
            (fila) =>
              (filtroRubroId === FILTRO_TODOS || fila.rubro.id === filtroRubroId) &&
              (filtroSubrubroId === FILTRO_TODOS || fila.subrubro?.id === filtroSubrubroId) &&
              (filtroColorId === FILTRO_TODOS || fila.color?.id === filtroColorId) &&
              (filtroTerminacion === FILTRO_TODOS || fila.terminacion === filtroTerminacion),
          )
          .flatMap((fila) => (fila.calidad ? [fila.calidad] : [])),
      ),
    [combinaciones, filtroRubroId, filtroSubrubroId, filtroColorId, filtroTerminacion],
  );
  const rubroFiltro = opcionesRubro.some((opcion) => opcion.id === filtroRubroId)
    ? filtroRubroId
    : FILTRO_TODOS;
  const subrubroFiltro = opcionesSubrubro.some((opcion) => opcion.id === filtroSubrubroId)
    ? filtroSubrubroId
    : FILTRO_TODOS;
  const colorFiltro = opcionesColor.some((opcion) => opcion.id === filtroColorId)
    ? filtroColorId
    : FILTRO_TODOS;
  const terminacionFiltro = opcionesTerminacion.includes(filtroTerminacion)
    ? filtroTerminacion
    : FILTRO_TODOS;
  const calidadFiltro = opcionesCalidad.some((opcion) => opcion.id === filtroCalidadId)
    ? filtroCalidadId
    : FILTRO_TODOS;
  const visibles = useMemo(
    () =>
      combinaciones.filter(
        (fila) =>
          (rubroFiltro === FILTRO_TODOS || fila.rubro.id === rubroFiltro) &&
          (subrubroFiltro === FILTRO_TODOS || fila.subrubro?.id === subrubroFiltro) &&
          (colorFiltro === FILTRO_TODOS || fila.color?.id === colorFiltro) &&
          (terminacionFiltro === FILTRO_TODOS || fila.terminacion === terminacionFiltro) &&
          (calidadFiltro === FILTRO_TODOS || fila.calidad?.id === calidadFiltro) &&
          matchByMultiTerm(
            [fila.texto, fila.rubro.nombre, fila.subrubro?.nombre, fila.color?.nombre, fila.terminacion, fila.calidad?.nombre],
            consulta,
          ),
      ),
    [combinaciones, rubroFiltro, subrubroFiltro, colorFiltro, terminacionFiltro, calidadFiltro, consulta],
  );

  function soltarSiNoEsta(
    filas: CombinacionAnalisisCat[],
    actual: string,
    coincide: (fila: CombinacionAnalisisCat) => boolean,
    limpiar: () => void,
  ) {
    if (actual !== FILTRO_TODOS && !filas.some(coincide)) limpiar();
  }

  function elegirFiltroRubro(id: string) {
    setFiltroRubroId(id);
    if (id === FILTRO_TODOS) return;
    const delRubro = combinaciones.filter((fila) => fila.rubro.id === id);
    const subSigue = delRubro.some((fila) => fila.subrubro?.id === filtroSubrubroId);
    if (!subSigue) setFiltroSubrubroId(FILTRO_TODOS);
    const conSub = subSigue
      ? delRubro.filter((fila) => fila.subrubro?.id === filtroSubrubroId)
      : delRubro;
    const colorSigue = conSub.some((fila) => fila.color?.id === filtroColorId);
    if (!colorSigue) setFiltroColorId(FILTRO_TODOS);
    const conColor = colorSigue ? conSub.filter((fila) => fila.color?.id === filtroColorId) : conSub;
    const termSigue = conColor.some((fila) => fila.terminacion === filtroTerminacion);
    if (!termSigue) setFiltroTerminacion(FILTRO_TODOS);
    const conTerm = termSigue
      ? conColor.filter((fila) => fila.terminacion === filtroTerminacion)
      : conColor;
    soltarSiNoEsta(conTerm, filtroCalidadId, (fila) => fila.calidad?.id === filtroCalidadId, () =>
      setFiltroCalidadId(FILTRO_TODOS),
    );
  }

  function elegirFiltroSubrubro(id: string) {
    setFiltroSubrubroId(id);
    if (id === FILTRO_TODOS) return;
    const delPar = combinaciones.filter(
      (fila) =>
        (filtroRubroId === FILTRO_TODOS || fila.rubro.id === filtroRubroId) &&
        fila.subrubro?.id === id,
    );
    const colorSigue = delPar.some((fila) => fila.color?.id === filtroColorId);
    if (!colorSigue) setFiltroColorId(FILTRO_TODOS);
    const conColor = colorSigue ? delPar.filter((fila) => fila.color?.id === filtroColorId) : delPar;
    const termSigue = conColor.some((fila) => fila.terminacion === filtroTerminacion);
    if (!termSigue) setFiltroTerminacion(FILTRO_TODOS);
    const conTerm = termSigue
      ? conColor.filter((fila) => fila.terminacion === filtroTerminacion)
      : conColor;
    soltarSiNoEsta(conTerm, filtroCalidadId, (fila) => fila.calidad?.id === filtroCalidadId, () =>
      setFiltroCalidadId(FILTRO_TODOS),
    );
  }

  function elegirFiltroColor(id: string) {
    setFiltroColorId(id);
    if (id === FILTRO_TODOS) return;
    const base = combinaciones.filter(
      (fila) =>
        (filtroRubroId === FILTRO_TODOS || fila.rubro.id === filtroRubroId) &&
        (filtroSubrubroId === FILTRO_TODOS || fila.subrubro?.id === filtroSubrubroId) &&
        fila.color?.id === id,
    );
    const termSigue = base.some((fila) => fila.terminacion === filtroTerminacion);
    if (!termSigue) setFiltroTerminacion(FILTRO_TODOS);
    const conTerm = termSigue ? base.filter((fila) => fila.terminacion === filtroTerminacion) : base;
    soltarSiNoEsta(conTerm, filtroCalidadId, (fila) => fila.calidad?.id === filtroCalidadId, () =>
      setFiltroCalidadId(FILTRO_TODOS),
    );
  }

  function elegirFiltroTerminacion(valor: string) {
    setFiltroTerminacion(valor);
    if (valor === FILTRO_TODOS) return;
    const base = combinaciones.filter(
      (fila) =>
        (filtroRubroId === FILTRO_TODOS || fila.rubro.id === filtroRubroId) &&
        (filtroSubrubroId === FILTRO_TODOS || fila.subrubro?.id === filtroSubrubroId) &&
        (filtroColorId === FILTRO_TODOS || fila.color?.id === filtroColorId) &&
        fila.terminacion === valor,
    );
    soltarSiNoEsta(base, filtroCalidadId, (fila) => fila.calidad?.id === filtroCalidadId, () =>
      setFiltroCalidadId(FILTRO_TODOS),
    );
  }

  const cargarItems = useCallback(async (
    combinacionId: string,
    elegirPresentacion = false,
    presentacionFija?: string,
  ) => {
    setCargandoFamilias(true);
    const res = await listarItemsCompraAnalisisCatAction({ combinacionId });
    setCargandoFamilias(false);
    if (!res.ok) {
      toast.error(res.error);
      setItemsCompra([]);
      if (elegirPresentacion) setPresentacionCompraId(PRESENTACION_NINGUNA);
      setBaseCompraId(null);
      return;
    }
    let presentacion = presentacionFija
      ?? (elegirPresentacion ? presentacionInicial(res.data) : presentacionCompraId);
    if (
      !presentacionFija &&
      presentacion === PRESENTACION_SIN &&
      !res.data.some((item) => item.presentacionId == null)
    ) {
      presentacion = presentacionInicial(res.data);
    }
    if (presentacion !== presentacionCompraId) setPresentacionCompraId(presentacion);
    setItemsCompra(res.data);
    setBaseCompraId(
      filtrarItemsCompraPorPresentacion(res.data, presentacion).find((item) => item.costo != null)?.id ?? null,
    );
  }, [presentacionCompraId]);

  const cargarFamilias = useCallback(async (
    rubro: string,
    subrubro: string,
    calidad: string,
  ) => {
    setCargandoFamilias(true);
    const res = await listarFamiliasPrioridadAnalisisCatAction({
      rubroId: rubro,
      subrubroId: subrubro,
      calidadId: calidad,
    });
    setCargandoFamilias(false);
    if (!res.ok) {
      toast.error(res.error);
      setFamilias([]);
      return;
    }
    setFamilias(res.data);
  }, []);

  function sumarReferenciaLocal(id: string) {
    if (!comparacionId) return;
    setReferenciaPxId(id);
    setCombinaciones((lista) =>
      lista.map((fila) =>
        fila.id === comparacionId
          ? {
              ...fila,
              pxRefId: id,
              pxRefIds: fila.pxRefIds.includes(id) ? fila.pxRefIds : [...fila.pxRefIds, id],
            }
          : fila,
      ),
    );
  }

  async function elegirReferenciaPx(item: ReferenciaPxCompetenciaCompra) {
    if (!comparacionId) {
      toast.error("Elegí una comparación.");
      return;
    }
    if (!puedeEditar) {
      sumarReferenciaLocal(item.id);
      return;
    }
    const res = await guardarPxRefCompraAnalisisCatAction({
      combinacionId: comparacionId,
      codTienda: item.codTienda,
      competenciaId: item.competenciaId,
    });
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    sumarReferenciaLocal(item.id);
  }

  async function seleccionarReferenciaPx(item: ReferenciaPxCompetenciaCompra) {
    if (!comparacionId || item.id === referenciaPxId) return;
    if (!puedeEditar) {
      setReferenciaPxId(item.id);
      setCombinaciones((lista) =>
        lista.map((fila) => (fila.id === comparacionId ? { ...fila, pxRefId: item.id } : fila)),
      );
      return;
    }
    const res = await seleccionarPxRefCompraAnalisisCatAction({
      combinacionId: comparacionId,
      codTienda: item.codTienda,
      competenciaId: item.competenciaId,
    });
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    setReferenciaPxId(item.id);
    setCombinaciones((lista) =>
      lista.map((fila) => (fila.id === comparacionId ? { ...fila, pxRefId: item.id } : fila)),
    );
  }

  async function quitarReferenciaPx(item: ReferenciaPxCompetenciaCompra) {
    if (!comparacionId || !puedeEditar) return;
    setQuitarPxRefPendingId(item.id);
    const res = await quitarPxRefCompraAnalisisCatAction({
      combinacionId: comparacionId,
      codTienda: item.codTienda,
      competenciaId: item.competenciaId,
    });
    setQuitarPxRefPendingId(null);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    const fila = combinaciones.find((actual) => actual.id === comparacionId);
    const pxRefIds = (fila?.pxRefIds ?? []).filter((id) => id !== item.id);
    const pxRefId = fila?.pxRefId === item.id ? (pxRefIds[0] ?? null) : (fila?.pxRefId ?? null);
    if (fila?.pxRefId === item.id) setReferenciaPxId(pxRefId);
    setCombinaciones((lista) =>
      lista.map((actual) => (actual.id === comparacionId ? { ...actual, pxRefIds, pxRefId } : actual)),
    );
  }

  function elegirComparacion(fila: CombinacionAnalisisCat) {
    setComparacionId(fila.id);
    if (esCompra) {
      setReferenciaPxId(fila.pxRefId);
      void cargarItems(fila.id, true);
      return;
    }
    if (!fila.subrubro || !fila.calidad) {
      setFamilias([]);
      return;
    }
    void cargarFamilias(fila.rubro.id, fila.subrubro.id, fila.calidad.id);
  }

  function alternarPresentaciones(id: string, cantidad: number) {
    if (cantidad === 0) return;
    setPresentacionesAbiertasId((actual) => (actual === id ? null : id));
  }

  function elegirPresentacionDeFila(fila: CombinacionAnalisisCat, presentacionId: string) {
    setComparacionId(fila.id);
    setReferenciaPxId(fila.pxRefId);
    setPresentacionCompraId(presentacionId);
    void cargarItems(fila.id, false, presentacionId);
  }

  async function abrirCombinacion() {
    setCombinacionEditandoId(null);
    setPresentacionComboIds([]);
    setRubroComboId("");
    setSubrubroComboId("");
    setColorComboId("");
    setTerminacionCombo("");
    setCalidadComboId("");
    setSubrubrosCombo([]);
    setModalCombinacion(true);
    void cargarColoresCombo();
    setCargandoRubrosCombo(true);
    const res = await listarRubrosParaCombinacionAction();
    setCargandoRubrosCombo(false);
    if (!res.ok) {
      toast.error(res.error);
      setRubrosCombo([]);
      return;
    }
    setRubrosCombo(res.data);
  }

  async function elegirRubroCombo(id: string) {
    setRubroComboId(id);
    setSubrubroComboId("");
    setSubrubrosCombo([]);
    setCargandoSubrubrosCombo(true);
    const res = await listarSubrubrosParaCombinacionAction({ rubroId: id });
    setCargandoSubrubrosCombo(false);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    setSubrubrosCombo(res.data);
  }

  async function abrirEditarCombinacion(fila: CombinacionAnalisisCat) {
    setCombinacionEditandoId(fila.id);
    setPresentacionComboIds(
      presentacionesGuardadas
        .filter((presentacion) => presentacion.combinacionId === fila.id)
        .map((presentacion) => presentacion.id),
    );
    setRubroComboId(fila.rubro.id);
    setSubrubroComboId(fila.subrubro?.id ?? "");
    setColorComboId(fila.color?.id ?? "");
    setTerminacionCombo(fila.terminacion ?? "");
    setCalidadComboId(fila.calidad?.id ?? "");
    void cargarColoresCombo();
    setSubrubrosCombo([]);
    setModalCombinacion(true);
    setCargandoRubrosCombo(true);
    setCargandoSubrubrosCombo(true);
    const [rubros, subrubros] = await Promise.all([
      listarRubrosParaCombinacionAction(),
      listarSubrubrosParaCombinacionAction({ rubroId: fila.rubro.id }),
    ]);
    setCargandoRubrosCombo(false);
    setCargandoSubrubrosCombo(false);
    if (!rubros.ok) {
      toast.error(rubros.error);
      setRubrosCombo([]);
    } else {
      setRubrosCombo(rubros.data);
    }
    if (!subrubros.ok) {
      toast.error(subrubros.error);
      return;
    }
    setSubrubrosCombo(subrubros.data);
  }

  async function cargarColoresCombo() {
    const res = await listarColoresParaCombinacionAction();
    if (!res.ok) {
      toast.error(res.error);
      setColoresCombo([]);
      return;
    }
    setColoresCombo(res.data);
  }

  async function guardarCombinacion() {
    if (!rubroComboId) return;
    setGuardandoCombinacion(true);
    const payload = {
      rubroId: rubroComboId,
      subrubroId: subrubroComboId || null,
      colorId: colorComboId || null,
      terminacion: terminacionCombo || null,
      calidadId: calidadComboId || null,
    };
    const res = combinacionEditandoId
      ? await editarCombinacionAnalisisCatAction({
          id: combinacionEditandoId,
          ...payload,
          ...(esCompra ? { presentacionIds: presentacionComboIds } : {}),
        })
      : await crearCombinacionAnalisisCatAction(payload);
    if (!res.ok) {
      setGuardandoCombinacion(false);
      toast.error(res.error);
      return;
    }
    const lista = await listarCombinacionesAnalisisCatAction();
    setGuardandoCombinacion(false);
    if (!lista.ok) {
      toast.error(lista.error);
      return;
    }
    setCombinaciones(lista.data);
    setModalCombinacion(false);
    const idEditada = combinacionEditandoId;
    setCombinacionEditandoId(null);
    if (idEditada) {
      if (esCompra) {
        const orden = new Map(presentaciones.map((presentacion, indice) => [presentacion.id, indice]));
        const textos = new Map(presentaciones.map((presentacion) => [presentacion.id, presentacion.texto]));
        setPresentacionesGuardadas((actual) => [
          ...actual.filter((fila) => fila.combinacionId !== idEditada),
          ...presentacionComboIds
            .filter((id) => textos.has(id))
            .map((id) => ({ combinacionId: idEditada, id, texto: textos.get(id) ?? "" }))
            .sort((a, b) => (orden.get(a.id) ?? 0) - (orden.get(b.id) ?? 0)),
        ]);
      }
      const editada = lista.data.find((fila) => fila.id === idEditada);
      if (editada) elegirComparacion(editada);
      return;
    }
    const creada = lista.data.find(
      (fila) =>
        fila.rubro.id === rubroComboId &&
        (fila.subrubro?.id ?? "") === subrubroComboId &&
        (fila.color?.id ?? "") === colorComboId &&
        (fila.terminacion ?? "") === terminacionCombo &&
        (fila.calidad?.id ?? "") === calidadComboId,
    );
    if (creada) elegirComparacion(creada);
  }

  async function quitarCombinacion(id: string) {
    setQuitarCombinacionPendingId(id);
    const res = await quitarCombinacionAnalisisCatAction({ id });
    setQuitarCombinacionPendingId(null);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    const lista = await listarCombinacionesAnalisisCatAction();
    if (!lista.ok) {
      toast.error(lista.error);
      return;
    }
    setCombinaciones(lista.data);
    setPresentacionesGuardadas((actual) => actual.filter((fila) => fila.combinacionId !== id));
    setPresentacionesAbiertasId((actual) => (actual === id ? null : actual));
    if (comparacionId === id) {
      setComparacionId(null);
      setReferenciaPxId(null);
      setFamilias([]);
      setItemsCompra([]);
      setPresentacionCompraId(PRESENTACION_NINGUNA);
      setBaseCompraId(null);
    }
  }

  async function abrirAgregar() {
    if (!comparacion) return;
    if (esCompra) {
      if (!presentacionParaAgregar) return;
      setModalItemCompra(true);
      return;
    }
    if (!comparacion.subrubro) return;
    setModalFamilia(true);
    setCargandoDisponibles(true);
    const res = await listarFamiliasDisponiblesAnalisisCatAction({
      rubroId: comparacion.rubro.id,
      subrubroId: comparacion.subrubro.id,
    });
    setCargandoDisponibles(false);
    if (!res.ok) {
      toast.error(res.error);
      setDisponibles([]);
      return;
    }
    setDisponibles(res.data);
  }

  async function confirmarFamilia(id: string) {
    if (!comparacion?.subrubro || !comparacion.calidad) return;
    setAsignarPendingId(id);
    const res = await asignarFamiliaCalidadAction({
      rubroId: comparacion.rubro.id,
      subrubroId: comparacion.subrubro.id,
      calidadId: comparacion.calidad.id,
      familiaId: id,
    });
    setAsignarPendingId(null);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    setModalFamilia(false);
    await cargarFamilias(comparacion.rubro.id, comparacion.subrubro.id, comparacion.calidad.id);
  }

  async function quitarFamilia(id: string) {
    if (!comparacion?.subrubro || !comparacion.calidad) return;
    setQuitarPendingId(id);
    const res = await quitarFamiliaCalidadAction({ familiaId: id });
    setQuitarPendingId(null);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    await cargarFamilias(comparacion.rubro.id, comparacion.subrubro.id, comparacion.calidad.id);
  }

  async function confirmarItemCompra(codExt: string) {
    if (!comparacion || !presentacionParaAgregar) return;
    setAsignarPendingId(codExt);
    const res = await asignarItemCompraAnalisisCatAction({
      combinacionId: comparacion.id,
      codExt,
      presentacionId: presentacionCompraId,
    });
    setAsignarPendingId(null);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    setModalItemCompra(false);
    await cargarItems(comparacion.id);
  }

  async function quitarItemCompra(codExt: string) {
    if (!comparacion) return;
    setQuitarPendingId(codExt);
    const res = await quitarItemCompraAnalisisCatAction({
      combinacionId: comparacion.id,
      codExt,
    });
    setQuitarPendingId(null);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    await cargarItems(comparacion.id);
  }

  async function guardarPrioridadEstrategica(prioridad: number | null) {
    if (!comparacion?.subrubro || !comparacion.calidad || !prioridadEditando) return;
    setGuardandoPrioridad(true);
    const res = await fijarPrioridadEstrategicaAction({
      familiaId: prioridadEditando.id,
      prioridad,
    });
    setGuardandoPrioridad(false);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    setPrioridadEditando(null);
    await cargarFamilias(comparacion.rubro.id, comparacion.subrubro.id, comparacion.calidad.id);
  }

  const columnasComparacion = puedeEditar ? 2 : 1;
  const columnasItems = esCompra ? (puedeEditar ? 11 : 10) : puedeEditar ? 6 : 5;
  const referenciaPx = referenciasPxCompetencia.find((item) => item.id === referenciaPxId) ?? null;
  const pxListaReferencia = referenciaPx && referenciaPx.pxLista > 0 ? referenciaPx.pxLista : null;

  function cambiarDifPxItem(id: string, delta: number) {
    setDifPxPorItem((previo) => {
      const actual = previo[id] ?? 0;
      const siguiente = Math.min(DIF_PX_MAX, Math.max(DIF_PX_MIN, actual + delta));
      return { ...previo, [id]: siguiente };
    });
  }

  return (
    <>
      <ClassicFilteredTableLayout
        title={esCompra ? "Proveedores" : "Productos"}
        subtitle={esCompra ? "Comp. Para Compra" : "Comp. Para Vta."}
        contentWidth={COMP_CATEGORIAS_CONTENT_WIDTH}
        contentClassName={COMP_CATEGORIAS_PAGE_CONTENT_CLASS}
        actions={
          puedeEditar ? (
            <ToolbarActionButton
              type="button"
              icon={<Plus />}
              label="Nueva Comparación"
              onClick={() => void abrirCombinacion()}
            />
          ) : null
        }
      >
        <div className={ANALISIS_CAT_STACK_CLASS}>
          <Card className={cn("gap-0 py-0", ANALISIS_CAT_PANEL_ARRIBA_CLASS)}>
            <header className={CATALOGO_FINDER_COLUMN_HEADER_COMPACT_CLASS}>
              <span className="min-w-0" aria-hidden />
              <h2 className={CATALOGO_FINDER_COLUMN_HEADER_TITLE_CLASS}>COMPARACIONES</h2>
              <span className="min-w-0" aria-hidden />
            </header>
            <div className="shrink-0 border-b border-border px-3 py-2">
              <FilaFiltrosDesplegables columnas={6}>
                <FiltroIndividualContainer
                  activo={rubroFiltro !== FILTRO_TODOS}
                  onLimpiar={() => setFiltroRubroId(FILTRO_TODOS)}
                >
                  <Select value={rubroFiltro} onValueChange={elegirFiltroRubro}>
                    <SelectTrigger id="analisis-cat-filtro-rubro" className={SELECT_TRIGGER_FILTER_CLASS} aria-label="RUBRO">
                      <SelectValue placeholder="RUBRO" />
                    </SelectTrigger>
                    <SelectContent position="popper" side="bottom" align="start" className="select-content-filtro">
                      <SelectItem value={FILTRO_TODOS}>RUBRO</SelectItem>
                      {opcionesRubro.map((opcion) => (
                        <SelectItem key={opcion.id} value={opcion.id}>
                          {opcion.nombre}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </FiltroIndividualContainer>
                <FiltroIndividualContainer
                  activo={subrubroFiltro !== FILTRO_TODOS}
                  onLimpiar={() => setFiltroSubrubroId(FILTRO_TODOS)}
                >
                  <Select value={subrubroFiltro} onValueChange={elegirFiltroSubrubro}>
                    <SelectTrigger id="analisis-cat-filtro-subrubro" className={SELECT_TRIGGER_FILTER_CLASS} aria-label="SUBRUBRO">
                      <SelectValue placeholder="SUBRUBRO" />
                    </SelectTrigger>
                    <SelectContent position="popper" side="bottom" align="start" className="select-content-filtro">
                      <SelectItem value={FILTRO_TODOS}>SUBRUBRO</SelectItem>
                      {opcionesSubrubro.map((opcion) => (
                        <SelectItem key={opcion.id} value={opcion.id}>
                          {opcion.nombre}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </FiltroIndividualContainer>
                <FiltroIndividualContainer
                  activo={colorFiltro !== FILTRO_TODOS}
                  onLimpiar={() => setFiltroColorId(FILTRO_TODOS)}
                >
                  <Select value={colorFiltro} onValueChange={elegirFiltroColor}>
                    <SelectTrigger id="analisis-cat-filtro-color" className={SELECT_TRIGGER_FILTER_CLASS} aria-label="COLOR">
                      <SelectValue placeholder="COLOR" />
                    </SelectTrigger>
                    <SelectContent position="popper" side="bottom" align="start" className="select-content-filtro">
                      <SelectItem value={FILTRO_TODOS}>COLOR</SelectItem>
                      {opcionesColor.map((opcion) => (
                        <SelectItem key={opcion.id} value={opcion.id}>
                          {opcion.nombre}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </FiltroIndividualContainer>
                <FiltroIndividualContainer
                  activo={terminacionFiltro !== FILTRO_TODOS}
                  onLimpiar={() => setFiltroTerminacion(FILTRO_TODOS)}
                >
                  <Select value={terminacionFiltro} onValueChange={elegirFiltroTerminacion}>
                    <SelectTrigger id="analisis-cat-filtro-terminacion" className={SELECT_TRIGGER_FILTER_CLASS} aria-label="TERMINACION">
                      <SelectValue placeholder="TERMINACION" />
                    </SelectTrigger>
                    <SelectContent position="popper" side="bottom" align="start" className="select-content-filtro">
                      <SelectItem value={FILTRO_TODOS}>TERMINACION</SelectItem>
                      {opcionesTerminacion.map((opcion) => (
                        <SelectItem key={opcion} value={opcion}>
                          {opcion}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </FiltroIndividualContainer>
                <FiltroIndividualContainer
                  activo={calidadFiltro !== FILTRO_TODOS}
                  onLimpiar={() => setFiltroCalidadId(FILTRO_TODOS)}
                >
                  <Select value={calidadFiltro} onValueChange={setFiltroCalidadId}>
                    <SelectTrigger id="analisis-cat-filtro-calidad" className={SELECT_TRIGGER_FILTER_CLASS} aria-label="CALIDAD">
                      <SelectValue placeholder="CALIDAD" />
                    </SelectTrigger>
                    <SelectContent position="popper" side="bottom" align="start" className="select-content-filtro">
                      <SelectItem value={FILTRO_TODOS}>CALIDAD</SelectItem>
                      {opcionesCalidad.map((opcion) => (
                        <SelectItem key={opcion.id} value={opcion.id}>
                          {opcion.nombre}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </FiltroIndividualContainer>
                <FiltroBusquedaInput
                  id="analisis-cat-buscar-comparacion"
                  placeholder="DESCRIPCION..."
                  value={q}
                  onChange={handleQChange}
                  isDebouncing={isDebouncing}
                  inputRef={ref}
                />
              </FilaFiltrosDesplegables>
            </div>
            <div className="contenedor-tabla-gestion min-h-0 flex-1">
              <Table variant="compact" scrollX={false} className="tabla-gestion-compacta">
                <TableBody>
                  {combinaciones.length === 0 ? (
                    <EmptyTableRow
                      colSpan={columnasComparacion}
                      message="Todavía no hay comparaciones. Usá Nueva Comparación para cargar una."
                    />
                  ) : visibles.length === 0 ? (
                    <EmptyTableRow colSpan={columnasComparacion} message="Ninguna comparación coincide con la búsqueda." />
                  ) : (
                    visibles.flatMap((fila) => {
                      const presentacionesFila = esCompra
                        ? (presentacionesDeCombinacion.get(fila.id) ?? [])
                        : [];
                      const abiertas = esCompra && presentacionesAbiertasId === fila.id;
                      const combinacionElegida = fila.id === comparacionId;
                      const filas = [
                        <TableRow
                          key={fila.id}
                          className={cn(
                            "cursor-pointer",
                            esCompra && (combinacionElegida || abiertas) && "fila-combinacion-elegida",
                            !esCompra && combinacionElegida && CATALOGO_FINDER_ROW_SELECTED_CLASS,
                          )}
                          onClick={() => elegirComparacion(fila)}
                        >
                          <TableCell className="celda-datos">{fila.texto}</TableCell>
                          {puedeEditar ? (
                            <TableCell className="celda-datos celda-datos--accion-relleno-fila">
                              <div className={TABLE_ROW_CELL_ICON_ACTIONS_FLEX_CLASS}>
                                {esCompra ? (
                                  <span className="inline-flex" onClick={(event) => event.stopPropagation()}>
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    className={cn(TABLE_ROW_ICON_BUTTON_FILLED_BRAND_CLASS, "!h-7 !w-7 !p-1")}
                                    title={
                                      presentacionesFila.length === 0
                                        ? "Sin presentaciones"
                                        : abiertas
                                          ? "Ocultar presentaciones"
                                          : "Presentaciones"
                                    }
                                    aria-label={
                                      presentacionesFila.length === 0
                                        ? `Sin presentaciones en ${fila.texto}`
                                        : `Presentaciones de ${fila.texto}`
                                    }
                                    aria-expanded={presentacionesFila.length > 0 ? abiertas : undefined}
                                    disabled={presentacionesFila.length === 0 || quitarCombinacionPendingId != null}
                                    onClick={(event) => {
                                      event.stopPropagation();
                                      alternarPresentaciones(fila.id, presentacionesFila.length);
                                    }}
                                  >
                                    <ListTree className={TABLE_ROW_ACTION_ICON_CLASS} aria-hidden />
                                  </Button>
                                  </span>
                                ) : null}
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon"
                                  className={cn(TABLE_ROW_ICON_BUTTON_FILLED_BRAND_CLASS, "!h-7 !w-7 !p-1")}
                                  title="Editar"
                                  aria-label={`Editar ${fila.texto}`}
                                  disabled={quitarCombinacionPendingId != null}
                                  onClick={(event) => {
                                    event.stopPropagation();
                                    void abrirEditarCombinacion(fila);
                                  }}
                                >
                                  <Pencil className={TABLE_ROW_ACTION_ICON_CLASS} aria-hidden />
                                </Button>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon"
                                  className={cn(TABLE_ROW_ICON_BUTTON_FILLED_BRAND_CLASS, "!h-7 !w-7 !p-1")}
                                  title="Quitar"
                                  aria-label={`Quitar ${fila.texto}`}
                                  disabled={quitarCombinacionPendingId != null}
                                  onClick={(event) => {
                                    event.stopPropagation();
                                    void quitarCombinacion(fila.id);
                                  }}
                                >
                                  {quitarCombinacionPendingId === fila.id ? (
                                    <Loader2 className={cn(TABLE_ROW_ACTION_ICON_CLASS, "animate-spin")} aria-hidden />
                                  ) : (
                                    <Trash2 className={TABLE_ROW_ACTION_ICON_CLASS} aria-hidden />
                                  )}
                                </Button>
                              </div>
                            </TableCell>
                          ) : null}
                        </TableRow>,
                      ];
                      if (!abiertas) return filas;
                      presentacionesFila.forEach((presentacion, indice) => {
                        const activa =
                          fila.id === comparacionId && presentacionCompraId === presentacion.id;
                        filas.push(
                          <TableRow
                            key={`${fila.id}-${presentacion.id}`}
                            className={cn(
                              "cursor-pointer",
                              activa
                                ? "fila-presentacion-subtabla-activa"
                                : indice % 2 === 0
                                  ? "fila-presentacion-subtabla"
                                  : "fila-presentacion-subtabla-alt",
                            )}
                            onClick={() => elegirPresentacionDeFila(fila, presentacion.id)}
                          >
                            <TableCell colSpan={columnasComparacion} className="celda-datos">
                              {presentacion.texto}
                            </TableCell>
                          </TableRow>,
                        );
                      });
                      return filas;
                    })
                  )}
                </TableBody>
              </Table>
            </div>
          </Card>

          <Card className={cn("gap-0 py-0", ANALISIS_CAT_PANEL_ABAJO_CLASS)}>
            <header className={CATALOGO_FINDER_COLUMN_HEADER_COMPACT_CLASS}>
              <div className="flex min-w-0 items-center gap-2">
                <span className="min-w-0" aria-hidden />
              </div>
              <h2 className={CATALOGO_FINDER_COLUMN_HEADER_TITLE_CLASS}>{esCompra ? "ITEMS" : "FAMILIAS"}</h2>
              <div className="flex min-w-0 items-center justify-end">
                {puedeEditar && comparacion && !cargandoFamilias ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className={CATALOGO_FINDER_COLUMN_NOVO_BUTTON_COMPACT_CLASS}
                    title={
                      esCompra && !presentacionParaAgregar
                        ? "Elegí una presentación"
                        : esCompra
                          ? "Nuevo ítem"
                          : "Nueva Familia"
                    }
                    aria-label={esCompra ? "Nuevo ítem" : "Nueva Familia"}
                    disabled={esCompra && !presentacionParaAgregar}
                    onClick={() => void abrirAgregar()}
                  >
                    <Plus className={TABLE_ROW_ACTION_ICON_CLASS} aria-hidden />
                  </Button>
                ) : (
                  <span className="size-6 shrink-0" aria-hidden />
                )}
              </div>
            </header>
            <div className="contenedor-tabla-gestion min-h-0 flex-1">
              <Table variant="compact" scrollX={false} className="tabla-gestion-compacta">
                {esCompra ? (
                  <colgroup>
                    <col className="w-[5.5rem]" />
                    <col className="w-[5rem]" />
                    <col className="w-[10rem]" />
                    <col />
                    <col className="w-[8rem]" />
                    <col className="w-[5rem]" />
                    <col className="w-[7.5rem]" />
                    <col className="w-[5rem]" />
                    <col className="w-[8rem]" />
                    <col className="w-[8.5rem]" />
                    {puedeEditar ? <col className="w-[3.5rem]" /> : null}
                  </colgroup>
                ) : null}
                <TableHeader>
                  {esCompra ? (
                    <>
                      <TableRow className="hover:bg-transparent">
                        <TableHead rowSpan={2} className="w-[5.5rem] text-center" aria-label="Selección">
                          <Check className={TABLA_CONTROL_ITEM_HEAD_ICON_CLASS} aria-hidden />
                        </TableHead>
                        <TableHead rowSpan={2} className="w-[5rem]">PROVEEDOR</TableHead>
                        <TableHead rowSpan={2} className="w-[10rem]">MARCA</TableHead>
                        <TableHead rowSpan={2}>DESCRIPCION</TableHead>
                        <TableHead colSpan={2} className="tabla-bloque-secundario-head-divider">
                          SECCION CX
                        </TableHead>
                        <TableHead colSpan={4} className="tabla-bloque-secundario-head-divider">
                          SECCION PX
                        </TableHead>
                        {puedeEditar ? <TableHead rowSpan={2} className="w-[3.5rem]" /> : null}
                      </TableRow>
                      <TableRow className="tabla-thead-segunda-fila hover:bg-transparent">
                        <TableHead className="w-[8rem] text-right tabla-bloque-secundario-head-divider">CX</TableHead>
                        <TableHead className="w-[5rem] text-right tabla-bloque-secundario-head">DIF. CX</TableHead>
                        <TableHead className="w-[7.5rem] tabla-bloque-secundario-head-divider">DIF. PX</TableHead>
                        <TableHead className="w-[5rem] text-right tabla-bloque-secundario-head">
                          % UTILIDAD
                        </TableHead>
                        <TableHead className="w-[8rem] text-right tabla-bloque-secundario-head">PX LISTA</TableHead>
                        <TableHead className="w-[8.5rem] tabla-bloque-secundario-head">CATEGORÍA M.C</TableHead>
                      </TableRow>
                    </>
                  ) : (
                    <TableRow className="hover:bg-transparent">
                      <>
                        <TableHead className="w-[14rem]">MARCA</TableHead>
                        <TableHead>FAMILIA</TableHead>
                        <TableHead className="w-[12rem] text-right">PORC. UTILIDAD</TableHead>
                        <TableHead className="w-[10rem]">CATEGORÍA M.C</TableHead>
                        <TableHead className="w-[12rem] text-right">M.C. PONDERADO</TableHead>
                        {puedeEditar ? <TableHead className="w-[5.5rem]" /> : null}
                      </>
                    </TableRow>
                  )}
                </TableHeader>
                <TableBody>
                  {comparacion == null ? (
                    <EmptyTableRow
                      colSpan={columnasItems}
                      message={
                        esCompra
                          ? "Elegí una comparación para ver sus ítems."
                          : "Elegí una comparación para ver sus familias."
                      }
                    />
                  ) : cargandoFamilias ? (
                    <EmptyTableRow
                      colSpan={columnasItems}
                      message={esCompra ? "Cargando ítems…" : "Cargando familias…"}
                    />
                  ) : esCompra ? (
                    <>
                      {referenciasGuardadas.map((item) => {
                        const esElegida = item.id === referenciaPxId;
                        const pxListaItem = item.pxLista > 0 ? item.pxLista : null;
                        const etiqueta = item.descripcion || item.prefijoCompetidor || item.id;
                        return (
                          <TableRow key={item.id} className="fila-px-referencia-item">
                            <TableCell className="celda-datos text-center">
                              <button
                                type="button"
                                role="radio"
                                aria-checked={esElegida}
                                className="selector-cuadro"
                                title={esElegida ? "Precio de referencia" : "Usar como precio de referencia"}
                                aria-label={
                                  esElegida
                                    ? `${etiqueta} es el precio de referencia`
                                    : `Usar ${etiqueta} como precio de referencia`
                                }
                                onClick={() => void seleccionarReferenciaPx(item)}
                              >
                                {esElegida ? <Check className="h-3 w-3 text-primary" aria-hidden /> : null}
                              </button>
                            </TableCell>
                            <TableCell className="celda-datos">{item.prefijoCompetidor}</TableCell>
                            <TableCell className="celda-datos" />
                            <TableCell className="celda-datos">{item.descripcion}</TableCell>
                            <TableCell className="celda-datos" />
                            <TableCell className="celda-datos" />
                            <TableCell className="celda-datos" />
                            <TableCell className="celda-datos" />
                            <TableCell className="celda-datos text-right tabular-nums">
                              {fmtCostoCompra(pxListaItem)}
                            </TableCell>
                            <TableCell className="celda-datos" />
                            {puedeEditar ? (
                              <TableCell className="celda-datos">
                                <div className="flex items-center justify-end">
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    className={cn(TABLE_ROW_ICON_BUTTON_FILLED_BRAND_CLASS, "!h-7 !w-7 !p-1")}
                                    title="Quitar referencia"
                                    aria-label={`Quitar referencia ${etiqueta}`}
                                    disabled={quitarPxRefPendingId != null}
                                    onClick={() => void quitarReferenciaPx(item)}
                                  >
                                    {quitarPxRefPendingId === item.id ? (
                                      <Loader2 className={cn(TABLE_ROW_ACTION_ICON_CLASS, "animate-spin")} aria-hidden />
                                    ) : (
                                      <Trash2 className={TABLE_ROW_ACTION_ICON_CLASS} aria-hidden />
                                    )}
                                  </Button>
                                </div>
                              </TableCell>
                            ) : null}
                          </TableRow>
                        );
                      })}
                      <TableRow className="fila-px-referencia">
                        <TableCell className="celda-datos text-center">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className={CATALOGO_FINDER_COLUMN_NOVO_BUTTON_COMPACT_CLASS}
                            title="Px Competencia"
                            aria-label="Agregar ítem de Px Competencia"
                            onClick={() => setModalPxCompetencia(true)}
                          >
                            <Plus className={TABLE_ROW_ACTION_ICON_CLASS} aria-hidden />
                          </Button>
                        </TableCell>
                        <TableCell className="celda-datos" />
                        <TableCell className="celda-datos" />
                        <TableCell className="celda-datos" />
                        <TableCell className="celda-datos" />
                        <TableCell className="celda-datos" />
                        <TableCell className="celda-datos" />
                        <TableCell className="celda-datos" />
                        <TableCell className="celda-datos" />
                        <TableCell className="celda-datos" />
                        {puedeEditar ? <TableCell className="celda-datos" /> : null}
                      </TableRow>
                      {presentacionCompraId === PRESENTACION_NINGUNA ? (
                        <EmptyTableRow
                          colSpan={columnasItems}
                          message="Elegí una presentación para comparar precios."
                        />
                      ) : itemsVisibles.length === 0 ? (
                        <EmptyTableRow
                          colSpan={columnasItems}
                          message={
                            presentacionCompraId === PRESENTACION_SIN
                              ? "Sin ítems sin presentación."
                              : "Sin ítems en esta presentación. Usá + para agregar."
                          }
                        />
                      ) : (
                        itemsVisibles.map((item) => {
                      const esBase = item.id === idBaseCompra;
                      const diferencia =
                        item.costo != null && costoBaseCompra != null && costoBaseCompra > 0
                          ? fmtDifCxPct(item.costo, costoBaseCompra)
                          : null;
                      const ocupada = quitarPendingId != null || asignarPendingId != null;
                      const difPxItem = difPxPorItem[item.id] ?? 0;
                      const pxObjetivo =
                        pxListaReferencia == null ? null : pxListaConDif(pxListaReferencia, difPxItem);
                      const utilidad = calcMargenSegunPxReferencia(pxObjetivo, item.costo);
                      return (
                        <TableRow key={item.id}>
                          <TableCell className="celda-datos text-center">
                            <button
                              type="button"
                              role="radio"
                              aria-checked={esBase}
                              className="selector-cuadro"
                              disabled={item.costo == null}
                              title={esBase ? "Costo base" : "Usar como costo base"}
                              aria-label={
                                esBase
                                  ? `${item.descripcion || item.id} es el costo base`
                                  : `Usar ${item.descripcion || item.id} como costo base`
                              }
                              onClick={() => setBaseCompraId(item.id)}
                            >
                              {esBase ? <Check className="h-3 w-3 text-primary" aria-hidden /> : null}
                            </button>
                          </TableCell>
                          <TableCell className="celda-datos">{item.proveedorPrefijo}</TableCell>
                          <TableCell className="celda-datos">{item.marca}</TableCell>
                          <TableCell className="celda-datos">{item.descripcion}</TableCell>
                          <TableCell className="celda-datos text-right tabular-nums">
                            {fmtCostoCompra(item.costo)}
                          </TableCell>
                          <TableCell className="celda-datos text-right tabular-nums">
                            {diferencia == null ? null : (
                              <span
                                className="inline-flex items-center justify-end gap-1"
                                aria-label={
                                  diferencia.sentido === "menos"
                                    ? `${diferencia.texto} más barato que el costo base`
                                    : diferencia.sentido === "mas"
                                      ? `${diferencia.texto} más caro que el costo base`
                                      : "Mismo costo que la base"
                                }
                              >
                                {diferencia.sentido === "menos" ? (
                                  <ArrowDown className="size-3.5 shrink-0 text-primary" aria-hidden />
                                ) : null}
                                {diferencia.sentido === "mas" ? (
                                  <ArrowUp className="size-3.5 shrink-0 text-destructive" aria-hidden />
                                ) : null}
                                <span>{diferencia.texto}</span>
                              </span>
                            )}
                          </TableCell>
                          <TableCell className="celda-datos">
                            <div className="factura-cant-stepper">
                              <span className="w-14 shrink-0 text-right tabular-nums">
                                {fmtDifPx(difPxItem)}
                              </span>
                              <BotoneraStepperVertical
                                onAumentar={() => cambiarDifPxItem(item.id, DIF_PX_PASO)}
                                onDisminuir={() => cambiarDifPxItem(item.id, -DIF_PX_PASO)}
                                disabledAumentar={difPxItem >= DIF_PX_MAX}
                                disabledDisminuir={difPxItem <= DIF_PX_MIN}
                                ariaAumentar={`Subir DIF. PX de ${item.descripcion || item.id}`}
                                ariaDisminuir={`Bajar DIF. PX de ${item.descripcion || item.id}`}
                              />
                            </div>
                          </TableCell>
                          <TableCell className="celda-datos text-right tabular-nums">
                            {fmtPorcUtilidad(utilidad)}
                          </TableCell>
                          <TableCell className="celda-datos text-right tabular-nums">
                            {fmtCostoCompra(pxObjetivo)}
                          </TableCell>
                          <TableCell className="celda-datos">
                            {resolverCategoriaMargenPxListas(utilidad, categoriasMc)}
                          </TableCell>
                          {puedeEditar ? (
                            <TableCell className="celda-datos">
                              <div className="flex items-center justify-end">
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon"
                                  className={cn(TABLE_ROW_ICON_BUTTON_FILLED_BRAND_CLASS, "!h-7 !w-7 !p-1")}
                                  title="Quitar"
                                  aria-label={`Quitar ${item.descripcion || item.id}`}
                                  disabled={ocupada}
                                  onClick={() => void quitarItemCompra(item.id)}
                                >
                                  {quitarPendingId === item.id ? (
                                    <Loader2 className={cn(TABLE_ROW_ACTION_ICON_CLASS, "animate-spin")} aria-hidden />
                                  ) : (
                                    <Trash2 className={TABLE_ROW_ACTION_ICON_CLASS} aria-hidden />
                                  )}
                                </Button>
                              </div>
                            </TableCell>
                          ) : null}
                        </TableRow>
                      );
                        })
                      )}
                    </>
                  ) : familias.length === 0 ? (
                    <EmptyTableRow colSpan={columnasItems} message="Sin familias. Usá + para agregar." />
                  ) : (
                    familias.map((familia) => {
                      const ocupada = quitarPendingId != null || guardandoPrioridad;
                      return (
                        <TableRow key={familia.id}>
                          <TableCell className="celda-datos">{familia.marcaNombre}</TableCell>
                          <TableCell className="celda-datos">{familia.familiaNombre}</TableCell>
                          <TableCell className="celda-datos text-right tabular-nums">
                            <span className="inline-flex items-center justify-end gap-1">
                              <span>{fmtPorcUtilidad(familia.porcUtilidadPromedio)}</span>
                              {familia.detallePorc && familia.porcUtilidadPromedio != null ? (
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon-xs"
                                  className="!size-6 !p-0 text-primary"
                                  title="Cómo se calculó"
                                  aria-label={`Cómo se calculó el porcentaje de utilidad de ${familia.familiaNombre}`}
                                  onClick={() => {
                                    if (
                                      familia.detallePorc == null ||
                                      familia.porcUtilidadPromedio == null
                                    ) {
                                      return;
                                    }
                                    setInfoCalculo({
                                      tipo: "porc",
                                      familiaNombre: familia.familiaNombre,
                                      valor: familia.porcUtilidadPromedio,
                                      detalle: familia.detallePorc,
                                    });
                                  }}
                                >
                                  <Info className="size-3.5" aria-hidden />
                                </Button>
                              ) : null}
                            </span>
                          </TableCell>
                          <TableCell className="celda-datos">{familia.categoriaMc}</TableCell>
                          <TableCell className="celda-datos text-right tabular-nums">
                            <span className="inline-flex items-center justify-end gap-1">
                              <span>{fmtMcPonderado(familia.mcPonderado)}</span>
                              {familia.detalleMc && familia.mcPonderado != null ? (
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon-xs"
                                  className="!size-6 !p-0 text-primary"
                                  title="Cómo se calculó"
                                  aria-label={`Cómo se calculó el margen ponderado de ${familia.familiaNombre}`}
                                  onClick={() => {
                                    if (familia.detalleMc == null || familia.mcPonderado == null) {
                                      return;
                                    }
                                    setInfoCalculo({
                                      tipo: "mc",
                                      familiaNombre: familia.familiaNombre,
                                      valor: familia.mcPonderado,
                                      detalle: familia.detalleMc,
                                    });
                                  }}
                                >
                                  <Info className="size-3.5" aria-hidden />
                                </Button>
                              ) : null}
                            </span>
                          </TableCell>
                          {puedeEditar ? (
                            <TableCell className="celda-datos">
                              <div className="flex items-center justify-end gap-0.5">
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon"
                                  className={cn(TABLE_ROW_ICON_BUTTON_FILLED_BRAND_CLASS, "!h-7 !w-7 !p-1")}
                                  title={
                                    familia.prioridadEstrategica == null
                                      ? "Prioridad estratégica"
                                      : `Prioridad estratégica ${familia.prioridadEstrategica}`
                                  }
                                  aria-label={`Editar la prioridad estratégica de ${familia.familiaNombre}`}
                                  disabled={ocupada}
                                  onClick={() => setPrioridadEditando(familia)}
                                >
                                  <Pencil className={TABLE_ROW_ACTION_ICON_CLASS} aria-hidden />
                                </Button>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon"
                                  className={cn(TABLE_ROW_ICON_BUTTON_FILLED_BRAND_CLASS, "!h-7 !w-7 !p-1")}
                                  title="Quitar"
                                  aria-label={`Quitar ${familia.familiaNombre}`}
                                  disabled={ocupada}
                                  onClick={() => void quitarFamilia(familia.id)}
                                >
                                  {quitarPendingId === familia.id ? (
                                    <Loader2 className={cn(TABLE_ROW_ACTION_ICON_CLASS, "animate-spin")} aria-hidden />
                                  ) : (
                                    <Trash2 className={TABLE_ROW_ACTION_ICON_CLASS} aria-hidden />
                                  )}
                                </Button>
                              </div>
                            </TableCell>
                          ) : null}
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </div>
          </Card>
        </div>
      </ClassicFilteredTableLayout>
      <NuevaCombinacionAnalisisCatModal
        open={modalCombinacion}
        titulo={combinacionEditandoId ? "EDITAR COMBINACIÓN" : "NUEVA COMBINACIÓN"}
        onOpenChange={(abierto) => {
          setModalCombinacion(abierto);
          if (!abierto) setCombinacionEditandoId(null);
        }}
        atributosOpcionales
        rubros={rubrosCombo}
        subrubros={subrubrosCombo}
        colores={coloresCombo}
        calidades={calidades}
        rubroId={rubroComboId}
        subrubroId={subrubroComboId}
        colorId={colorComboId}
        terminacion={terminacionCombo}
        calidadId={calidadComboId}
        cargandoRubros={cargandoRubrosCombo}
        cargandoSubrubros={cargandoSubrubrosCombo}
        pending={guardandoCombinacion}
        onElegirRubro={(id) => void elegirRubroCombo(id)}
        onElegirSubrubro={setSubrubroComboId}
        onElegirColor={setColorComboId}
        onElegirTerminacion={setTerminacionCombo}
        onElegirCalidad={setCalidadComboId}
        mostrarPresentaciones={esCompra && combinacionEditandoId != null}
        presentaciones={presentaciones}
        presentacionIds={presentacionComboIds}
        onElegirPresentaciones={setPresentacionComboIds}
        onGuardar={() => void guardarCombinacion()}
      />
      <AgregarFamiliaAnalisisCatModal
        open={modalFamilia}
        onOpenChange={setModalFamilia}
        rubroNombre={comparacion?.rubro.nombre ?? ""}
        subrubroNombre={comparacion?.subrubro?.nombre ?? ""}
        familias={disponibles}
        cargando={cargandoDisponibles}
        pendingId={asignarPendingId}
        onElegir={(id) => void confirmarFamilia(id)}
      />
      <AgregarItemCompraAnalisisCatModal
        open={modalItemCompra}
        onOpenChange={setModalItemCompra}
        combinacionId={comparacion?.id ?? ""}
        titulo={comparacion?.texto ?? ""}
        pendingId={asignarPendingId}
        onElegir={(codExt) => void confirmarItemCompra(codExt)}
      />
      <PrioridadEstrategicaAnalisisCatModal
        open={prioridadEditando != null}
        familiaNombre={prioridadEditando?.familiaNombre ?? ""}
        valorInicial={prioridadEditando?.prioridadEstrategica ?? null}
        pending={guardandoPrioridad}
        onOpenChange={(abierto) => {
          if (!abierto) setPrioridadEditando(null);
        }}
        onGuardar={(prioridad) => void guardarPrioridadEstrategica(prioridad)}
      />
      <DetalleCalculoFamiliaAnalisisCatModal
        info={infoCalculo}
        onOpenChange={(abierto) => {
          if (!abierto) setInfoCalculo(null);
        }}
      />
      {esCompra ? (
        <PxCompetenciaReferenciaModal
          open={modalPxCompetencia}
          onOpenChange={setModalPxCompetencia}
          items={referenciasPxCompetencia}
          onElegir={(item) => void elegirReferenciaPx(item)}
        />
      ) : null}
    </>
  );
}
