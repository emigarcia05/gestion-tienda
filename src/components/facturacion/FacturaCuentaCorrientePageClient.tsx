"use client";

import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { CircleDollarSign, Eye, FileText, Package, Share2, Users, Wallet } from "lucide-react";
import { toast } from "sonner";
import {
  buscarClientesFacturaAction,
  compartirLinkCuentaCorrienteAction,
  listarClientesConSaldoCuentaCorrienteAction,
  obtenerCuentaCorrienteClienteAction,
} from "@/actions/factura";
import {
  obtenerCuentaCorrientePublicaAction,
  obtenerDetalleCobroComprobantePublicoAction,
  obtenerFacturaComprobantePdfPublicoAction,
} from "@/actions/cuentaCorrientePublica";
import FilterBar, {
  FILTER_SELECT_WRAPPER_CLASS,
  FilaFiltrosDesplegables,
  FilterRowSearch,
  FiltroIndividualContainer,
  INPUT_FILTER_CLASS,
  LimpiarFiltrosButton,
  SELECT_TRIGGER_FILTER_CLASS,
} from "@/components/FilterBar";
import FacturaCobroDetalleModal from "@/components/facturacion/FacturaCobroDetalleModal";
import FacturaComprobanteCobrosModal from "@/components/facturacion/FacturaComprobanteCobrosModal";
import FacturaComprobanteDetalleModal from "@/components/facturacion/FacturaComprobanteDetalleModal";
import FacturaComprobantePdfAccionModal from "@/components/facturacion/FacturaComprobantePdfAccionModal";
import FacturaPagoCuentaCorrienteModal from "@/components/facturacion/FacturaPagoCuentaCorrienteModal";
import ClassicFilteredTableLayout from "@/components/shared/ClassicFilteredTableLayout";
import FiltroBusquedaInput from "@/components/shared/FiltroBusquedaInput";
import FiltroRangoFechasCalendarioModal from "@/components/shared/FiltroRangoFechasCalendarioModal";
import ModalMicroLabel from "@/components/shared/ModalMicroLabel";
import ToolbarActionButton from "@/components/shared/ToolbarActionButton";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  EmptyTableRow,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  etiquetaClienteListado,
  etiquetaNombreProyecto,
  nombrePintorAsociadoCliente,
  type ClienteListaItem,
} from "@/lib/envios";
import {
  CUENTA_CORRIENTE_MOVIMIENTO_LABELS,
  CUENTA_CORRIENTE_PRODUCTO_TIPO_LABELS,
  FACTURA_BUSQUEDA_CLIENTES_MIN_CHARS,
  FACTURA_BUSQUEDA_CLIENTES_TAKE,
  comprobantesConProductoCuentaCorriente,
  filtrarMovimientosCuentaCorriente,
  lineaProductoCoincideFiltroCc,
  resumenIndicadoresCuentaCorriente,
  totalesPorItemCuentaCorriente,
  type ClienteConSaldoCuentaCorriente,
  type CuentaCorrienteAlcancePintor,
  type CuentaCorrienteClienteDatos,
  type CuentaCorrienteClienteMovimiento,
  type CuentaCorrienteProductoLinea,
  type FiltroPeriodoCuentaCorriente,
  type FiltroProductoCuentaCorriente,
  type FiltroSaldoCuentaCorriente,
  type FiltroSaldoVencidoCuentaCorriente,
  type FiltroTipoCuentaCorriente,
} from "@/lib/factura";
import {
  formatHhMmArgentina,
  formatIsoYmdDdMmYyyyArgentina,
} from "@/lib/fechaArgentina";
import { fmtCantidad, fmtCelda, fmtPrecio } from "@/lib/format";
import { useFiltrosConBusqueda } from "@/lib/hooks/useFiltrosConBusqueda";
import {
  TABLE_ROW_ACTION_ICON_CLASS,
  TABLE_ROW_CELL_ICON_ACTIONS_FLEX_CLASS,
  TABLE_ROW_ICON_BUTTON_FILLED_BRAND_CLASS,
  TYPEAHEAD_LISTBOX_ANCHOR_CLASS,
  TYPEAHEAD_LISTBOX_ANCHOR_OPEN_CLASS,
  TYPEAHEAD_LISTBOX_BODY_SCROLL_CLASS,
  TYPEAHEAD_LISTBOX_CELL_CLASS,
  TYPEAHEAD_LISTBOX_HEADER_CLASS,
  TYPEAHEAD_LISTBOX_OPTION_ACTIVE_CLASS,
  TYPEAHEAD_LISTBOX_OPTION_ROW_CLASS,
  TYPEAHEAD_LISTBOX_OPTION_ROW_CLIENTES_CLASS,
  TYPEAHEAD_LISTBOX_PANEL_CLASS,
  TYPEAHEAD_LISTBOX_PANEL_HEIGHT_CLASS,
  TYPEAHEAD_LISTBOX_PANEL_WIDER_THAN_INPUT_CLASS,
  TYPEAHEAD_LISTBOX_UL_CLASS,
} from "@/lib/ui-classes";
import { cn } from "@/lib/utils";
import type { CuentaCorrientePublicaSesion } from "@/lib/cuentaCorrientePublica";

const COL_SPAN = 6;
const COL_SPAN_PRODUCTOS = 4;
const COL_SPAN_TOTALES_ITEM = 2;
const COL_SPAN_CLIENTES_SALDO = 3;
const FILTRO_CC_TODOS = "todos";
const PERIODO_RANGO = "rango";
type VistaCuentaCorriente = "comprobantes" | "productos" | "clientes_saldo";

const FILA_BUSQUEDA_CLIENTES_GRID =
  "grid w-full grid-cols-[minmax(0,1fr)_minmax(0,1fr)_6.5rem] items-center justify-items-stretch gap-1.5 px-2";

export default function FacturaCuentaCorrientePageClient({
  marcasCatalogo,
  rubrosCatalogo,
  visorPublico = null,
  clienteInicial = null,
}: {
  marcasCatalogo: string[];
  rubrosCatalogo: string[];
  /** Cliente de `?cliente=` (link desde Lista Clientes). */
  clienteInicial?: ClienteListaItem | null;
  visorPublico?: {
    token: string;
    sesion: CuentaCorrientePublicaSesion;
  } | null;
}) {
  const listboxId = useId();
  const wrapRef = useRef<HTMLDivElement>(null);
  const clienteIdRef = useRef<string | null>(null);
  const [sugerencias, setSugerencias] = useState<ClienteListaItem[]>([]);
  const [loadingClientes, setLoadingClientes] = useState(false);
  const [abierto, setAbierto] = useState(false);
  const [highlight, setHighlight] = useState(0);
  const [clienteId, setClienteId] = useState<string | null>(null);
  const [clienteSeleccionado, setClienteSeleccionado] =
    useState<ClienteListaItem | null>(null);
  const [proyectoFiltroId, setProyectoFiltroId] = useState<string | null>(null);
  const [movimientos, setMovimientos] = useState<
    CuentaCorrienteClienteMovimiento[]
  >([]);
  const [productos, setProductos] = useState<CuentaCorrienteProductoLinea[]>(
    []
  );
  const [vista, setVista] = useState<VistaCuentaCorriente>("comprobantes");
  const [filtroMarca, setFiltroMarca] = useState("");
  const [filtroRubro, setFiltroRubro] = useState("");
  const [qDescDebounced, setQDescDebounced] = useState("");
  const [loadingLedger, setLoadingLedger] = useState(false);
  const [detalleId, setDetalleId] = useState<string | null>(null);
  const [cobroId, setCobroId] = useState<string | null>(null);
  const [cobroVentaId, setCobroVentaId] = useState<string | null>(null);
  const [cobroVentaNro, setCobroVentaNro] = useState("");
  const [cobroVentaEsNc, setCobroVentaEsNc] = useState(false);
  const [pdfId, setPdfId] = useState<string | null>(null);
  const [pdfNro, setPdfNro] = useState("");
  const [periodo, setPeriodo] =
    useState<FiltroPeriodoCuentaCorriente>(FILTRO_CC_TODOS);
  const [rangoDesde, setRangoDesde] = useState("");
  const [rangoHasta, setRangoHasta] = useState("");
  const [rangoModalOpen, setRangoModalOpen] = useState(false);
  const [filtroTipo, setFiltroTipo] =
    useState<FiltroTipoCuentaCorriente>(FILTRO_CC_TODOS);
  const [filtroSaldo, setFiltroSaldo] =
    useState<FiltroSaldoCuentaCorriente>(FILTRO_CC_TODOS);
  const [filtroSaldoVencido, setFiltroSaldoVencido] =
    useState<FiltroSaldoVencidoCuentaCorriente>(FILTRO_CC_TODOS);
  const [clientesConSaldo, setClientesConSaldo] = useState<
    ClienteConSaldoCuentaCorriente[]
  >([]);
  const [loadingClientesSaldo, setLoadingClientesSaldo] = useState(false);
  const [compartiendo, setCompartiendo] = useState(false);
  const [alcancePintor, setAlcancePintor] = useState<
    CuentaCorrienteAlcancePintor[] | null
  >(null);
  const [pagoCcOpen, setPagoCcOpen] = useState(false);
  const [totalesItemVista, setTotalesItemVista] = useState(false);
  const esPublico = visorPublico != null;

  const fetchSugerencias = useCallback(async (value: string) => {
    if (clienteIdRef.current != null) return;
    const qTrim = value.trim();
    if (qTrim.length < FACTURA_BUSQUEDA_CLIENTES_MIN_CHARS) {
      setSugerencias([]);
      setLoadingClientes(false);
      return;
    }
    setLoadingClientes(true);
    const res = await buscarClientesFacturaAction({
      q: qTrim,
      take: FACTURA_BUSQUEDA_CLIENTES_TAKE,
    });
    if (clienteIdRef.current != null) {
      setLoadingClientes(false);
      return;
    }
    setLoadingClientes(false);
    if (!res.ok) {
      toast.error(res.error ?? "No se pudieron buscar clientes.");
      setSugerencias([]);
      return;
    }
    setSugerencias(res.data.items);
    setHighlight(0);
  }, []);

  const [qClienteFijado, setQClienteFijado] = useState("");
  const { q, setQ, handleQChange, isDebouncing, ref: searchRef } =
    useFiltrosConBusqueda({
      qActual: qClienteFijado,
      debounceMs: 300,
      onDebouncedSearch: (value) => {
        void fetchSugerencias(value);
      },
    });
  const {
    q: qDesc,
    setQ: setQDesc,
    handleQChange: handleQDescChange,
    isDebouncing: isDebouncingDesc,
    ref: searchDescRef,
  } = useFiltrosConBusqueda({
    qActual: qDescDebounced,
    debounceMs: 300,
    onDebouncedSearch: setQDescDebounced,
  });

  const puedeBuscar = q.trim().length >= FACTURA_BUSQUEDA_CLIENTES_MIN_CHARS;

  const filtroProducto = useMemo<FiltroProductoCuentaCorriente>(
    () => ({ marca: filtroMarca, rubro: filtroRubro, q: qDescDebounced }),
    [filtroMarca, filtroRubro, qDescDebounced]
  );

  const comprobantesConProducto = useMemo(
    () => comprobantesConProductoCuentaCorriente(productos, filtroProducto),
    [productos, filtroProducto]
  );

  const movimientosFiltrados = useMemo(
    () =>
      filtrarMovimientosCuentaCorriente(movimientos, {
        periodo,
        rangoDesde,
        rangoHasta,
        tipo: filtroTipo,
        saldo: filtroSaldo,
        saldoVencido: filtroSaldoVencido,
        proyectoId: proyectoFiltroId,
        comprobantesConProducto,
      }),
    [
      movimientos,
      periodo,
      rangoDesde,
      rangoHasta,
      filtroTipo,
      filtroSaldo,
      filtroSaldoVencido,
      proyectoFiltroId,
      comprobantesConProducto,
    ]
  );

  const indicadores = useMemo(
    () => resumenIndicadoresCuentaCorriente(movimientosFiltrados),
    [movimientosFiltrados]
  );

  const marcasOpciones = marcasCatalogo;
  const rubrosOpciones = rubrosCatalogo;

  const productosFiltrados = useMemo(() => {
    return productos.filter((p) => {
      if (periodo === PERIODO_RANGO) {
        if (!rangoDesde || !rangoHasta) return false;
        if (p.fechaIso < rangoDesde || p.fechaIso > rangoHasta) return false;
      }
      if (proyectoFiltroId && p.proyectoId !== proyectoFiltroId) return false;
      return lineaProductoCoincideFiltroCc(p, filtroProducto);
    });
  }, [
    productos,
    periodo,
    rangoDesde,
    rangoHasta,
    proyectoFiltroId,
    filtroProducto,
  ]);

  const totalesPorItem = useMemo(
    () => totalesPorItemCuentaCorriente(productosFiltrados),
    [productosFiltrados]
  );

  const esVistaProductos = vista === "productos";
  const esVistaClientesSaldo = vista === "clientes_saldo";
  const esVistaComprobantes = vista === "comprobantes";
  const clientesConSaldoFiltrados = useMemo(() => {
    if (filtroSaldoVencido !== "si") return clientesConSaldo;
    return clientesConSaldo.filter((item) => item.saldoVencido > 0.009);
  }, [clientesConSaldo, filtroSaldoVencido]);
  const proyectosCliente = clienteSeleccionado?.proyectos ?? [];
  const modoPintorPublico =
    esPublico && (visorPublico?.sesion.cuentas.length ?? 0) > 1;
  const modoPintor = modoPintorPublico || (alcancePintor?.length ?? 0) > 1;
  const cuentasDelPintor = modoPintorPublico
    ? (visorPublico?.sesion.cuentas ?? [])
    : (alcancePintor ?? []);
  const etiquetaPintorSoloLectura =
    visorPublico?.sesion.cuentas.find((c) => c.id === visorPublico.sesion.titularId)
      ?.etiqueta ?? "";

  useEffect(() => {
    function onDocPointerDown(e: PointerEvent) {
      const wrap = wrapRef.current;
      if (!wrap || !(e.target instanceof Node) || wrap.contains(e.target)) {
        return;
      }
      setAbierto(false);
    }
    document.addEventListener("pointerdown", onDocPointerDown);
    return () => document.removeEventListener("pointerdown", onDocPointerDown);
  }, []);

  async function cargarLedger(
    id: string
  ): Promise<CuentaCorrienteClienteDatos | null> {
    setLoadingLedger(true);
    const res = visorPublico
      ? await obtenerCuentaCorrientePublicaAction({
          token: visorPublico.token,
          clienteId: id,
        })
      : await obtenerCuentaCorrienteClienteAction({ clienteId: id });
    setLoadingLedger(false);
    if (!res.ok) {
      toast.error(res.error ?? "No se pudo cargar la cuenta corriente.");
      setMovimientos([]);
      setProductos([]);
      return null;
    }
    setClienteSeleccionado(res.data.cliente);
    setMovimientos(res.data.movimientos);
    setProductos(res.data.productos);
    return res.data;
  }

  /** El hook repone `qActual` si el input no tiene foco: fijar ambos para que el nombre quede. */
  function fijarTextoCliente(texto: string) {
    setQClienteFijado(texto);
    setQ(texto);
  }

  function aplicarCliente(item: ClienteListaItem) {
    clienteIdRef.current = item.id;
    setClienteId(item.id);
    setClienteSeleccionado(item);
    setProyectoFiltroId(null);
    fijarTextoCliente(etiquetaClienteListado(item));
    setAbierto(false);
    setSugerencias([]);
    setAlcancePintor(null);
    void cargarLedger(item.id).then((data) => {
      if (clienteIdRef.current !== item.id) return;
      setAlcancePintor(data?.alcancePintor ?? null);
    });
  }

  function seleccionarCuentaPublica(id: string) {
    const cuentas = visorPublico?.sesion.cuentas ?? [];
    const cuenta = cuentas.find((c) => c.id === id);
    clienteIdRef.current = id;
    setClienteId(id);
    setClienteSeleccionado(null);
    setProyectoFiltroId(null);
    if (cuentas.length <= 1) {
      fijarTextoCliente(cuenta?.etiqueta ?? "");
    }
    void cargarLedger(id);
  }

  function seleccionarClienteDelPintor(id: string) {
    if (!alcancePintor?.some((c) => c.id === id)) return;
    clienteIdRef.current = id;
    setClienteId(id);
    setClienteSeleccionado(null);
    setProyectoFiltroId(null);
    void cargarLedger(id);
  }

  function abrirCuentaDeCliente(fila: ClienteConSaldoCuentaCorriente) {
    clienteIdRef.current = fila.id;
    setClienteId(fila.id);
    setClienteSeleccionado(null);
    setProyectoFiltroId(null);
    fijarTextoCliente(fila.etiqueta);
    setAbierto(false);
    setSugerencias([]);
    setTotalesItemVista(false);
    setVista("comprobantes");
    setAlcancePintor(null);
    void cargarLedger(fila.id).then((data) => {
      if (clienteIdRef.current !== fila.id) return;
      setAlcancePintor(data?.alcancePintor ?? null);
    });
  }

  useEffect(() => {
    if (!visorPublico) return;
    seleccionarCuentaPublica(visorPublico.sesion.titularId);
    // Solo al montar el visor público.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visorPublico?.token]);

  useEffect(() => {
    if (visorPublico || !clienteInicial) return;
    aplicarCliente(clienteInicial);
    // Solo cuando cambia el cliente de la URL.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clienteInicial?.id]);

  useEffect(() => {
    if (vista !== "clientes_saldo" || esPublico) return;
    let cancelled = false;
    queueMicrotask(() => {
      if (!cancelled) setLoadingClientesSaldo(true);
    });
    void listarClientesConSaldoCuentaCorrienteAction().then((res) => {
      if (cancelled) return;
      setLoadingClientesSaldo(false);
      if (!res.ok) {
        toast.error(res.error);
        setClientesConSaldo([]);
        return;
      }
      setClientesConSaldo(res.data);
    });
    return () => {
      cancelled = true;
    };
  }, [vista, esPublico]);

  async function compartirLink() {
    if (clienteId == null) {
      toast.error("BUSCÁ UN CLIENTE.");
      return;
    }
    setCompartiendo(true);
    const res = await compartirLinkCuentaCorrienteAction({ clienteId });
    setCompartiendo(false);
    if (!res.ok) {
      toast.error(res.error ?? "No se pudo generar el link.");
      return;
    }
    const url = `${window.location.origin}${res.data.path}`;
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Link copiado.");
    } catch {
      toast.error("No se pudo copiar el link.");
    }
  }

  function limpiarPeriodo() {
    setPeriodo(FILTRO_CC_TODOS);
    setRangoDesde("");
    setRangoHasta("");
  }

  function onPeriodoChange(value: string) {
    if (value === PERIODO_RANGO) {
      setRangoModalOpen(true);
      return;
    }
    if (value !== FILTRO_CC_TODOS) return;
    setRangoDesde("");
    setRangoHasta("");
    setPeriodo(FILTRO_CC_TODOS);
  }

  function limpiarFiltros() {
    if (!esPublico) {
      clienteIdRef.current = null;
      fijarTextoCliente("");
      setClienteId(null);
      setClienteSeleccionado(null);
      setProyectoFiltroId(null);
      setAlcancePintor(null);
      setMovimientos([]);
      setProductos([]);
      setSugerencias([]);
      setAbierto(false);
    }
    limpiarPeriodo();
    setFiltroTipo(FILTRO_CC_TODOS);
    setFiltroSaldo(FILTRO_CC_TODOS);
    setFiltroSaldoVencido(FILTRO_CC_TODOS);
    setFiltroMarca("");
    setFiltroRubro("");
    setQDesc("");
    setQDescDebounced("");
  }

  function onQChange(next: string) {
    const value = next.toLocaleUpperCase("es-AR");
    if (clienteId != null) {
      clienteIdRef.current = null;
      setClienteId(null);
      setClienteSeleccionado(null);
      setProyectoFiltroId(null);
      setAlcancePintor(null);
      setMovimientos([]);
      setProductos([]);
      setQClienteFijado("");
    }
    handleQChange(value);
    if (value.trim().length < FACTURA_BUSQUEDA_CLIENTES_MIN_CHARS) {
      setAbierto(false);
      setSugerencias([]);
      setLoadingClientes(false);
      return;
    }
    setAbierto(true);
  }

  const vacioMensaje =
    esVistaClientesSaldo
      ? loadingClientesSaldo
        ? "CARGANDO…"
        : "NO HAY CLIENTES CON SALDO."
      : clienteId == null
      ? esPublico
        ? "CARGANDO…"
        : "BUSCÁ UN CLIENTE."
      : loadingLedger
        ? "CARGANDO…"
        : esVistaProductos
          ? "NO HAY PRODUCTOS."
          : "NO HAY MOVIMIENTOS.";

  const tokenPublico = visorPublico?.token;
  const obtenerPdfVisor = useCallback(
    (input: { id: string }) =>
      tokenPublico
        ? obtenerFacturaComprobantePdfPublicoAction({
            token: tokenPublico,
            id: input.id,
          })
        : Promise.resolve({ ok: false as const, error: "Sin sesión." }),
    [tokenPublico]
  );

  const obtenerCobroVisor = useCallback(
    (input: { id: string }) =>
      tokenPublico
        ? obtenerDetalleCobroComprobantePublicoAction({
            token: tokenPublico,
            id: input.id,
          })
        : Promise.resolve({ ok: false as const, error: "Sin sesión." }),
    [tokenPublico]
  );

  const filtroFecha = (
    <FiltroIndividualContainer
      activo={periodo !== FILTRO_CC_TODOS}
      onLimpiar={limpiarPeriodo}
      className={FILTER_SELECT_WRAPPER_CLASS}
    >
      <Select
        value={periodo === PERIODO_RANGO ? PERIODO_RANGO : ""}
        onValueChange={onPeriodoChange}
      >
        <SelectTrigger className={cn(SELECT_TRIGGER_FILTER_CLASS, "w-full")}>
          {periodo === PERIODO_RANGO && rangoDesde && rangoHasta ? (
            <span data-slot="select-value" className="truncate">
              {`${formatIsoYmdDdMmYyyyArgentina(rangoDesde)} - ${formatIsoYmdDdMmYyyyArgentina(rangoHasta)}`}
            </span>
          ) : (
            <span data-slot="select-value">FECHA</span>
          )}
        </SelectTrigger>
        <SelectContent
          className="select-content-filtro"
          position="popper"
          side="bottom"
          align="start"
        >
          <SelectItem
            value={PERIODO_RANGO}
            onPointerDown={() => {
              queueMicrotask(() => setRangoModalOpen(true));
            }}
          >
            RANGO PERSONALIZADO
          </SelectItem>
        </SelectContent>
      </Select>
    </FiltroIndividualContainer>
  );

  const filtroSaldoVencidoSelect = (
    <FiltroIndividualContainer
      activo={filtroSaldoVencido !== FILTRO_CC_TODOS}
      onLimpiar={() => setFiltroSaldoVencido(FILTRO_CC_TODOS)}
      className={FILTER_SELECT_WRAPPER_CLASS}
    >
      <Select
        value={filtroSaldoVencido === FILTRO_CC_TODOS ? undefined : filtroSaldoVencido}
        onValueChange={(value) => {
          if (value === "si") setFiltroSaldoVencido(value);
        }}
      >
        <SelectTrigger className={cn(SELECT_TRIGGER_FILTER_CLASS, "w-full")}>
          <SelectValue placeholder="SALDO VENCIDO" />
        </SelectTrigger>
        <SelectContent
          className="select-content-filtro"
          position="popper"
          side="bottom"
          align="start"
        >
          <SelectItem value="si">SI</SelectItem>
        </SelectContent>
      </Select>
    </FiltroIndividualContainer>
  );

  const filtroMarcaSelect = (
    <FiltroIndividualContainer
      activo={Boolean(filtroMarca)}
      onLimpiar={() => setFiltroMarca("")}
      className={FILTER_SELECT_WRAPPER_CLASS}
    >
      <Select value={filtroMarca || undefined} onValueChange={setFiltroMarca}>
        <SelectTrigger className={cn(SELECT_TRIGGER_FILTER_CLASS, "w-full")}>
          <SelectValue placeholder="MARCA" />
        </SelectTrigger>
        <SelectContent
          className="select-content-filtro"
          position="popper"
          side="bottom"
          align="start"
        >
          {marcasOpciones.map((m) => (
            <SelectItem key={m} value={m}>
              {m.toLocaleUpperCase("es-AR")}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </FiltroIndividualContainer>
  );

  const filtroRubroSelect = (
    <FiltroIndividualContainer
      activo={Boolean(filtroRubro)}
      onLimpiar={() => setFiltroRubro("")}
      className={FILTER_SELECT_WRAPPER_CLASS}
    >
      <Select value={filtroRubro || undefined} onValueChange={setFiltroRubro}>
        <SelectTrigger className={cn(SELECT_TRIGGER_FILTER_CLASS, "w-full")}>
          <SelectValue placeholder="RUBRO" />
        </SelectTrigger>
        <SelectContent
          className="select-content-filtro"
          position="popper"
          side="bottom"
          align="start"
        >
          {rubrosOpciones.map((r) => (
            <SelectItem key={r} value={r}>
              {r.toLocaleUpperCase("es-AR")}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </FiltroIndividualContainer>
  );

  const filtroDescripcionInput = (
    <FiltroBusquedaInput
      id="filtro-cuenta-corriente-descripcion"
      placeholder="BUSCAR POR DESCRIPCIÓN…"
      value={qDesc}
      onChange={handleQDescChange}
      isDebouncing={isDebouncingDesc}
      inputRef={searchDescRef}
    />
  );

  return (
    <>
      <ClassicFilteredTableLayout
        title="Clientes"
        subtitle="Cuenta Corrientes"
        contentWidth="full"
        actions={
          <>
            <ToolbarActionButton
              label={
                esVistaProductos ? "Detalle de Comprobantes" : "Detalle de Productos"
              }
              icon={esVistaProductos ? <FileText /> : <Package />}
              className="w-full justify-start"
              onClick={() => {
                setTotalesItemVista(false);
                setVista(esVistaProductos ? "comprobantes" : "productos");
              }}
            />
            {esPublico ? null : (
              <ToolbarActionButton
                label="Pago Cuenta Corriente"
                icon={<Wallet />}
                className="w-full justify-start"
                disabled={clienteId == null}
                onClick={() => setPagoCcOpen(true)}
              />
            )}
            {esPublico || clienteInicial != null ? null : (
              <ToolbarActionButton
                label="Clientes con Saldo"
                icon={<Users />}
                aria-pressed={esVistaClientesSaldo}
                className="w-full justify-start"
                onClick={() => {
                  setTotalesItemVista(false);
                  setVista("clientes_saldo");
                }}
              />
            )}
            {esPublico ? null : (
              <ToolbarActionButton
                label="Compartir Cuenta Corriente"
                icon={<Share2 />}
                className="w-full justify-start"
                disabled={clienteId == null}
                loading={compartiendo}
                onClick={() => void compartirLink()}
              />
            )}
          </>
        }
        filters={
          <div className="filtros-doble-bloque-compacto">
          <FilterBar className="filtros-contenedor-tienda bg-card">
            <div className="flex w-full min-w-0 items-end gap-3">
              <div className="flex min-w-0 flex-1 items-end gap-3">
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <ModalMicroLabel>{modoPintor ? "PINTOR" : "CLIENTE"}</ModalMicroLabel>
              <FilterRowSearch className="w-full max-w-none">
                {esPublico ? (
                  <Input
                    readOnly
                    value={modoPintor ? etiquetaPintorSoloLectura : q}
                    className={cn("w-full", INPUT_FILTER_CLASS)}
                    aria-label={modoPintor ? "Pintor" : "Cliente"}
                  />
                ) : (
                <div
                  ref={wrapRef}
                  className={cn(
                    TYPEAHEAD_LISTBOX_ANCHOR_CLASS,
                    abierto &&
                      puedeBuscar &&
                      TYPEAHEAD_LISTBOX_ANCHOR_OPEN_CLASS
                  )}
                >
                  <Input
                    ref={searchRef}
                    id="filtro-cuenta-corriente-cliente"
                    type="text"
                    autoComplete="off"
                    role="combobox"
                    aria-expanded={abierto && puedeBuscar}
                    aria-controls={listboxId}
                    placeholder="BUSCAR CLIENTE..."
                    value={q}
                    onChange={(e) => onQChange(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "ArrowDown" && sugerencias.length > 0) {
                        e.preventDefault();
                        setAbierto(true);
                        setHighlight((h) => (h + 1) % sugerencias.length);
                        return;
                      }
                      if (e.key === "ArrowUp" && sugerencias.length > 0) {
                        e.preventDefault();
                        setAbierto(true);
                        setHighlight(
                          (h) =>
                            (h - 1 + sugerencias.length) % sugerencias.length
                        );
                        return;
                      }
                      if (e.key === "Enter" && sugerencias[highlight]) {
                        e.preventDefault();
                        aplicarCliente(sugerencias[highlight]!);
                        return;
                      }
                      if (e.key === "Escape") {
                        setAbierto(false);
                      }
                    }}
                    onFocus={() => {
                      if (puedeBuscar) setAbierto(true);
                    }}
                    className={cn("w-full", INPUT_FILTER_CLASS)}
                  />
                  {abierto && puedeBuscar ? (
                    <div
                      id={listboxId}
                      role="listbox"
                      className={cn(
                        TYPEAHEAD_LISTBOX_PANEL_CLASS,
                        TYPEAHEAD_LISTBOX_PANEL_HEIGHT_CLASS,
                        TYPEAHEAD_LISTBOX_PANEL_WIDER_THAN_INPUT_CLASS
                      )}
                    >
                      {loadingClientes || isDebouncing ? (
                        <p className="px-3 py-3 text-sm text-muted-foreground">
                          Buscando…
                        </p>
                      ) : sugerencias.length === 0 ? (
                        <p className="px-3 py-3 text-sm text-muted-foreground">
                          Sin resultados.
                        </p>
                      ) : (
                        <div className={TYPEAHEAD_LISTBOX_BODY_SCROLL_CLASS}>
                          <div
                            className={cn(
                              FILA_BUSQUEDA_CLIENTES_GRID,
                              TYPEAHEAD_LISTBOX_HEADER_CLASS
                            )}
                            aria-hidden
                          >
                            <span className={TYPEAHEAD_LISTBOX_CELL_CLASS}>
                              CLIENTE
                            </span>
                            <span className={TYPEAHEAD_LISTBOX_CELL_CLASS}>
                              PINTOR
                            </span>
                            <span className={TYPEAHEAD_LISTBOX_CELL_CLASS}>
                              SALDO
                            </span>
                          </div>
                          <ul
                            className={cn(
                              TYPEAHEAD_LISTBOX_UL_CLASS,
                              "flex-none overflow-visible"
                            )}
                          >
                            {sugerencias.map((item, idx) => {
                              const activo = idx === highlight;
                              return (
                                <li
                                  key={item.id}
                                  role="option"
                                  aria-selected={activo}
                                >
                                  <div
                                    role="button"
                                    tabIndex={-1}
                                    className={cn(
                                      FILA_BUSQUEDA_CLIENTES_GRID,
                                      TYPEAHEAD_LISTBOX_OPTION_ROW_CLASS,
                                      TYPEAHEAD_LISTBOX_OPTION_ROW_CLIENTES_CLASS,
                                      activo &&
                                        TYPEAHEAD_LISTBOX_OPTION_ACTIVE_CLASS
                                    )}
                                    onMouseEnter={() => setHighlight(idx)}
                                    onPointerDown={(e) => e.preventDefault()}
                                    onClick={() => aplicarCliente(item)}
                                  >
                                    <span
                                      className={cn(
                                        TYPEAHEAD_LISTBOX_CELL_CLASS,
                                        "text-foreground"
                                      )}
                                    >
                                      {etiquetaClienteListado(item)}
                                    </span>
                                    <span className={TYPEAHEAD_LISTBOX_CELL_CLASS}>
                                      {fmtCelda(
                                        nombrePintorAsociadoCliente(item) ?? ""
                                      )}
                                    </span>
                                    <span
                                      className={cn(
                                        TYPEAHEAD_LISTBOX_CELL_CLASS,
                                        "tabular-nums text-foreground"
                                      )}
                                    >
                                      {`$${fmtPrecio(item.saldoCuentaCorriente)}`}
                                    </span>
                                  </div>
                                </li>
                              );
                            })}
                          </ul>
                        </div>
                      )}
                    </div>
                  ) : null}
                </div>
                )}
              </FilterRowSearch>
              </div>
              {modoPintor ? (
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <ModalMicroLabel>CLIENTES</ModalMicroLabel>
                  <Select
                    value={clienteId ?? undefined}
                    onValueChange={
                      esPublico
                        ? seleccionarCuentaPublica
                        : seleccionarClienteDelPintor
                    }
                  >
                    <SelectTrigger className={cn(SELECT_TRIGGER_FILTER_CLASS, "w-full")}>
                      <SelectValue placeholder="CLIENTES" />
                    </SelectTrigger>
                    <SelectContent
                      className="select-content-filtro"
                      position="popper"
                      side="bottom"
                      align="start"
                    >
                      {cuentasDelPintor.map((c) => (
                        <SelectItem key={c.id} value={c.id}>
                          {c.etiqueta}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              ) : null}
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <ModalMicroLabel>PROYECTOS</ModalMicroLabel>
                <Select
                  value={proyectoFiltroId ?? "none"}
                  onValueChange={(value) => {
                    setProyectoFiltroId(value === "none" ? null : value);
                  }}
                >
                  <SelectTrigger className={cn(SELECT_TRIGGER_FILTER_CLASS, "w-full")}>
                    <SelectValue placeholder="PROYECTOS" />
                  </SelectTrigger>
                  <SelectContent
                    className="select-content-filtro"
                    position="popper"
                    side="bottom"
                    align="start"
                  >
                    <SelectItem value="none">PROYECTOS</SelectItem>
                    {proyectosCliente.map((proyecto) => (
                      <SelectItem key={proyecto.id} value={proyecto.id}>
                        {etiquetaNombreProyecto(proyecto)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              </div>
              <LimpiarFiltrosButton onClick={limpiarFiltros} />
            </div>
          </FilterBar>
          <FilterBar className="filtros-contenedor-tienda bg-card">
            {esVistaProductos ? (
              <div className="grid w-full min-w-0 overflow-hidden grid-cols-[minmax(0,1.5fr)_minmax(0,1.5fr)_minmax(0,1.5fr)_minmax(0,4fr)_minmax(0,1.1fr)] items-center gap-3">
                <div className="min-w-0">{filtroFecha}</div>
                <div className="min-w-0">{filtroMarcaSelect}</div>
                <div className="min-w-0">{filtroRubroSelect}</div>
                <div className="min-w-0">{filtroDescripcionInput}</div>
                <div className="min-w-0">
                  <Button
                    type="button"
                    variant={totalesItemVista ? "default" : "outline"}
                    aria-pressed={totalesItemVista}
                    className={cn(
                      SELECT_TRIGGER_FILTER_CLASS,
                      "!h-9 !min-h-9 !max-h-9 w-full max-w-full truncate px-2"
                    )}
                    onClick={() => setTotalesItemVista((v) => !v)}
                  >
                    AGRUPAR
                  </Button>
                </div>
              </div>
            ) : (
            <FilaFiltrosDesplegables columnas={4}>
              {filtroFecha}
              <FiltroIndividualContainer
                activo={filtroTipo !== FILTRO_CC_TODOS}
                onLimpiar={() => setFiltroTipo(FILTRO_CC_TODOS)}
                className={FILTER_SELECT_WRAPPER_CLASS}
              >
                <Select
                  value={filtroTipo === FILTRO_CC_TODOS ? undefined : filtroTipo}
                  onValueChange={(value) => {
                    if (
                      value === "venta" ||
                      value === "nota_credito" ||
                      value === "cobro"
                    ) {
                      setFiltroTipo(value);
                    }
                  }}
                >
                  <SelectTrigger className={cn(SELECT_TRIGGER_FILTER_CLASS, "w-full")}>
                    <SelectValue placeholder="TIPO COMPROBANTE" />
                  </SelectTrigger>
                  <SelectContent
                    className="select-content-filtro"
                    position="popper"
                    side="bottom"
                    align="start"
                  >
                    <SelectItem value="venta">VENTAS</SelectItem>
                    <SelectItem value="nota_credito">NOTAS DE CRÉDITO</SelectItem>
                    <SelectItem value="cobro">COBRO</SelectItem>
                  </SelectContent>
                </Select>
              </FiltroIndividualContainer>
              <FiltroIndividualContainer
                activo={filtroSaldo !== FILTRO_CC_TODOS}
                onLimpiar={() => setFiltroSaldo(FILTRO_CC_TODOS)}
                className={FILTER_SELECT_WRAPPER_CLASS}
              >
                <Select
                  value={filtroSaldo === FILTRO_CC_TODOS ? undefined : filtroSaldo}
                  onValueChange={(value) => {
                    if (value === "con_saldo" || value === "sin_saldo") {
                      setFiltroSaldo(value);
                    }
                  }}
                >
                  <SelectTrigger className={cn(SELECT_TRIGGER_FILTER_CLASS, "w-full")}>
                    <SelectValue placeholder="SALDO" />
                  </SelectTrigger>
                  <SelectContent
                    className="select-content-filtro"
                    position="popper"
                    side="bottom"
                    align="start"
                  >
                    <SelectItem value="con_saldo">CON SALDO</SelectItem>
                    <SelectItem value="sin_saldo">SIN SALDO</SelectItem>
                  </SelectContent>
                </Select>
              </FiltroIndividualContainer>
              {filtroSaldoVencidoSelect}
            </FilaFiltrosDesplegables>
            )}
            {esVistaComprobantes ? (
              <FilaFiltrosDesplegables columnas={4}>
                {filtroMarcaSelect}
                {filtroRubroSelect}
                <div className="col-span-2 min-w-0">{filtroDescripcionInput}</div>
              </FilaFiltrosDesplegables>
            ) : null}
          </FilterBar>
          </div>
        }
      >
        <div className="contenedor-tabla-gestion contenedor-tabla-gestion--pie-fijo min-h-0 flex-1">
          <div className="contenedor-tabla-gestion--pie-fijo-scroll">
          {esVistaClientesSaldo ? (
          <Table variant="compact" className="tabla-gestion-compacta w-full table-fixed text-center">
            <colgroup>
              <col className="w-[50%]" />
              <col className="w-[25%]" />
              <col className="w-[25%]" />
            </colgroup>
            <TableHeader>
              <TableRow>
                <TableHead className="text-center">CLIENTE</TableHead>
                <TableHead className="text-center">SALDO</TableHead>
                <TableHead className="text-center">SALDO VENCIDO</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {clientesConSaldoFiltrados.length === 0 ? (
                <EmptyTableRow
                  colSpan={COL_SPAN_CLIENTES_SALDO}
                  message={vacioMensaje}
                />
              ) : (
                clientesConSaldoFiltrados.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell className="text-center whitespace-normal">
                      <Button
                        type="button"
                        variant="link"
                        className={cn(
                          "h-auto min-h-0 px-0 py-0 font-semibold uppercase underline",
                          "!h-auto !min-h-0 !p-0"
                        )}
                        onClick={() => abrirCuentaDeCliente(item)}
                      >
                        {fmtCelda(item.etiqueta)}
                      </Button>
                    </TableCell>
                    <TableCell className="celda-datos text-center tabular-nums">
                      ${fmtPrecio(item.saldo)}
                    </TableCell>
                    <TableCell className="celda-datos text-center tabular-nums">
                      ${fmtPrecio(item.saldoVencido)}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
          ) : esVistaProductos ? (
          totalesItemVista ? (
          <Table variant="compact" className="tabla-gestion-compacta w-full table-fixed text-center">
            <colgroup>
              <col className="w-[70%]" />
              <col className="w-[30%]" />
            </colgroup>
            <TableHeader>
              <TableRow>
                <TableHead className="text-center">DESCRIPCIÓN PRODUCTO</TableHead>
                <TableHead className="text-center">CANTIDAD</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {totalesPorItem.length === 0 ? (
                <EmptyTableRow
                  colSpan={COL_SPAN_TOTALES_ITEM}
                  message={vacioMensaje}
                />
              ) : (
                totalesPorItem.map((item) => (
                  <TableRow key={item.descripcion}>
                    <TableCell className="celda-datos text-center whitespace-normal uppercase">
                      {fmtCelda(item.descripcion)}
                    </TableCell>
                    <TableCell className="celda-datos text-center tabular-nums">
                      {fmtCantidad(item.cantidad)}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
          ) : (
          <Table variant="compact" className="tabla-gestion-compacta w-full table-fixed text-center">
            <colgroup>
              <col className="w-[16%]" />
              <col className="w-[18%]" />
              <col className="w-[50%]" />
              <col className="w-[16%]" />
            </colgroup>
            <TableHeader>
              <TableRow>
                <TableHead className="text-center">FECHA</TableHead>
                <TableHead className="text-center">TIPO</TableHead>
                <TableHead className="text-center">DESCRIPCIÓN PRODUCTO</TableHead>
                <TableHead className="text-center">CANTIDAD</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {productosFiltrados.length === 0 ? (
                <EmptyTableRow
                  colSpan={COL_SPAN_PRODUCTOS}
                  message={vacioMensaje}
                />
              ) : (
                productosFiltrados.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell className="text-center whitespace-normal tabular-nums">
                      <span className="flex w-full flex-col items-center justify-center text-center leading-tight">
                        <span>
                          {formatIsoYmdDdMmYyyyArgentina(item.fechaIso)}
                        </span>
                        <span>
                          {formatHhMmArgentina(new Date(item.createdAtIso))}
                        </span>
                      </span>
                    </TableCell>
                    <TableCell className="text-center whitespace-normal">
                      {CUENTA_CORRIENTE_PRODUCTO_TIPO_LABELS[item.tipo]}
                    </TableCell>
                    <TableCell className="celda-datos text-center whitespace-normal uppercase">
                      {fmtCelda(item.descripcion)}
                    </TableCell>
                    <TableCell className="celda-datos text-center tabular-nums">
                      {fmtCantidad(item.cantidad)}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
          )
          ) : (
          <Table variant="compact" className="tabla-gestion-compacta w-full">
            <colgroup>
              <col className="w-[14%]" />
              <col className="w-[22%]" />
              <col className="w-[14%]" />
              <col className="w-[14%]" />
              <col className="w-[14%]" />
              <col className="w-[22%]" />
            </colgroup>
            <TableHeader>
              <TableRow>
                <TableHead className="text-center">FECHA</TableHead>
                <TableHead className="text-center">COMPROBANTE</TableHead>
                <TableHead className="text-center">MONTO</TableHead>
                <TableHead className="text-center">SALDO COMPR.</TableHead>
                <TableHead className="text-center">SALDO CC</TableHead>
                <TableHead className="tabla-bloque-secundario-head-divider text-center">
                  ACCIONES
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {movimientosFiltrados.length === 0 ? (
                <EmptyTableRow colSpan={COL_SPAN} message={vacioMensaje} />
              ) : (
                movimientosFiltrados.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell className="text-center whitespace-normal tabular-nums">
                      <span className="flex w-full flex-col items-center justify-center text-center leading-tight">
                        <span>
                          {formatIsoYmdDdMmYyyyArgentina(item.fechaIso)}
                        </span>
                        <span>
                          {formatHhMmArgentina(new Date(item.createdAtIso))}
                        </span>
                      </span>
                    </TableCell>
                    <TableCell className="text-center whitespace-normal">
                      <span className="flex w-full flex-col items-center justify-center text-center leading-tight">
                        <span>
                          {CUENTA_CORRIENTE_MOVIMIENTO_LABELS[item.tipo]}
                        </span>
                        <span className="text-muted-foreground">
                          {fmtCelda(item.detalle || item.nroComprobante)}
                        </span>
                      </span>
                    </TableCell>
                    <TableCell className="celda-datos text-center whitespace-normal tabular-nums">
                      {item.tipo === "venta"
                        ? `$${fmtPrecio(item.monto)}`
                        : `-$${fmtPrecio(item.monto)}`}
                    </TableCell>
                    <TableCell className="celda-datos text-center whitespace-normal tabular-nums">
                      ${fmtPrecio(item.saldoComprobante)}
                    </TableCell>
                    <TableCell className="celda-datos text-center whitespace-normal tabular-nums">
                      ${fmtPrecio(item.saldoCc)}
                    </TableCell>
                    <TableCell className="tabla-bloque-secundario-cell-divider text-center">
                      <div
                        className={cn(
                          TABLE_ROW_CELL_ICON_ACTIONS_FLEX_CLASS,
                          "flex-nowrap justify-center"
                        )}
                      >
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className={TABLE_ROW_ICON_BUTTON_FILLED_BRAND_CLASS}
                          title="Ver"
                          aria-label={`Ver ${item.nroComprobante || "comprobante"}`}
                          disabled={
                            item.tipo !== "venta" && item.tipo !== "nota_credito"
                          }
                          onClick={() => setDetalleId(item.comprobanteId)}
                        >
                          <Eye
                            className={TABLE_ROW_ACTION_ICON_CLASS}
                            aria-hidden
                          />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className={TABLE_ROW_ICON_BUTTON_FILLED_BRAND_CLASS}
                          title="Cobro"
                          aria-label={`Cobro ${item.detalle || item.nroComprobante}`}
                          disabled={
                            item.id.startsWith("imp-cobrado-") ||
                            (item.tipo === "cobro"
                              ? false
                              : esPublico ||
                                (item.tipo !== "venta" &&
                                  item.tipo !== "nota_credito") ||
                                !item.comprobanteId)
                          }
                          onClick={() => {
                            if (item.tipo === "cobro") {
                              setCobroId(item.id);
                              return;
                            }
                            setCobroVentaId(item.comprobanteId);
                            setCobroVentaNro(item.nroComprobante);
                            setCobroVentaEsNc(item.tipo === "nota_credito");
                          }}
                        >
                          <CircleDollarSign
                            className={TABLE_ROW_ACTION_ICON_CLASS}
                            aria-hidden
                          />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className={TABLE_ROW_ICON_BUTTON_FILLED_BRAND_CLASS}
                          title="PDF"
                          aria-label={`PDF ${item.nroComprobante || "comprobante"}`}
                          disabled={!item.comprobanteId}
                          onClick={() => {
                            setPdfId(item.comprobanteId);
                            setPdfNro(item.nroComprobante);
                          }}
                        >
                          <FileText
                            className={TABLE_ROW_ACTION_ICON_CLASS}
                            aria-hidden
                          />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
          )}
          </div>
          {esVistaProductos || esVistaClientesSaldo ? null : (
          <div
            className={cn("pie-pagina", "w-full shrink-0 px-2 py-2")}
            role="region"
            aria-label="Indicadores del listado visible"
          >
            <div className="grid w-full grid-cols-3 gap-2">
              <div className={cn("finanzas-resumen-tarjeta", "min-w-0 w-full")}>
                <span className="w-full text-[10px] font-semibold uppercase leading-none tracking-wide text-muted-foreground">
                  CANT. COMPROBANTES
                </span>
                <span className="w-full text-sm font-medium tabular-nums leading-tight">
                  {indicadores.cantComprobantes.toLocaleString("es-AR")}
                </span>
              </div>
              <div
                className={cn("finanzas-resumen-tarjeta", "min-w-0 w-full")}
                title="Ventas menos notas de crédito"
              >
                <span className="w-full text-[10px] font-semibold uppercase leading-none tracking-wide text-muted-foreground">
                  TOTAL VENDIDO
                </span>
                <span className="w-full text-sm font-medium tabular-nums leading-tight">
                  ${fmtPrecio(indicadores.totalVendido)}
                </span>
              </div>
              <div className={cn("finanzas-resumen-tarjeta", "min-w-0 w-full")}>
                <span className="w-full text-[10px] font-semibold uppercase leading-none tracking-wide text-muted-foreground">
                  PENDIENTE DE COBRO
                </span>
                <span className="w-full text-sm font-medium tabular-nums leading-tight">
                  ${fmtPrecio(indicadores.pendienteDeCobro)}
                </span>
              </div>
            </div>
          </div>
          )}
        </div>
      </ClassicFilteredTableLayout>
      <FacturaPagoCuentaCorrienteModal
        open={pagoCcOpen}
        onOpenChange={setPagoCcOpen}
        clienteId={clienteId}
        onRegistrado={() => {
          if (clienteId) void cargarLedger(clienteId);
        }}
      />
      <FacturaComprobanteCobrosModal
        open={cobroVentaId != null}
        onOpenChange={(open) => {
          if (!open) {
            setCobroVentaId(null);
            setCobroVentaNro("");
            setCobroVentaEsNc(false);
          }
        }}
        comprobanteId={cobroVentaId}
        nroComprobante={cobroVentaNro}
        esNotaCredito={cobroVentaEsNc}
        onActualizado={() => {
          if (clienteId) void cargarLedger(clienteId);
        }}
      />
      <FacturaCobroDetalleModal
        open={cobroId != null}
        onOpenChange={(open) => {
          if (!open) setCobroId(null);
        }}
        cobroId={cobroId}
        puedeAsignar={!esPublico}
        onAsignado={() => {
          if (clienteId) void cargarLedger(clienteId);
        }}
        obtenerCobro={esPublico ? obtenerCobroVisor : undefined}
        obtenerPdf={esPublico ? obtenerPdfVisor : undefined}
      />
      <FacturaComprobanteDetalleModal
        open={detalleId != null}
        onOpenChange={(open) => {
          if (!open) setDetalleId(null);
        }}
        comprobanteId={detalleId}
        obtenerPdf={esPublico ? obtenerPdfVisor : undefined}
      />
      <FacturaComprobantePdfAccionModal
        open={pdfId != null}
        onOpenChange={(open) => {
          if (!open) {
            setPdfId(null);
            setPdfNro("");
          }
        }}
        comprobanteId={pdfId}
        nroComprobante={pdfNro}
        obtenerPdf={esPublico ? obtenerPdfVisor : undefined}
      />
      <FiltroRangoFechasCalendarioModal
        open={rangoModalOpen}
        onOpenChange={setRangoModalOpen}
        fechaDesde={rangoDesde}
        fechaHasta={rangoHasta}
        onAplicarRango={(desde, hasta) => {
          setRangoDesde(desde);
          setRangoHasta(hasta);
          setPeriodo(PERIODO_RANGO);
        }}
        onLimpiar={limpiarPeriodo}
      />
    </>
  );
}
