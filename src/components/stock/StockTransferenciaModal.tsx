"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { ArrowRight, Check, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  EmptyTableRow,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import AppModal from "@/components/shared/AppModal";
import FiltroBusquedaInput from "@/components/shared/FiltroBusquedaInput";
import ModalMicroLabel from "@/components/shared/ModalMicroLabel";
import {
  TablaControlItemCelda,
  TablaControlItemHead,
} from "@/components/shared/TablaControlItem";
import AgregarProductosModal from "@/components/pedidos/AgregarProductosModal";
import {
  esBorradorCantidadUnDecimal,
  fmtCantidad,
  formatCantidadInputValor,
  parseCantidadUnDecimal,
  redondearCantidadUnDecimal,
} from "@/lib/cantidadUnDecimal";
import { formatInstanteDdMmYyHhMmArgentina } from "@/lib/fechaArgentina";
import {
  aceptarTransferenciaApi,
  eliminarTransferenciaApi,
  obtenerTransferenciaApi,
  pedirRefrescoNotificaciones,
} from "@/lib/stockTransferenciasClient";
import {
  INPUT_CANTIDAD_BORDE_MARCA_CLASS,
  TABLE_ROW_ACTION_ICON_CLASS,
  TABLE_ROW_CELL_ICON_ACTIONS_FLEX_CLASS,
  TABLE_ROW_ICON_BUTTON_FILLED_BRAND_CLASS,
  FONT_MEDIUM_FOREGROUND_CLASS,
  TEXT_SM_LEADING_SNUG_FOREGROUND_CLASS,
  TRANSITION_COLORS_DURATION_100_CLASS,
  CELDA_MIN_W_0_TRUNCATE_W_50_CLASS,
  CELDA_TABULAR_W_10_CLASS,
  CELDA_TABULAR_W_20_CLASS,
  CELDA_W_15_BLOQUE_DIVIDER_CLASS,
  CONTENEDOR_TABLA_NO_SCROLL_X_FLEX_COL_OVERFLOW_HIDDEN_CLASS,
  FLEX_MIN_H_0_FLEX_1_COL_GAP_0_CLASS,
  FLEX_MIN_H_0_FLEX_1_COL_GAP_2_OVERFLOW_HIDDEN_CLASS,
  GRID_MIN_H_0_FLEX_1_ROWS_AUTO_OVERFLOW_HIDDEN_CLASS,
  H_10_MIN_H_10_CLASS,
  MIN_W_0_FLEX_1_CLASS,
  POINTER_EVENTS_NONE_CURSOR_NOT_ALLOWED_OPACITY_50_CLASS,
  RECEPCION_FILA_VERIFICADA_CURSOR_CLASS,
  RELATIVE_TABLA_SCROLL_Y_CLASS,
  TEXT_SM_FONT_SEMIBOLD_UPPER_LEADING_SNUG_FOREGROUND_CLASS,
  PT_3_PB_3_CLASS,
  PY_6_TEXT_CENTER_SM_FOREGROUND_CLASS,
  TEXT_SM_LEADING_NONE_CLASS,
  W_15_TABLA_BLOQUE_HEAD_DIVIDER_CLASS,
} from "@/lib/ui-classes";
import { estaAbiertaTransferencia } from "@/lib/stockTransferenciaNumero";
import type { UsuarioSesion } from "@/lib/usuarioSesion";
import { cn } from "@/lib/utils";
import type { StockTransferenciaDetalle } from "@/services/stockTransferencias.service";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  transferenciaId: string;
  usuario: UsuarioSesion;
  onResuelta?: () => void;
  /** Historial **Ver**: sin aceptar, eliminar ni agregar. */
  soloLectura?: boolean;
}

const TITULO_EMISION = "TRANSFERENCIA INTERNA STOCK";
const TITULO_RECTIFICACION = "RECTIFICACION PENDIENTE DE ACEPTACION";

type FilaRevision = {
  key: string;
  itemId?: string;
  codItem: string;
  descripcion: string;
  enviada: number;
  propuesta: number;
  recibida: number | null;
  verificado: boolean;
  esNuevo: boolean;
};

function metaSucursalResumen(
  detalle: StockTransferenciaDetalle,
  codigo: string
): { rol: "EMITIÓ" | "ACEPTÓ"; nombre: string; iso: string | null } {
  if (codigo === detalle.creadoraCodigo) {
    return {
      rol: "EMITIÓ",
      nombre: detalle.creadaPorNombre.trim(),
      iso: detalle.createdAtIso,
    };
  }
  const aceptada = detalle.estado === "ACEPTADA";
  return {
    rol: "ACEPTÓ",
    nombre: aceptada ? (detalle.resueltaPorNombre?.trim() ?? "") : "",
    iso: aceptada ? detalle.resueltaAtIso : null,
  };
}

function ColumnaResumenSucursal({
  detalle,
  codigo,
  nombreSucursal,
}: {
  detalle: StockTransferenciaDetalle;
  codigo: string;
  nombreSucursal: string;
}) {
  const meta = metaSucursalResumen(detalle, codigo);
  return (
    <div className="flex min-w-0 flex-col items-center gap-0.5 text-center">
      <p className={TEXT_SM_FONT_SEMIBOLD_UPPER_LEADING_SNUG_FOREGROUND_CLASS}>
        {nombreSucursal}
      </p>
      <p className="text-xs font-semibold uppercase leading-snug text-foreground">
        {meta.rol}
      </p>
      <p className={TEXT_SM_LEADING_SNUG_FOREGROUND_CLASS}>{meta.nombre}</p>
      <p className="text-sm tabular-nums leading-snug text-foreground">
        {meta.iso ? formatInstanteDdMmYyHhMmArgentina(new Date(meta.iso)) : ""}
      </p>
    </div>
  );
}

function filasDesdeDetalle(
  detalle: StockTransferenciaDetalle,
  modoRevision: boolean
): FilaRevision[] {
  return detalle.items.map((item) => {
    const propuesta = item.cantidadConfirmada ?? item.cantidad;
    return {
      key: item.id,
      itemId: item.id,
      codItem: item.codItem,
      descripcion: item.descripcion,
      enviada: item.cantidad,
      propuesta,
      recibida: modoRevision ? null : propuesta,
      verificado: !modoRevision && detalle.estado === "ACEPTADA",
      esNuevo: false,
    };
  });
}

/**
 * Revisión de transferencia: mismo layout que Recepción Pedido.
 * OK confirma la propuesta; lápiz edita CANT. REC.; cesto = 0 (o saca un ítem
 * agregado); **Agregar Producto** suma lo que no declaró la otra sucursal.
 */
export default function StockTransferenciaModal({
  open,
  onOpenChange,
  transferenciaId,
  usuario,
  onResuelta,
  soloLectura = false,
}: Props) {
  const [detalle, setDetalle] = useState<StockTransferenciaDetalle | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [filas, setFilas] = useState<FilaRevision[]>([]);
  const [busqueda, setBusqueda] = useState("");
  const [agregarOpen, setAgregarOpen] = useState(false);
  const [editingKey, setEditingKey] = useState<string | null>(null);
  const [editingValue, setEditingValue] = useState("");
  const [cierre, setCierre] = useState(false);
  const [motivo, setMotivo] = useState("");
  const [comentario, setComentario] = useState("");
  const [isPending, startTransition] = useTransition();
  const editingInputRef = useRef<HTMLInputElement>(null);
  const busquedaRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    let cancelado = false;
    queueMicrotask(() => {
      setDetalle(null);
      setError(null);
      setFilas([]);
      setBusqueda("");
      setAgregarOpen(false);
      setEditingKey(null);
      setEditingValue("");
      setCierre(false);
      setMotivo("");
      setComentario("");
    });
    void (async () => {
      const res = await obtenerTransferenciaApi(transferenciaId);
      if (cancelado) return;
      if (!res.ok) {
        setError(res.error);
        return;
      }
      const modoRevision =
        !soloLectura &&
        estaAbiertaTransferencia(res.data.estado) &&
        usuario.sucursalPorDefecto === res.data.confirmaCodigo;
      setDetalle(res.data);
      setFilas(filasDesdeDetalle(res.data, modoRevision));
    })();
    return () => {
      cancelado = true;
    };
  }, [open, transferenciaId, usuario.sucursalPorDefecto, soloLectura]);

  const abierta = detalle != null && estaAbiertaTransferencia(detalle.estado);
  const puedeConfirmar =
    !soloLectura && abierta && usuario.sucursalPorDefecto === detalle.confirmaCodigo;
  const puedeCancelar =
    !soloLectura && abierta && usuario.sucursalPorDefecto === detalle.creadoraCodigo;
  const bloqueadoPorEdicion = editingKey != null;
  const tablaEditable = puedeConfirmar && !cierre && !isPending;

  const filasFiltradas = useMemo(() => {
    const q = busqueda.trim().toLocaleLowerCase("es");
    if (!q) return filas;
    return filas.filter((f) => {
      const desc = f.descripcion.toLocaleLowerCase("es");
      const cod = f.codItem.toLocaleLowerCase("es");
      return desc.includes(q) || cod.includes(q);
    });
  }, [busqueda, filas]);

  const todasVerificadas = filas.length > 0 && filas.every((f) => f.verificado);
  const hayRectificacion = filas.some(
    (f) => f.esNuevo || (f.verificado && f.recibida != null && f.recibida !== f.propuesta)
  );

  const tituloModal = detalle
    ? detalle.version >= 2 && estaAbiertaTransferencia(detalle.estado)
      ? TITULO_RECTIFICACION
      : TITULO_EMISION
    : TITULO_EMISION;

  function terminar(mensaje: string, descripcion?: string) {
    toast.success(mensaje, descripcion ? { description: descripcion } : undefined);
    pedirRefrescoNotificaciones();
    onResuelta?.();
    onOpenChange(false);
  }

  function handleOpenChange(next: boolean) {
    if (!next && bloqueadoPorEdicion) {
      toast.info("Confirmá la cantidad con el ícono de verificación antes de continuar.");
      return;
    }
    onOpenChange(next);
  }

  function actualizarFila(key: string, patch: Partial<FilaRevision>) {
    setFilas((prev) => prev.map((f) => (f.key === key ? { ...f, ...patch } : f)));
  }

  function onClickOk(fila: FilaRevision) {
    actualizarFila(fila.key, {
      recibida: fila.propuesta,
      verificado: true,
    });
  }

  function onClickEditar(fila: FilaRevision) {
    setEditingKey(fila.key);
    setEditingValue(formatCantidadInputValor(fila.recibida ?? fila.propuesta));
    queueMicrotask(() => editingInputRef.current?.focus());
  }

  function ajustarEditingValue(delta: number) {
    const actual = parseCantidadUnDecimal(editingValue, { min: 0 }) ?? 0;
    const next = redondearCantidadUnDecimal(Math.max(0, actual + delta));
    setEditingValue(formatCantidadInputValor(next));
  }

  function confirmarEdicion(fila: FilaRevision) {
    const n = parseCantidadUnDecimal(editingValue, { min: 0 });
    if (n == null) {
      toast.error("Cantidad inválida. Usá un entero o un decimal (0,5).");
      return;
    }
    actualizarFila(fila.key, { recibida: n, verificado: true });
    setEditingKey(null);
    setEditingValue("");
  }

  function onClickCesto(fila: FilaRevision) {
    if (fila.esNuevo) {
      setFilas((prev) => prev.filter((f) => f.key !== fila.key));
      if (editingKey === fila.key) {
        setEditingKey(null);
        setEditingValue("");
      }
      return;
    }
    actualizarFila(fila.key, { recibida: 0, verificado: true });
    if (editingKey === fila.key) {
      setEditingKey(null);
      setEditingValue("");
    }
  }

  function aceptar() {
    if (!detalle || !todasVerificadas || bloqueadoPorEdicion) return;
    const items = filas.map((f) => ({
      itemId: f.itemId,
      codItem: f.codItem,
      cantidadConfirmada: f.recibida ?? 0,
    }));
    startTransition(async () => {
      const res = await aceptarTransferenciaApi(detalle.id, {
        personalId: usuario.idPersonal,
        items,
        comentario: hayRectificacion ? comentario.trim() || undefined : undefined,
      });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      if (res.data.resultado === "rectificada") {
        const stockTxt =
          res.data.movimientos > 0
            ? ` Se registró el stock de los ítems coincidentes.`
            : "";
        terminar(
          `Rectificación N° ${res.data.numeroSiguiente ?? res.data.numero}.`,
          `Queda pendiente de aceptación en ${res.data.confirmaNombre}.${stockTxt}`
        );
        return;
      }
      terminar(
        `Transferencia N° ${res.data.numero} aceptada.`,
        res.data.movimientos > 0
          ? `Se registraron ${res.data.movimientos} movimientos de stock.`
          : "No hubo cantidades para mover."
      );
    });
  }

  function confirmarEliminar() {
    if (!detalle) return;
    startTransition(async () => {
      const res = await eliminarTransferenciaApi(detalle.id, {
        personalId: usuario.idPersonal,
        motivo: motivo.trim() || undefined,
      });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      terminar(`Transferencia N° ${detalle.numeroEtiqueta} eliminada.`);
    });
  }

  const acciones = (
    <>
      <Button
        type="button"
        variant="outline"
        onClick={() => (cierre ? setCierre(false) : handleOpenChange(false))}
        disabled={isPending || (!cierre && bloqueadoPorEdicion)}
      >
        {cierre ? "Volver" : "Cerrar"}
      </Button>
      {cierre ? (
        <Button type="button" onClick={confirmarEliminar} disabled={isPending}>
          Confirmar Eliminación
        </Button>
      ) : null}
      {!cierre && puedeCancelar ? (
        <Button
          type="button"
          onClick={() => setCierre(true)}
          disabled={isPending || bloqueadoPorEdicion}
        >
          Eliminar Transf.
        </Button>
      ) : null}
      {!cierre && puedeConfirmar ? (
        <Button
          type="button"
          onClick={aceptar}
          disabled={isPending || bloqueadoPorEdicion || !todasVerificadas}
          className="disabled:cursor-not-allowed"
        >
          Aceptar Transferencia
        </Button>
      ) : null}
    </>
  );

  return (
    <>
      <Dialog open={open} onOpenChange={handleOpenChange}>
        <AppModal
          title={tituloModal}
          scrollBody={false}
          size="xl"
          className="max-w-[52.8rem] h-[95vh] max-h-[95vh]"
          bodyShellClassName="p-0"
          padding="sm"
          headerClassName={PT_3_PB_3_CLASS}
          footerClassName="py-3"
          bodyClassName="py-2.5"
          actions={acciones}
        >
          {error ? (
            <p className="py-6 text-center text-sm text-destructive">{error}</p>
          ) : null}
          {!error && !detalle ? (
            <p className={PY_6_TEXT_CENTER_SM_FOREGROUND_CLASS}>Cargando…</p>
          ) : null}

          {detalle ? (
            <div className={FLEX_MIN_H_0_FLEX_1_COL_GAP_0_CLASS}>
              <section aria-labelledby="transf-revision-resumen-title" className="shrink-0">
                <h2 id="transf-revision-resumen-title" className="sr-only">
                  Resumen de la transferencia
                </h2>
                <div className="min-w-0 bg-transparent pt-0 pb-1.5">
                  <p className="pb-1.5 text-center text-sm font-semibold uppercase leading-snug text-foreground">
                    N° {detalle.numeroEtiqueta}
                  </p>
                  <div className="mx-auto grid w-full max-w-2xl grid-cols-[1fr_auto_1fr] items-start gap-3">
                    <ColumnaResumenSucursal
                      detalle={detalle}
                      codigo={detalle.origenCodigo}
                      nombreSucursal={detalle.origenNombre}
                    />
                    <div className="flex h-6 items-center justify-center text-primary">
                      <ArrowRight
                        className={TABLE_ROW_ACTION_ICON_CLASS}
                        aria-hidden
                      />
                      <span className="sr-only">hacia</span>
                    </div>
                    <ColumnaResumenSucursal
                      detalle={detalle}
                      codigo={detalle.destinoCodigo}
                      nombreSucursal={detalle.destinoNombre}
                    />
                  </div>
                  {detalle.comentario ? (
                    <p className="pt-1.5 text-center text-sm">
                      <strong>Comentario:</strong> {detalle.comentario}
                    </p>
                  ) : null}
                  {detalle.motivo ? (
                    <p className="pt-1.5 text-center text-sm">
                      <strong>Motivo:</strong> {detalle.motivo}
                    </p>
                  ) : null}
                  {cierre ? (
                    <div className="flex flex-col gap-1 pt-2">
                      <ModalMicroLabel>MOTIVO DE LA ELIMINACIÓN (OPCIONAL)</ModalMicroLabel>
                      <Input
                        value={motivo}
                        onChange={(e) => setMotivo(e.target.value)}
                        maxLength={500}
                        autoFocus
                      />
                    </div>
                  ) : null}
                  {tablaEditable && hayRectificacion ? (
                    <div className="flex flex-col gap-1 pt-2">
                      <ModalMicroLabel>COMENTARIO DE LA RECTIFICACIÓN (OPCIONAL)</ModalMicroLabel>
                      <Input
                        value={comentario}
                        onChange={(e) => setComentario(e.target.value)}
                        maxLength={500}
                        aria-label="Comentario de la rectificación"
                      />
                    </div>
                  ) : null}
                </div>
              </section>

              <div className={GRID_MIN_H_0_FLEX_1_ROWS_AUTO_OVERFLOW_HIDDEN_CLASS}>
                <section
                  aria-labelledby="transf-agregar-producto-titulo"
                  className={cn(
                    "min-w-0 bg-transparent flex shrink-0 flex-col gap-0 pb-2 pt-0",
                    !tablaEditable &&
                      !soloLectura &&
                      POINTER_EVENTS_NONE_CURSOR_NOT_ALLOWED_OPACITY_50_CLASS
                  )}
                  inert={
                    !soloLectura && (!tablaEditable || bloqueadoPorEdicion)
                      ? true
                      : undefined
                  }
                >
                  <span id="transf-agregar-producto-titulo" className="sr-only">
                    AGREGAR PRODUCTO A LA TRANSFERENCIA
                  </span>
                  <div className="flex w-full min-w-0 flex-row items-center justify-between gap-x-10 pt-1 pb-0">
                    <div className="flex min-w-0 max-w-[36rem] flex-1 items-center gap-2">
                      <div className={MIN_W_0_FLEX_1_CLASS}>
                        <FiltroBusquedaInput
                          id="transf-agregar-producto-filtro"
                          placeholder="BUSCAR POR DESCRIPCIÓN..."
                          value={busqueda}
                          onChange={setBusqueda}
                          isDebouncing={false}
                          inputRef={busquedaRef}
                          className={H_10_MIN_H_10_CLASS}
                        />
                      </div>
                    </div>
                    {!soloLectura ? (
                      <Button
                        type="button"
                        variant="default"
                        onClick={() => setAgregarOpen(true)}
                        disabled={!tablaEditable}
                        className="h-10 min-h-10 w-auto shrink-0 cursor-pointer justify-center gap-2 rounded-md px-3 py-1 text-sm font-normal text-primary-foreground [&_svg]:text-primary-foreground disabled:cursor-not-allowed"
                      >
                        <Plus className="h-4 w-4" />
                        Agregar Producto
                      </Button>
                    ) : null}
                  </div>
                </section>

                <section
                  aria-label="Ítems de la transferencia"
                  className={FLEX_MIN_H_0_FLEX_1_COL_GAP_2_OVERFLOW_HIDDEN_CLASS}
                >
                  <div className="min-w-0 bg-transparent flex min-h-0 flex-1 flex-col overflow-hidden">
                    <div
                      className={CONTENEDOR_TABLA_NO_SCROLL_X_FLEX_COL_OVERFLOW_HIDDEN_CLASS}
                      style={{ height: "auto" }}
                    >
                      <div className={RELATIVE_TABLA_SCROLL_Y_CLASS}>
                        <div
                          className={cn(
                            cierre && POINTER_EVENTS_NONE_CURSOR_NOT_ALLOWED_OPACITY_50_CLASS
                          )}
                        >
                          <Table variant="compact" className="tabla-recepcion-pedido" scrollX={false}>
                            <TableHeader inert={editingKey ? true : undefined}>
                              <TableRow>
                                <TablaControlItemHead />
                                <TableHead className="w-[50%]">DESCRIPCIÓN</TableHead>
                                <TableHead className="w-[10%]">CANT. ENV.</TableHead>
                                <TableHead className="w-[20%]">CANT. REC.</TableHead>
                                <TableHead className={W_15_TABLA_BLOQUE_HEAD_DIVIDER_CLASS}>
                                  ACCIONES
                                </TableHead>
                              </TableRow>
                            </TableHeader>
                            <TableBody>
                              {filasFiltradas.length === 0 ? (
                                <EmptyTableRow
                                  colSpan={5}
                                  message={
                                    busqueda.trim()
                                      ? "SIN ÍTEMS PARA LA DESCRIPCIÓN BUSCADA."
                                      : "SIN ÍTEMS."
                                  }
                                />
                              ) : (
                                filasFiltradas.map((fila) => {
                                  const isEditing = editingKey === fila.key;
                                  const cantRecCelda =
                                    tablaEditable && !fila.verificado && !isEditing
                                      ? ""
                                      : fila.recibida != null
                                        ? fmtCantidad(fila.recibida)
                                        : "";
                                  return (
                                    <TableRow
                                      key={fila.key}
                                      inert={
                                        editingKey != null && !isEditing ? true : undefined
                                      }
                                      className={cn(
                                        TRANSITION_COLORS_DURATION_100_CLASS,
                                        fila.verificado
                                          ? RECEPCION_FILA_VERIFICADA_CURSOR_CLASS
                                          : "recepcion-fila-activa"
                                      )}
                                    >
                                      <TablaControlItemCelda
                                        verificado={fila.verificado}
                                        ocultarPlaceholder={!tablaEditable}
                                        placeholderTitle="Verificá con OK, Editar o Cesto en la columna ACCIONES."
                                      />
                                      <TableCell
                                        className={cn(
                                          CELDA_MIN_W_0_TRUNCATE_W_50_CLASS,
                                          fila.verificado && FONT_MEDIUM_FOREGROUND_CLASS
                                        )}
                                        title={`${fila.codItem} — ${fila.descripcion}`}
                                      >
                                        {fila.descripcion}
                                      </TableCell>
                                      <TableCell
                                        className={cn(
                                          CELDA_TABULAR_W_10_CLASS,
                                          fila.verificado && "text-foreground"
                                        )}
                                      >
                                        {fmtCantidad(fila.enviada)}
                                      </TableCell>
                                      <TableCell
                                        className={cn(
                                          CELDA_TABULAR_W_20_CLASS,
                                          fila.verificado && !isEditing && "text-foreground"
                                        )}
                                      >
                                        {!tablaEditable ? (
                                          cantRecCelda
                                        ) : isEditing ? (
                                          <div className={TABLE_ROW_CELL_ICON_ACTIONS_FLEX_CLASS}>
                                            <Input
                                              ref={editingInputRef}
                                              type="text"
                                              inputMode="decimal"
                                              value={editingValue}
                                              onChange={(e) => {
                                                const v = e.target.value.trim();
                                                if (v !== "" && !esBorradorCantidadUnDecimal(v)) {
                                                  return;
                                                }
                                                setEditingValue(v);
                                              }}
                                              onBlur={() => {
                                                toast.info(
                                                  "Confirmá la cantidad con el ícono de verificación."
                                                );
                                                queueMicrotask(() => {
                                                  editingInputRef.current?.focus();
                                                });
                                              }}
                                              onKeyDown={(e) => {
                                                if (e.key === "Enter") {
                                                  e.preventDefault();
                                                  confirmarEdicion(fila);
                                                }
                                              }}
                                              className={cn(
                                                "h-8 w-[3.5rem] min-w-[3.5rem] self-center text-center",
                                                INPUT_CANTIDAD_BORDE_MARCA_CLASS
                                              )}
                                              aria-label={`Cantidad recibida de ${fila.codItem}`}
                                            />
                                            <Button
                                              type="button"
                                              variant="ghost"
                                              size="icon"
                                              onMouseDown={(e) => e.preventDefault()}
                                              onClick={() => ajustarEditingValue(-1)}
                                              className={TABLE_ROW_ICON_BUTTON_FILLED_BRAND_CLASS}
                                              aria-label="Disminuir"
                                              title="Disminuir"
                                            >
                                              <span className={TEXT_SM_LEADING_NONE_CLASS}>-</span>
                                            </Button>
                                            <Button
                                              type="button"
                                              variant="ghost"
                                              size="icon"
                                              onMouseDown={(e) => e.preventDefault()}
                                              onClick={() => ajustarEditingValue(1)}
                                              className={TABLE_ROW_ICON_BUTTON_FILLED_BRAND_CLASS}
                                              aria-label="Aumentar"
                                              title="Aumentar"
                                            >
                                              <span className={TEXT_SM_LEADING_NONE_CLASS}>+</span>
                                            </Button>
                                            <Button
                                              type="button"
                                              variant="ghost"
                                              size="icon"
                                              onMouseDown={(e) => e.preventDefault()}
                                              onClick={() => confirmarEdicion(fila)}
                                              className={TABLE_ROW_ICON_BUTTON_FILLED_BRAND_CLASS}
                                              aria-label="Confirmar Edición"
                                              title="Confirmar Edición"
                                            >
                                              <Check
                                                className={TABLE_ROW_ACTION_ICON_CLASS}
                                                aria-hidden
                                              />
                                            </Button>
                                          </div>
                                        ) : (
                                          cantRecCelda
                                        )}
                                      </TableCell>
                                      <TableCell className={CELDA_W_15_BLOQUE_DIVIDER_CLASS}>
                                        <div
                                          className={cn(
                                            TABLE_ROW_CELL_ICON_ACTIONS_FLEX_CLASS,
                                            fila.verificado && "cursor-auto"
                                          )}
                                        >
                                          <Button
                                            type="button"
                                            variant="ghost"
                                            size="icon"
                                            onClick={() => onClickOk(fila)}
                                            disabled={!tablaEditable || fila.verificado}
                                            className={TABLE_ROW_ICON_BUTTON_FILLED_BRAND_CLASS}
                                            aria-label="OK"
                                            title="OK"
                                            data-ok-button={fila.key}
                                          >
                                            <Check
                                              className={TABLE_ROW_ACTION_ICON_CLASS}
                                              aria-hidden
                                            />
                                          </Button>
                                          <Button
                                            type="button"
                                            variant="ghost"
                                            size="icon"
                                            onClick={() => onClickEditar(fila)}
                                            disabled={!tablaEditable}
                                            className={TABLE_ROW_ICON_BUTTON_FILLED_BRAND_CLASS}
                                            aria-label="Editar"
                                            title="Editar"
                                          >
                                            <Pencil
                                              className={TABLE_ROW_ACTION_ICON_CLASS}
                                              aria-hidden
                                            />
                                          </Button>
                                          <Button
                                            type="button"
                                            variant="ghost"
                                            size="icon"
                                            onClick={() => onClickCesto(fila)}
                                            disabled={!tablaEditable}
                                            className={TABLE_ROW_ICON_BUTTON_FILLED_BRAND_CLASS}
                                            aria-label="Cesto De Basura"
                                            title="Cesto De Basura"
                                          >
                                            <Trash2
                                              className={TABLE_ROW_ACTION_ICON_CLASS}
                                              aria-hidden
                                            />
                                          </Button>
                                        </div>
                                      </TableCell>
                                    </TableRow>
                                  );
                                })
                              )}
                            </TableBody>
                          </Table>
                        </div>
                      </div>
                    </div>
                  </div>
                </section>
              </div>
            </div>
          ) : null}
        </AppModal>
      </Dialog>

      <AgregarProductosModal
        open={agregarOpen}
        onOpenChange={setAgregarOpen}
        initialBusqueda={busqueda}
        onAgregar={(row, cantRecibida) => {
          if (filas.some((f) => f.codItem === row.codTienda)) {
            toast.error("Ese ítem ya está en la transferencia.");
            return;
          }
          const cant = redondearCantidadUnDecimal(Math.max(0, cantRecibida ?? 0));
          setFilas((prev) => [
            ...prev,
            {
              key: `nuevo:${row.codTienda}`,
              codItem: row.codTienda,
              descripcion: row.descripcionTienda,
              enviada: 0,
              propuesta: cant,
              recibida: cant,
              verificado: true,
              esNuevo: true,
            },
          ]);
        }}
      />
    </>
  );
}
