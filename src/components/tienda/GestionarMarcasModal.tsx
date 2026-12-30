"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { ChevronDown, ChevronRight, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import AppModal from "@/components/shared/AppModal";
import GestionarListaBusquedaBar from "@/components/shared/GestionarListaBusquedaBar";
import ModalMicroLabel from "@/components/shared/ModalMicroLabel";
import ModalSiNoChoice from "@/components/shared/ModalSiNoChoice";
import {
  crearLineaMarcaAction,
  crearMarcaAction,
  editarLineaMarcaAction,
  editarMarcaAction,
  eliminarLineaMarcaAction,
  eliminarMarcaAction,
  listarMarcasCatalogoAction,
  listarMarcasConLineasAction,
} from "@/actions/listaProductos";
import { matchByMultiTerm } from "@/lib/busqueda";
import type { LineaMarcaCatalogoItem, MarcaCatalogoItem } from "@/lib/listaProductos";
import type { ActionResult } from "@/lib/types";
import { describirFormatoCod, parsearFormatoCod } from "@/lib/tintometricoFormatoCod";
import {
  FLEX_COL_GAP_15_BORDER_T_PX_3_PY_2_PL_12_CLASS,
  FLEX_COL_GAP_1_CLASS,
  FLEX_COL_GAP_4_CLASS,
  FLEX_ITEMS_CENTER_GAP_2_CLASS,
  FLEX_ITEMS_CENTER_GAP_2_PX_3_PY_2_CLASS,
  FLEX_SHRINK_0_ITEMS_CENTER_GAP_15_CLASS,
  FONT_SEMIBOLD_FOREGROUND_CLASS,
  GESTIONAR_LIST_UL_55VH_CLASS,
  H_7_W_7_SHRINK_0_TEXT_PRIMARY_CLASS,
  LIST_ROW_ICON_BTN_CLASS,
  MIN_H_12REM_CLASS,
  MIN_W_0_FLEX_1_TRUNCATE_FONT_MEDIUM_FOREGROUND_CLASS,
  MIN_W_0_FLEX_1_TRUNCATE_SM_FOREGROUND_CLASS,
  ML_2_FLEX_SHRINK_0_ITEMS_CENTER_GAP_15_CLASS,
  ML_2_TEXT_XS_FONT_NORMAL_MUTED_CLASS,
  MODAL_FOOTER_ACTIONS_CLASS,
  MT_1_W_FIT_GAP_15_CLASS,
  ROUNDED_MD_BORDER_BORDER_BG_CARD_CLASS,
  SUB_ROW_ICON_BTN_CLASS,
  TEXT_SM_FOREGROUND_CLASS,
  TEXT_SM_MUTED_CLASS,
  TEXT_XS_MUTED_CLASS,
} from "@/lib/ui-classes";
import { cn } from "@/lib/utils";

type MarcaGestion = MarcaCatalogoItem & { lineas: LineaMarcaCatalogoItem[] };

type FormMarca = {
  tipo: "marca";
  id: string | null;
  nombre: string;
  acepta: boolean;
  formato: string;
  productos: number;
};

type FormLinea = {
  tipo: "linea";
  id: string | null;
  idMarca: string;
  marcaNombre: string;
  nombre: string;
  productos: number;
};

type FormCatalogo = FormMarca | FormLinea;

type BorrarCatalogo = {
  tipo: "marca" | "linea";
  id: string;
  nombre: string;
  productos: number;
};

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  esEditor: boolean;
  onCatalogoChanged?: () => void;
  /** Desde el «+» del producto: abre solo NUEVA MARCA o NUEVA LINEA. */
  soloCrear?: false | "marca" | "linea";
  marcaPadreId?: string | null;
  marcaPadreNombre?: string | null;
  onCreado?: (id: string) => void;
}

export default function GestionarMarcasModal({
  open,
  onOpenChange,
  esEditor,
  onCatalogoChanged,
  soloCrear = false,
  marcaPadreId = null,
  marcaPadreNombre = null,
  onCreado,
}: Props) {
  const [items, setItems] = useState<MarcaGestion[]>([]);
  const [loading, setLoading] = useState(false);
  const [busqueda, setBusqueda] = useState("");
  const [expandidos, setExpandidos] = useState<Set<string>>(() => new Set());
  const [form, setForm] = useState<FormCatalogo | null>(null);
  const [pending, setPending] = useState(false);
  const [borrarTarget, setBorrarTarget] = useState<BorrarCatalogo | null>(null);
  const [borrando, setBorrando] = useState(false);

  const cargar = useCallback(async () => {
    setLoading(true);
    try {
      const [marcas, lineas] = await Promise.all([
        listarMarcasCatalogoAction(),
        listarMarcasConLineasAction(),
      ]);
      if (!marcas.ok) {
        toast.error(marcas.error);
        setItems([]);
        return;
      }
      if (!lineas.ok) {
        toast.error(lineas.error);
        setItems([]);
        return;
      }
      const lineasPorMarca = new Map(lineas.data.map((marca) => [marca.id, marca.lineas]));
      setItems(
        marcas.data.map((marca) => ({
          ...marca,
          lineas: lineasPorMarca.get(marca.id) ?? [],
        })),
      );
    } finally {
      setLoading(false);
    }
  }, []);

  const altaKey = !open || !soloCrear ? "" : soloCrear === "linea" ? `linea:${marcaPadreId ?? ""}` : "marca";
  const [altaAplicada, setAltaAplicada] = useState("");
  if (altaKey !== altaAplicada) {
    setAltaAplicada(altaKey);
    if (altaKey === "marca") {
      setForm({ tipo: "marca", id: null, nombre: "", acepta: false, formato: "", productos: 0 });
    } else if (altaKey.startsWith("linea:")) {
      setForm(
        marcaPadreId
          ? {
              tipo: "linea",
              id: null,
              idMarca: marcaPadreId,
              marcaNombre: marcaPadreNombre ?? "",
              nombre: "",
              productos: 0,
            }
          : null,
      );
    } else if (!altaKey) {
      setForm(null);
    }
  }

  useEffect(() => {
    if (!open || soloCrear) return;
    setBusqueda("");
    setExpandidos(new Set());
    setForm(null);
    setBorrarTarget(null);
    void cargar();
  }, [open, cargar, soloCrear]);

  useEffect(() => {
    if (!open || soloCrear !== "linea" || marcaPadreId) return;
    toast.error("Elegí una marca antes de crear una línea.");
    onOpenChange(false);
  }, [open, soloCrear, marcaPadreId, onOpenChange]);

  const q = busqueda.trim();
  const listaFiltrada = useMemo(() => {
    if (!q) return items;
    return items.filter(
      (marca) =>
        matchByMultiTerm([marca.nombre, marca.formatoCodTintometrico], q) ||
        marca.lineas.some((linea) => matchByMultiTerm([linea.nombre], q)),
    );
  }, [items, q]);

  const formatoTrim = form?.tipo === "marca" ? form.formato.trim() : "";
  const formatoParse = formatoTrim ? parsearFormatoCod(formatoTrim) : null;
  const errorFormato =
    form?.tipo === "marca" && form.acepta && formatoParse && !formatoParse.ok ? formatoParse.error : null;

  function alternarExpandido(id: string) {
    setExpandidos((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function abrirFormMarca(marca: MarcaGestion | null) {
    if (!esEditor || pending) return;
    setForm({
      tipo: "marca",
      id: marca?.id ?? null,
      nombre: marca?.nombre ?? "",
      acepta: marca?.codTintometrico ?? false,
      formato: marca?.formatoCodTintometrico ?? "",
      productos: marca?.productos ?? 0,
    });
  }

  function abrirFormLinea(marca: MarcaGestion, linea: LineaMarcaCatalogoItem | null) {
    if (!esEditor || pending) return;
    setForm({
      tipo: "linea",
      id: linea?.id ?? null,
      idMarca: marca.id,
      marcaNombre: marca.nombre,
      nombre: linea?.nombre ?? "",
      productos: linea?.productos ?? 0,
    });
  }

  async function guardar() {
    if (!esEditor || !form || !form.nombre.trim() || errorFormato || pending) return;
    setPending(true);
    try {
      let res: ActionResult<{ id: string }>;
      if (form.tipo === "marca") {
        const formatoGuardado = formatoTrim && formatoParse?.ok ? formatoTrim : null;
        const payload = {
          nombre: form.nombre,
          codTintometrico: form.acepta,
          formatoCodTintometrico: formatoGuardado,
        };
        res = form.id
          ? await editarMarcaAction({ id: form.id, ...payload })
          : await crearMarcaAction(payload);
      } else {
        res = form.id
          ? await editarLineaMarcaAction({ id: form.id, nombre: form.nombre })
          : await crearLineaMarcaAction({ idMarca: form.idMarca, nombre: form.nombre });
      }
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      const entidad = form.tipo === "marca" ? "Marca" : "Línea";
      toast.success(form.id ? `${entidad} actualizada.` : `${entidad} creada.`);
      if (soloCrear && !form.id) {
        onCreado?.(res.data.id);
        setForm(null);
        onOpenChange(false);
        return;
      }
      if (form.tipo === "linea") {
        const idMarca = form.idMarca;
        setExpandidos((prev) => new Set(prev).add(idMarca));
      }
      setForm(null);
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
      const res =
        borrarTarget.tipo === "marca"
          ? await eliminarMarcaAction({ id: borrarTarget.id })
          : await eliminarLineaMarcaAction({ id: borrarTarget.id });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success(borrarTarget.tipo === "marca" ? "Marca eliminada." : "Línea eliminada.");
      setBorrarTarget(null);
      await cargar();
      onCatalogoChanged?.();
    } finally {
      setBorrando(false);
    }
  }

  const tituloForm = form
    ? `${form.id ? "EDITAR" : "NUEVA"} ${form.tipo === "marca" ? "MARCA" : "LINEA"}`
    : "";

  return (
    <>
      <Dialog
        open={soloCrear ? false : open}
        onOpenChange={(next) => !pending && !borrando && !form && !borrarTarget && onOpenChange(next)}
      >
        <AppModal
          title="GESTIONAR MARCAS & LINEAS"
          size="lg"
          className="max-w-xl"
          scrollBody
          hideBodyScrollbars
          actions={
            <Button type="button" variant="outline" disabled={pending} onClick={() => onOpenChange(false)}>
              Cerrar
            </Button>
          }
        >
          <div className={FLEX_COL_GAP_4_CLASS}>
            <GestionarListaBusquedaBar
              value={busqueda}
              onValueChange={setBusqueda}
              placeholder="BUSCAR MARCA O LINEA..."
              searchAriaLabel="Buscar marca o línea"
              mostrarAgregar={esEditor}
              addAriaLabel="Agregar marca"
              addDisabled={pending}
              onAgregar={() => abrirFormMarca(null)}
            />

            <div className={MIN_H_12REM_CLASS}>
              {loading && items.length === 0 ? (
                <p className={TEXT_SM_MUTED_CLASS}>Cargando...</p>
              ) : listaFiltrada.length === 0 ? (
                <p className={TEXT_SM_MUTED_CLASS}>
                  {items.length === 0 ? "No hay marcas." : "Ninguna marca coincide con la búsqueda."}
                </p>
              ) : (
                <ul className={GESTIONAR_LIST_UL_55VH_CLASS}>
                  {listaFiltrada.map((marca) => {
                    const expandido = Boolean(q) || expandidos.has(marca.id);
                    const Chevron = expandido ? ChevronDown : ChevronRight;
                    return (
                      <li key={marca.id} className={ROUNDED_MD_BORDER_BORDER_BG_CARD_CLASS}>
                        <div className={FLEX_ITEMS_CENTER_GAP_2_PX_3_PY_2_CLASS}>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className={H_7_W_7_SHRINK_0_TEXT_PRIMARY_CLASS}
                            aria-label={expandido ? `Contraer ${marca.nombre}` : `Ver líneas de ${marca.nombre}`}
                            aria-expanded={expandido}
                            onClick={() => alternarExpandido(marca.id)}
                          >
                            <Chevron className="h-4 w-4" />
                          </Button>
                          <p className={MIN_W_0_FLEX_1_TRUNCATE_FONT_MEDIUM_FOREGROUND_CLASS}>
                            {marca.nombre}
                            <span className={ML_2_TEXT_XS_FONT_NORMAL_MUTED_CLASS}>
                              {marca.lineas.length} LINEA(S)
                            </span>
                          </p>
                          {esEditor ? (
                            <div className={ML_2_FLEX_SHRINK_0_ITEMS_CENTER_GAP_15_CLASS}>
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className={LIST_ROW_ICON_BTN_CLASS}
                                aria-label={`Editar ${marca.nombre}`}
                                disabled={pending}
                                onClick={() => abrirFormMarca(marca)}
                              >
                                <Pencil className="h-4 w-4" />
                              </Button>
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className={LIST_ROW_ICON_BTN_CLASS}
                                aria-label={`Eliminar ${marca.nombre}`}
                                disabled={pending}
                                onClick={() =>
                                  setBorrarTarget({
                                    tipo: "marca",
                                    id: marca.id,
                                    nombre: marca.nombre,
                                    productos: marca.productos,
                                  })
                                }
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          ) : null}
                        </div>
                        {expandido ? (
                          <div className={FLEX_COL_GAP_15_BORDER_T_PX_3_PY_2_PL_12_CLASS}>
                            {marca.lineas.length === 0 ? (
                              <p className={TEXT_XS_MUTED_CLASS}>SIN LINEAS.</p>
                            ) : (
                              marca.lineas.map((linea) => (
                                <div key={linea.id} className={FLEX_ITEMS_CENTER_GAP_2_CLASS}>
                                  <p className={MIN_W_0_FLEX_1_TRUNCATE_SM_FOREGROUND_CLASS}>{linea.nombre}</p>
                                  {esEditor ? (
                                    <div className={FLEX_SHRINK_0_ITEMS_CENTER_GAP_15_CLASS}>
                                      <Button
                                        type="button"
                                        variant="ghost"
                                        size="icon"
                                        className={SUB_ROW_ICON_BTN_CLASS}
                                        aria-label={`Editar ${linea.nombre}`}
                                        disabled={pending}
                                        onClick={() => abrirFormLinea(marca, linea)}
                                      >
                                        <Pencil className="h-3.5 w-3.5" />
                                      </Button>
                                      <Button
                                        type="button"
                                        variant="ghost"
                                        size="icon"
                                        className={SUB_ROW_ICON_BTN_CLASS}
                                        aria-label={`Eliminar ${linea.nombre}`}
                                        disabled={pending}
                                        onClick={() =>
                                          setBorrarTarget({
                                            tipo: "linea",
                                            id: linea.id,
                                            nombre: linea.nombre,
                                            productos: linea.productos,
                                          })
                                        }
                                      >
                                        <Trash2 className="h-3.5 w-3.5" />
                                      </Button>
                                    </div>
                                  ) : null}
                                </div>
                              ))
                            )}
                            {esEditor ? (
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                className={MT_1_W_FIT_GAP_15_CLASS}
                                disabled={pending}
                                onClick={() => abrirFormLinea(marca, null)}
                              >
                                <Plus className="h-3.5 w-3.5" aria-hidden />
                                Linea
                              </Button>
                            ) : null}
                          </div>
                        ) : null}
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>
        </AppModal>
      </Dialog>

      <Dialog
        open={soloCrear ? open && Boolean(form) : Boolean(form)}
        onOpenChange={(next) => {
          if (pending || next) return;
          setForm(null);
          if (soloCrear) onOpenChange(false);
        }}
      >
        <AppModal
          title={tituloForm}
          size={form?.tipo === "marca" ? "md" : "sm"}
          actions={
            <div className={MODAL_FOOTER_ACTIONS_CLASS}>
              <Button
                type="button"
                variant="outline"
                disabled={pending}
                onClick={() => {
                  setForm(null);
                  if (soloCrear) onOpenChange(false);
                }}
              >
                Cancelar
              </Button>
              <Button
                type="button"
                disabled={pending || !form?.nombre.trim() || Boolean(errorFormato)}
                onClick={() => void guardar()}
              >
                Guardar
              </Button>
            </div>
          }
        >
          {form?.tipo === "linea" ? (
            <div className={FLEX_COL_GAP_4_CLASS}>
              <div className={FLEX_COL_GAP_1_CLASS}>
                <ModalMicroLabel>MARCA</ModalMicroLabel>
                <p className={TEXT_SM_FOREGROUND_CLASS}>{form.marcaNombre}</p>
              </div>
              <div className={FLEX_COL_GAP_1_CLASS}>
                <ModalMicroLabel>NOMBRE</ModalMicroLabel>
                <Input
                  value={form.nombre}
                  maxLength={120}
                  disabled={pending}
                  autoFocus
                  aria-label="Nombre de la línea"
                  onChange={(e) =>
                    setForm((prev) =>
                      prev && prev.tipo === "linea"
                        ? { ...prev, nombre: e.target.value.toLocaleUpperCase("es-AR") }
                        : prev,
                    )
                  }
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      void guardar();
                    }
                  }}
                />
              </div>
            </div>
          ) : (
            <div className={FLEX_COL_GAP_4_CLASS}>
              <div className={FLEX_COL_GAP_1_CLASS}>
                <ModalMicroLabel>NOMBRE</ModalMicroLabel>
                <Input
                  value={form?.tipo === "marca" ? form.nombre : ""}
                  onChange={(e) =>
                    setForm((prev) => (prev && prev.tipo === "marca" ? { ...prev, nombre: e.target.value } : prev))
                  }
                  placeholder="NOMBRE (SE GUARDA EN MAYÚSCULAS)"
                  disabled={pending}
                  autoFocus
                />
              </div>
              <ModalSiNoChoice
                label="ACEPTA TINTOMÉTRICO"
                value={form?.tipo === "marca" ? form.acepta : false}
                onChange={(acepta) =>
                  setForm((prev) => (prev && prev.tipo === "marca" ? { ...prev, acepta } : prev))
                }
                disabled={pending}
              />
              <div className={FLEX_COL_GAP_1_CLASS}>
                <ModalMicroLabel>FORMATO TINTOMÉTRICO</ModalMicroLabel>
                <Input
                  value={form?.tipo === "marca" ? form.formato : ""}
                  onChange={(e) =>
                    setForm((prev) => (prev && prev.tipo === "marca" ? { ...prev, formato: e.target.value } : prev))
                  }
                  placeholder='EJ.: LLNN NN/NNN  ·  "SW"NNNN  (VACÍO = CÓDIGO LIBRE)'
                  disabled={pending || form?.tipo !== "marca" || !form.acepta}
                  aria-invalid={Boolean(errorFormato) || undefined}
                  className={cn("tabular-nums", errorFormato && "border-destructive")}
                />
                <p className={cn("text-xs", errorFormato ? "text-destructive" : "text-muted-foreground")}>
                  {errorFormato ??
                    (formatoTrim && formatoParse?.ok
                      ? describirFormatoCod(formatoTrim)
                      : 'L = letra · N = número · "…" = texto fijo · espacio / - . = literales')}
                </p>
              </div>
              {form?.tipo === "marca" && form.id && form.productos > 0 ? (
                <p className={TEXT_XS_MUTED_CLASS}>
                  Al renombrar también se actualiza la lista de precios de proveedores.
                </p>
              ) : null}
            </div>
          )}
        </AppModal>
      </Dialog>

      <Dialog open={Boolean(borrarTarget)} onOpenChange={(o) => !o && !borrando && setBorrarTarget(null)}>
        <AppModal
          title={borrarTarget?.tipo === "linea" ? "ELIMINAR LINEA" : "ELIMINAR MARCA"}
          size="sm"
          actions={
            <div className={MODAL_FOOTER_ACTIONS_CLASS}>
              <Button type="button" variant="outline" disabled={borrando} onClick={() => setBorrarTarget(null)}>
                Cancelar
              </Button>
              <Button type="button" variant="destructive" disabled={borrando} onClick={() => void confirmarBorrar()}>
                Eliminar
              </Button>
            </div>
          }
        >
          <p className={TEXT_SM_MUTED_CLASS}>
            {borrarTarget?.tipo === "linea" ? "¿Eliminar la línea " : "¿Eliminar la marca "}
            <span className={FONT_SEMIBOLD_FOREGROUND_CLASS}>{borrarTarget?.nombre}</span>?
            {borrarTarget && borrarTarget.productos > 0
              ? ` Tiene ${borrarTarget.productos} producto(s): no se podrá eliminar.`
              : " Esta acción no se puede deshacer."}
          </p>
        </AppModal>
      </Dialog>
    </>
  );
}
