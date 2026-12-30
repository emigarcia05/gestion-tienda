"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Pencil } from "lucide-react";
import { toast } from "sonner";
import { Dialog } from "@/components/ui/dialog";
import AppModal from "@/components/shared/AppModal";
import GestionarListaBusquedaBar from "@/components/shared/GestionarListaBusquedaBar";
import GestionarListaFilaAcciones from "@/components/shared/GestionarListaFilaAcciones";
import ModalMicroLabel from "@/components/shared/ModalMicroLabel";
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
  crearEstPorProdPresentacionAction,
  editarEstPorProdPresentacionAction,
  eliminarEstPorProdPresentacionAction,
  listarEstPorProdPresentacionesAction,
} from "@/actions/estPorProdPresentacion";
import { listarEstPorProdUnPresentacionesAction } from "@/actions/estPorProdUnPresentacion";
import GestionarEstPorProdUnPresentacionModal from "@/components/estadisticas-productos/GestionarEstPorProdUnPresentacionModal";
import { matchByMultiTerm } from "@/lib/busqueda";
import type { EstPorProdPresentacionItem } from "@/lib/estPorProdPresentacion";
import {
  etiquetaPresentacionConversion,
  etiquetaPresentacionMedida,
} from "@/lib/estPorProdPresentacion";
import type { EstPorProdUnPresentacionItem } from "@/lib/estPorProdUnPresentacion";
import { formatearPresentacionConUnidad } from "@/lib/estPorProdUnPresentacion";
import type { ActionResult } from "@/lib/types";
import {
  GESTIONAR_LIST_ROW_CLASS,
  GESTIONAR_LIST_UL_CLASS,
  SELECT_SIDE_ICON_BTN_CLASS,
  FLEX_COL_GAP_1_CLASS,
  FLEX_COL_GAP_3_CLASS,
  FLEX_COL_GAP_4_CLASS,
  FLEX_ITEMS_CENTER_GAP_2_CLASS,
  FONT_SEMIBOLD_FOREGROUND_CLASS,
  INPUT_FILTRO_W_FULL_CLASS,
  MIN_H_12REM_CLASS,
  MIN_W_0_FLEX_1_CLASS,
  MIN_W_0_FLEX_1_TEXT_LEFT_CLASS,
  MODAL_FOOTER_ACTIONS_CLASS,
  MODAL_MAX_W_XL_CLASS,
  SELECT_CONTENT_FILTRO_MAX_H_60_CLASS,
  TEXT_SM_MUTED_CLASS,
  TEXT_XS_MUTED_CLASS,
  TRUNCATE_FONT_MEDIUM_FOREGROUND_CLASS,
} from "@/lib/ui-classes";
import { cn } from "@/lib/utils";

const INPUT_READONLY_CLASS = "bg-muted/40 cursor-default";

/** Valor sentinel del Select para dejar conversión vacía. */
const SIN_CONVERSION = "__SIN_CONVERSION__";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  itemsIniciales: EstPorProdPresentacionItem[];
  unidades: EstPorProdUnPresentacionItem[];
  esEditor: boolean;
  /** Tras crear/editar/eliminar: p. ej. `router.refresh()`. */
  onCatalogoChanged?: () => void;
  /** Desde el «+» del producto: abre solo Nueva Presentacion. */
  soloCrear?: boolean;
  onCreado?: (id: string) => void;
}

function formatoNumeroInput(n: number): string {
  return Number.isInteger(n)
    ? String(n)
    : n.toLocaleString("es-AR", { maximumFractionDigits: 4 });
}

/** Parseo liviano para previsualizar unidad completa (coma/punto). */
function parseNumeroPreview(raw: string): number | null {
  const normalized = raw.trim().replace(/\s+/g, "").replace(",", ".");
  if (!normalized) return null;
  const n = Number(normalized);
  return Number.isFinite(n) && n >= 0 ? n : null;
}

function previewUnidadCompleta(
  numericaRaw: string,
  unidad: EstPorProdUnPresentacionItem | undefined
): string {
  if (!unidad) return "";
  if (parseNumeroPreview(numericaRaw) === null) return "";
  return formatearPresentacionConUnidad(numericaRaw, unidad).toLocaleUpperCase("es-AR");
}

export default function GestionarEstPorProdPresentacionModal({
  open,
  onOpenChange,
  itemsIniciales,
  unidades: unidadesProp,
  esEditor,
  onCatalogoChanged,
  soloCrear = false,
  onCreado,
}: Props) {
  const [items, setItems] = useState<EstPorProdPresentacionItem[]>(itemsIniciales);
  /** Unidades recargadas tras gestionar el catálogo; `null` = usar las del padre. */
  const [unidadesRecargadas, setUnidadesRecargadas] = useState<
    EstPorProdUnPresentacionItem[] | null
  >(null);
  const unidades = unidadesRecargadas ?? unidadesProp;
  const [modalUnidadesOpen, setModalUnidadesOpen] = useState(false);
  const [unidadesCambiaron, setUnidadesCambiaron] = useState(false);
  const [loading, setLoading] = useState(false);
  const [busqueda, setBusqueda] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<EstPorProdPresentacionItem | null>(
    null
  );
  const [formUnidadMedidaId, setFormUnidadMedidaId] = useState("");
  const [formPresentacionNumerica, setFormPresentacionNumerica] = useState("");
  const [formConversionAUnidadId, setFormConversionAUnidadId] = useState("");
  const [formConversionAUnidadPresentacion, setFormConversionAUnidadPresentacion] =
    useState("");
  const [pending, setPending] = useState(false);
  const [borrarTarget, setBorrarTarget] = useState<EstPorProdPresentacionItem | null>(
    null
  );
  const [borrando, setBorrando] = useState(false);

  const sinUnidades = unidades.length === 0;
  /** Destinos de conversión: `suma = true` y distintas de la unidad medida. */
  const unidadesConversion = useMemo(
    () =>
      unidades.filter(
        (u) =>
          u.id !== formUnidadMedidaId &&
          (u.suma || u.id === formConversionAUnidadId)
      ),
    [unidades, formUnidadMedidaId, formConversionAUnidadId]
  );

  const unidadMedida = useMemo(
    () => unidades.find((u) => u.id === formUnidadMedidaId),
    [unidades, formUnidadMedidaId]
  );
  const unidadConversion = useMemo(
    () => unidades.find((u) => u.id === formConversionAUnidadId),
    [unidades, formConversionAUnidadId]
  );

  const unidadCompletaPreview = useMemo(
    () => previewUnidadCompleta(formPresentacionNumerica, unidadMedida),
    [formPresentacionNumerica, unidadMedida]
  );
  const unidadConvertidaCompletaPreview = useMemo(
    () =>
      previewUnidadCompleta(formConversionAUnidadPresentacion, unidadConversion),
    [formConversionAUnidadPresentacion, unidadConversion]
  );

  const cargar = useCallback(async () => {
    setLoading(true);
    try {
      const res: ActionResult<EstPorProdPresentacionItem[]> =
        await listarEstPorProdPresentacionesAction();
      if (!res.ok) {
        toast.error(res.error ?? "No se pudieron cargar las presentaciones.");
        setItems([]);
        return;
      }
      setItems(res.data);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    setItems(itemsIniciales);
    setBusqueda("");
    setEditingItem(null);
    setFormUnidadMedidaId("");
    setFormPresentacionNumerica("");
    setFormConversionAUnidadId("");
    setFormConversionAUnidadPresentacion("");
    setBorrarTarget(null);
    setUnidadesRecargadas(null);
    setModalUnidadesOpen(false);
    setUnidadesCambiaron(false);
    if (soloCrear) return;
    setFormOpen(false);
    void cargar();
  }, [open, cargar, itemsIniciales, soloCrear]);

  async function recargarUnidades() {
    const res = await listarEstPorProdUnPresentacionesAction();
    if (!res.ok) {
      toast.error(res.error ?? "No se pudieron cargar las unidades.");
      return;
    }
    const ids = new Set(res.data.map((u) => u.id));
    setUnidadesRecargadas(res.data);
    if (!ids.has(formUnidadMedidaId)) setFormUnidadMedidaId("");
    if (!ids.has(formConversionAUnidadId)) setFormConversionAUnidadId("");
  }

  function onChangeModalUnidades(next: boolean) {
    setModalUnidadesOpen(next);
    if (next || !unidadesCambiaron) return;
    setUnidadesCambiaron(false);
    void recargarUnidades();
    void cargar();
    onCatalogoChanged?.();
  }

  const listaFiltrada = useMemo(() => {
    const q = busqueda.trim();
    if (!q) return items;
    return items.filter((item) =>
      matchByMultiTerm(
        [
          item.texto,
          etiquetaPresentacionMedida(item),
          etiquetaPresentacionConversion(item),
        ],
        q
      )
    );
  }, [items, busqueda]);

  function resetForm() {
    setEditingItem(null);
    setFormUnidadMedidaId("");
    setFormPresentacionNumerica("");
    setFormConversionAUnidadId("");
    setFormConversionAUnidadPresentacion("");
  }

  function abrirCrear() {
    if (!esEditor || pending || sinUnidades) return;
    resetForm();
    setFormOpen(true);
  }

  function abrirEditar(item: EstPorProdPresentacionItem) {
    if (!esEditor || pending || sinUnidades) return;
    setEditingItem(item);
    setFormUnidadMedidaId(item.unidadMedidaId);
    setFormPresentacionNumerica(item.presentacionNumericaTexto);
    setFormConversionAUnidadId(item.conversionAUnidadId ?? "");
    setFormConversionAUnidadPresentacion(
      item.conversionAUnidadPresentacion == null
        ? ""
        : formatoNumeroInput(item.conversionAUnidadPresentacion)
    );
    setFormOpen(true);
  }

  const conversionParcial =
    (formConversionAUnidadId.length > 0) !==
    (formConversionAUnidadPresentacion.trim().length > 0);

  const formValido =
    formUnidadMedidaId.length > 0 &&
    formPresentacionNumerica.trim().length > 0 &&
    !conversionParcial &&
    (formConversionAUnidadId.length === 0 ||
      formConversionAUnidadId !== formUnidadMedidaId);

  function onChangeUnidadMedida(nextId: string) {
    setFormUnidadMedidaId(nextId);
    if (formConversionAUnidadId === nextId) {
      setFormConversionAUnidadId("");
      setFormConversionAUnidadPresentacion("");
    }
  }

  function onChangeConversionUnidad(nextId: string) {
    if (nextId === SIN_CONVERSION) {
      setFormConversionAUnidadId("");
      setFormConversionAUnidadPresentacion("");
      return;
    }
    setFormConversionAUnidadId(nextId);
  }

  async function handleGuardarForm() {
    if (!esEditor || !formValido || pending) return;
    setPending(true);
    try {
      const conConversion = formConversionAUnidadId.length > 0;
      const payload = {
        unidadMedidaId: formUnidadMedidaId,
        presentacionNumerica: formPresentacionNumerica,
        conversionAUnidadId: conConversion ? formConversionAUnidadId : null,
        conversionAUnidadPresentacion: conConversion
          ? formConversionAUnidadPresentacion
          : null,
      };
      if (editingItem) {
        const res = await editarEstPorProdPresentacionAction({
          id: editingItem.id,
          ...payload,
        });
        if (!res.ok) {
          toast.error(res.error ?? "No se pudo guardar.");
          return;
        }
        toast.success("Presentación actualizada.");
      } else {
        const res = await crearEstPorProdPresentacionAction(payload);
        if (!res.ok) {
          toast.error(res.error ?? "No se pudo crear.");
          return;
        }
        toast.success("Presentación creada.");
        if (soloCrear) {
          onCreado?.(res.data.id);
          onOpenChange(false);
          return;
        }
      }
      setFormOpen(false);
      resetForm();
      await cargar();
      onCatalogoChanged?.();
    } finally {
      setPending(false);
    }
  }

  async function confirmarBorrar() {
    if (!borrarTarget || borrando) return;
    setBorrando(true);
    try {
      const res = await eliminarEstPorProdPresentacionAction({ id: borrarTarget.id });
      if (!res.ok) {
        toast.error(res.error ?? "No se pudo eliminar.");
        return;
      }
      toast.success("Presentación eliminada.");
      setBorrarTarget(null);
      await cargar();
      onCatalogoChanged?.();
    } finally {
      setBorrando(false);
    }
  }

  return (
    <>
      <Dialog
        open={soloCrear ? false : open}
        onOpenChange={(next) => !pending && !borrando && onOpenChange(next)}
      >
        <AppModal
          title="Gestion Presentacion"
          size="lg"
          className={MODAL_MAX_W_XL_CLASS}
          scrollBody
          hideBodyScrollbars
          actions={
            <Button
              type="button"
              variant="outline"
              disabled={pending}
              onClick={() => onOpenChange(false)}
            >
              Cerrar
            </Button>
          }
        >
          <div className={FLEX_COL_GAP_4_CLASS}>
            {sinUnidades ? (
              <p className={TEXT_XS_MUTED_CLASS}>
                Primero creá al menos una unidad en «Gestion Unidades» para poder agregar
                presentaciones.
              </p>
            ) : null}
            <GestionarListaBusquedaBar
              value={busqueda}
              onValueChange={setBusqueda}
              placeholder="BUSCAR PRESENTACIÓN..."
              searchAriaLabel="Buscar presentación"
              mostrarAgregar={esEditor}
              addAriaLabel="Agregar presentación"
              addDisabled={pending || sinUnidades}
              onAgregar={abrirCrear}
            />

            <div className={MIN_H_12REM_CLASS}>
              {loading ? (
                <p className={TEXT_SM_MUTED_CLASS}>Cargando...</p>
              ) : items.length === 0 ? (
                <p className={TEXT_SM_MUTED_CLASS}>
                  {sinUnidades
                    ? "No hay presentaciones. Creá unidades primero y luego usá el botón +."
                    : "No hay presentaciones. Usá el botón + para agregar la primera."}
                </p>
              ) : listaFiltrada.length === 0 ? (
                <p className={TEXT_SM_MUTED_CLASS}>
                  Ninguna presentación coincide con la búsqueda.
                </p>
              ) : (
                <ul className={GESTIONAR_LIST_UL_CLASS}>
                  {listaFiltrada.map((item) => (
                    <li
                      key={item.id}
                      className={GESTIONAR_LIST_ROW_CLASS}
                    >
                      <div className={MIN_W_0_FLEX_1_TEXT_LEFT_CLASS}>
                        <p className={TRUNCATE_FONT_MEDIUM_FOREGROUND_CLASS}>{item.texto}</p>
                        {item.conversionAUnidad ? (
                          <p className={TEXT_XS_MUTED_CLASS}>
                            {`= ${etiquetaPresentacionConversion(item)}`}
                          </p>
                        ) : null}
                      </div>
                      {esEditor ? (
                        <GestionarListaFilaAcciones
                          etiqueta={item.texto}
                          disabled={pending}
                          disabledEditar={pending || sinUnidades}
                          onEditar={() => abrirEditar(item)}
                          onEliminar={() => setBorrarTarget(item)}
                        />
                      ) : null}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </AppModal>
      </Dialog>

      <Dialog
        open={soloCrear ? open : formOpen}
        onOpenChange={(next) => {
          if (pending) return;
          setFormOpen(next);
          if (!next) {
            resetForm();
            if (soloCrear) onOpenChange(false);
          }
        }}
      >
        <AppModal
          title={editingItem ? "Editar Presentacion" : "Nueva Presentacion"}
          size="sm"
          scrollBody
          hideBodyScrollbars
          actions={
            <div className={MODAL_FOOTER_ACTIONS_CLASS}>
              <Button
                type="button"
                variant="outline"
                disabled={pending}
                onClick={() => {
                  setFormOpen(false);
                  resetForm();
                  if (soloCrear) onOpenChange(false);
                }}
              >
                Cancelar
              </Button>
              <Button
                type="button"
                disabled={pending || !formValido}
                onClick={() => void handleGuardarForm()}
              >
                Guardar
              </Button>
            </div>
          }
        >
          <div className={FLEX_COL_GAP_4_CLASS}>
            <section className={FLEX_COL_GAP_3_CLASS} aria-labelledby="presentacion-form-seccion">
              <ModalMicroLabel
                id="presentacion-form-seccion"
                align="center"
                className="font-bold"
              >
                Presentacion
              </ModalMicroLabel>
              <div className={FLEX_COL_GAP_1_CLASS}>
                <ModalMicroLabel>Unidad medida</ModalMicroLabel>
                <div className={FLEX_ITEMS_CENTER_GAP_2_CLASS}>
                  <div className={MIN_W_0_FLEX_1_CLASS}>
                    <Select
                      value={formUnidadMedidaId ?? ""}
                      onValueChange={onChangeUnidadMedida}
                      disabled={pending}
                    >
                      <SelectTrigger className={INPUT_FILTRO_W_FULL_CLASS} aria-label="Unidad medida">
                        <SelectValue placeholder="SELECCIONAR UNIDAD" />
                      </SelectTrigger>
                      <SelectContent
                        position="popper"
                        side="bottom"
                        align="start"
                        className={SELECT_CONTENT_FILTRO_MAX_H_60_CLASS}
                      >
                        {unidades.map((u) => (
                          <SelectItem key={u.id} value={u.id}>
                            {u.unidad}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  {esEditor ? (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className={SELECT_SIDE_ICON_BTN_CLASS}
                      aria-label="Gestionar unidades de medida"
                      title="Gestionar unidades de medida"
                      disabled={pending}
                      onClick={() => setModalUnidadesOpen(true)}
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                  ) : null}
                </div>
              </div>
              <div className={FLEX_COL_GAP_1_CLASS}>
                <ModalMicroLabel>Presentacion numerica</ModalMicroLabel>
                <Input
                  value={formPresentacionNumerica}
                  onChange={(e) => setFormPresentacionNumerica(e.target.value)}
                  placeholder="Ej. 0,44"
                  inputMode="decimal"
                  disabled={pending}
                  autoFocus
                />
              </div>
              <div className={FLEX_COL_GAP_1_CLASS}>
                <ModalMicroLabel>Unidad completa</ModalMicroLabel>
                <Input
                  value={unidadCompletaPreview}
                  readOnly
                  tabIndex={-1}
                  placeholder="Se forma con unidad + número"
                  className={INPUT_READONLY_CLASS}
                  aria-label="Unidad completa"
                />
              </div>
            </section>

            <section
              className={cn(FLEX_COL_GAP_3_CLASS, "border-t border-border pt-4")}
              aria-labelledby="conversion-form-seccion"
            >
              <ModalMicroLabel
                id="conversion-form-seccion"
                align="center"
                className="font-bold"
              >
                Conversion
              </ModalMicroLabel>
              <div className={FLEX_COL_GAP_1_CLASS}>
                <ModalMicroLabel>Convertir a un.</ModalMicroLabel>
                <Select
                  value={formConversionAUnidadId || SIN_CONVERSION}
                  onValueChange={onChangeConversionUnidad}
                  disabled={pending || !formUnidadMedidaId}
                >
                  <SelectTrigger
                    className={INPUT_FILTRO_W_FULL_CLASS}
                    aria-label="Convertir a un."
                  >
                    <SelectValue placeholder="SIN CONVERSIÓN" />
                  </SelectTrigger>
                  <SelectContent
                    position="popper"
                    side="bottom"
                    align="start"
                    className={SELECT_CONTENT_FILTRO_MAX_H_60_CLASS}
                  >
                    <SelectItem value={SIN_CONVERSION}>SIN CONVERSION</SelectItem>
                    {unidadesConversion.map((u) => (
                      <SelectItem key={u.id} value={u.id}>
                        {u.unidad}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className={FLEX_COL_GAP_1_CLASS}>
                <ModalMicroLabel>Convertir a presentacion.</ModalMicroLabel>
                <Input
                  value={formConversionAUnidadPresentacion}
                  onChange={(e) => setFormConversionAUnidadPresentacion(e.target.value)}
                  placeholder="Ej. 0,44"
                  inputMode="decimal"
                  disabled={pending || !formConversionAUnidadId}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      void handleGuardarForm();
                    }
                  }}
                />
              </div>
              <div className={FLEX_COL_GAP_1_CLASS}>
                <ModalMicroLabel>Unidad convertida completa</ModalMicroLabel>
                <Input
                  value={unidadConvertidaCompletaPreview}
                  readOnly
                  tabIndex={-1}
                  placeholder="Se forma con unidad + número"
                  className={INPUT_READONLY_CLASS}
                  aria-label="Unidad convertida completa"
                />
              </div>
            </section>
          </div>
        </AppModal>
      </Dialog>

      <Dialog
        open={Boolean(borrarTarget)}
        onOpenChange={(o) => !o && !borrando && setBorrarTarget(null)}
      >
        <AppModal
          title="Eliminar Presentacion"
          size="sm"
          actions={
            <div className={MODAL_FOOTER_ACTIONS_CLASS}>
              <Button
                type="button"
                variant="outline"
                disabled={borrando}
                onClick={() => setBorrarTarget(null)}
              >
                Cancelar
              </Button>
              <Button
                type="button"
                variant="destructive"
                disabled={borrando}
                onClick={() => void confirmarBorrar()}
              >
                Eliminar
              </Button>
            </div>
          }
        >
          <p className={TEXT_SM_MUTED_CLASS}>
            ¿Eliminar la presentación{" "}
            <span className={FONT_SEMIBOLD_FOREGROUND_CLASS}>{borrarTarget?.texto}</span>
            {borrarTarget?.conversionAUnidad
              ? ` (= ${etiquetaPresentacionConversion(borrarTarget)})`
              : ""}
            ? Esta acción no se puede deshacer.
          </p>
        </AppModal>
      </Dialog>

      {esEditor ? (
        <GestionarEstPorProdUnPresentacionModal
          open={modalUnidadesOpen}
          onOpenChange={onChangeModalUnidades}
          itemsIniciales={unidades}
          esEditor={esEditor}
          onCatalogoChanged={() => setUnidadesCambiaron(true)}
        />
      ) : null}
    </>
  );
}
