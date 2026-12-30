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
import {
  crearRubroAction,
  crearSubRubroAction,
  editarRubroAction,
  editarSubRubroAction,
  eliminarRubroAction,
  eliminarSubRubroAction,
  listarRubrosCatalogoAction,
} from "@/actions/listaProductos";
import { matchByMultiTerm } from "@/lib/busqueda";
import type { RubroCatalogoItem } from "@/lib/listaProductos";
import type { ActionResult } from "@/lib/types";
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
  TEXT_SM_MUTED_CLASS,
  TEXT_XS_MUTED_CLASS,
} from "@/lib/ui-classes";

type TipoCatalogo = "rubro" | "subRubro";

/** Alta / edición de rubro o sub-rubro (`id` null = alta; `idRubro` = rubro padre del sub-rubro). */
type FormCatalogo = {
  tipo: TipoCatalogo;
  id: string | null;
  idRubro: string | null;
  rubroNombre: string | null;
  nombre: string;
  productos: number;
};

type BorrarCatalogo = { tipo: TipoCatalogo; id: string; nombre: string; productos: number };

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  esEditor: boolean;
  onCatalogoChanged?: () => void;
  /** Desde el «+» del producto: abre solo NUEVO RUBRO o NUEVO SUB-RUBRO. */
  soloCrear?: false | "rubro" | "subRubro";
  rubroPadreId?: string | null;
  rubroPadreNombre?: string | null;
  onCreado?: (id: string) => void;
}

export default function GestionarRubrosModal({
  open,
  onOpenChange,
  esEditor,
  onCatalogoChanged,
  soloCrear = false,
  rubroPadreId = null,
  rubroPadreNombre = null,
  onCreado,
}: Props) {
  const [items, setItems] = useState<RubroCatalogoItem[]>([]);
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
      const res = await listarRubrosCatalogoAction();
      if (!res.ok) {
        toast.error(res.error);
        setItems([]);
        return;
      }
      setItems(res.data);
    } finally {
      setLoading(false);
    }
  }, []);

  const altaKey = !open || !soloCrear ? "" : soloCrear === "subRubro" ? `sub:${rubroPadreId ?? ""}` : "rubro";
  const [altaAplicada, setAltaAplicada] = useState("");
  if (altaKey !== altaAplicada) {
    setAltaAplicada(altaKey);
    if (altaKey === "rubro") {
      setForm({
        tipo: "rubro",
        id: null,
        idRubro: null,
        rubroNombre: null,
        nombre: "",
        productos: 0,
      });
    } else if (altaKey.startsWith("sub:")) {
      setForm(
        rubroPadreId && rubroPadreNombre
          ? {
              tipo: "subRubro",
              id: null,
              idRubro: rubroPadreId,
              rubroNombre: rubroPadreNombre,
              nombre: "",
              productos: 0,
            }
          : null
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
    if (!open || soloCrear !== "subRubro" || (rubroPadreId && rubroPadreNombre)) return;
    toast.error("Elegí un rubro antes de crear un sub-rubro.");
    onOpenChange(false);
  }, [open, soloCrear, rubroPadreId, rubroPadreNombre, onOpenChange]);

  const q = busqueda.trim();
  const listaFiltrada = useMemo(() => {
    if (!q) return items;
    return items.filter(
      (r) => matchByMultiTerm([r.nombre], q) || r.subRubros.some((s) => matchByMultiTerm([s.nombre], q))
    );
  }, [items, q]);

  function alternarExpandido(id: string) {
    setExpandidos((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function abrirFormRubro(rubro: RubroCatalogoItem | null) {
    if (!esEditor || pending) return;
    setForm({
      tipo: "rubro",
      id: rubro?.id ?? null,
      idRubro: null,
      rubroNombre: null,
      nombre: rubro?.nombre ?? "",
      productos: rubro?.productos ?? 0,
    });
  }

  function abrirFormSubRubro(rubro: RubroCatalogoItem, sub: RubroCatalogoItem["subRubros"][number] | null) {
    if (!esEditor || pending) return;
    setForm({
      tipo: "subRubro",
      id: sub?.id ?? null,
      idRubro: rubro.id,
      rubroNombre: rubro.nombre,
      nombre: sub?.nombre ?? "",
      productos: sub?.productos ?? 0,
    });
  }

  async function guardar() {
    if (!esEditor || !form || !form.nombre.trim() || pending) return;
    setPending(true);
    try {
      let res: ActionResult<{ id: string }>;
      if (form.tipo === "rubro") {
        res = form.id
          ? await editarRubroAction({ id: form.id, nombre: form.nombre })
          : await crearRubroAction({ nombre: form.nombre });
      } else {
        res = form.id
          ? await editarSubRubroAction({ id: form.id, nombre: form.nombre })
          : await crearSubRubroAction({ idRubro: form.idRubro, nombre: form.nombre });
      }
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      const entidad = form.tipo === "rubro" ? "Rubro" : "Sub-rubro";
      toast.success(form.id ? `${entidad} actualizado.` : `${entidad} creado.`);
      if (soloCrear && !form.id) {
        onCreado?.(res.data.id);
        setForm(null);
        onOpenChange(false);
        return;
      }
      if (form.tipo === "subRubro" && form.idRubro) {
        const idRubro = form.idRubro;
        setExpandidos((prev) => new Set(prev).add(idRubro));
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
        borrarTarget.tipo === "rubro"
          ? await eliminarRubroAction({ id: borrarTarget.id })
          : await eliminarSubRubroAction({ id: borrarTarget.id });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success(borrarTarget.tipo === "rubro" ? "Rubro eliminado." : "Sub-rubro eliminado.");
      setBorrarTarget(null);
      await cargar();
      onCatalogoChanged?.();
    } finally {
      setBorrando(false);
    }
  }

  const tituloForm = form
    ? `${form.id ? "EDITAR" : "NUEVO"} ${form.tipo === "rubro" ? "RUBRO" : "SUB-RUBRO"}`
    : "";
  const entidadBorrar = borrarTarget?.tipo === "subRubro" ? "sub-rubro" : "rubro";

  return (
    <>
      <Dialog
        open={soloCrear ? false : open}
        onOpenChange={(next) => !pending && !borrando && !form && !borrarTarget && onOpenChange(next)}
      >
        <AppModal
          title="GESTIONAR RUBROS & SUBRUBROS"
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
              placeholder="BUSCAR RUBRO O SUB-RUBRO..."
              searchAriaLabel="Buscar rubro o sub-rubro"
              mostrarAgregar={esEditor}
              addAriaLabel="Agregar rubro"
              addDisabled={pending}
              onAgregar={() => abrirFormRubro(null)}
            />

            <div className={MIN_H_12REM_CLASS}>
              {loading && items.length === 0 ? (
                <p className={TEXT_SM_MUTED_CLASS}>Cargando...</p>
              ) : listaFiltrada.length === 0 ? (
                <p className={TEXT_SM_MUTED_CLASS}>
                  {items.length === 0 ? "No hay rubros." : "Ningún rubro coincide con la búsqueda."}
                </p>
              ) : (
                <ul className={GESTIONAR_LIST_UL_55VH_CLASS}>
                  {listaFiltrada.map((r) => {
                    const expandido = Boolean(q) || expandidos.has(r.id);
                    const Chevron = expandido ? ChevronDown : ChevronRight;
                    return (
                      <li key={r.id} className={ROUNDED_MD_BORDER_BORDER_BG_CARD_CLASS}>
                        <div className={FLEX_ITEMS_CENTER_GAP_2_PX_3_PY_2_CLASS}>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className={H_7_W_7_SHRINK_0_TEXT_PRIMARY_CLASS}
                            aria-label={expandido ? `Contraer ${r.nombre}` : `Ver sub-rubros de ${r.nombre}`}
                            aria-expanded={expandido}
                            onClick={() => alternarExpandido(r.id)}
                          >
                            <Chevron className="h-4 w-4" />
                          </Button>
                          <p className={MIN_W_0_FLEX_1_TRUNCATE_FONT_MEDIUM_FOREGROUND_CLASS}>
                            {r.nombre}
                            <span className={ML_2_TEXT_XS_FONT_NORMAL_MUTED_CLASS}>
                              {r.subRubros.length} SUB-RUBRO(S)
                            </span>
                          </p>
                          {esEditor ? (
                            <div className={ML_2_FLEX_SHRINK_0_ITEMS_CENTER_GAP_15_CLASS}>
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className={LIST_ROW_ICON_BTN_CLASS}
                                aria-label={`Editar ${r.nombre}`}
                                disabled={pending}
                                onClick={() => abrirFormRubro(r)}
                              >
                                <Pencil className="h-4 w-4" />
                              </Button>
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className={LIST_ROW_ICON_BTN_CLASS}
                                aria-label={`Eliminar ${r.nombre}`}
                                disabled={pending}
                                onClick={() =>
                                  setBorrarTarget({ tipo: "rubro", id: r.id, nombre: r.nombre, productos: r.productos })
                                }
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          ) : null}
                        </div>
                        {expandido ? (
                          <div className={FLEX_COL_GAP_15_BORDER_T_PX_3_PY_2_PL_12_CLASS}>
                            {r.subRubros.length === 0 ? (
                              <p className={TEXT_XS_MUTED_CLASS}>SIN SUB-RUBROS.</p>
                            ) : (
                              r.subRubros.map((s) => (
                                <div key={s.id} className={FLEX_ITEMS_CENTER_GAP_2_CLASS}>
                                  <p className={MIN_W_0_FLEX_1_TRUNCATE_SM_FOREGROUND_CLASS}>{s.nombre}</p>
                                  {esEditor ? (
                                    <div className={FLEX_SHRINK_0_ITEMS_CENTER_GAP_15_CLASS}>
                                      <Button
                                        type="button"
                                        variant="ghost"
                                        size="icon"
                                        className={SUB_ROW_ICON_BTN_CLASS}
                                        aria-label={`Editar ${s.nombre}`}
                                        disabled={pending}
                                        onClick={() => abrirFormSubRubro(r, s)}
                                      >
                                        <Pencil className="h-3.5 w-3.5" />
                                      </Button>
                                      <Button
                                        type="button"
                                        variant="ghost"
                                        size="icon"
                                        className={SUB_ROW_ICON_BTN_CLASS}
                                        aria-label={`Eliminar ${s.nombre}`}
                                        disabled={pending}
                                        onClick={() =>
                                          setBorrarTarget({
                                            tipo: "subRubro",
                                            id: s.id,
                                            nombre: s.nombre,
                                            productos: s.productos,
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
                                onClick={() => abrirFormSubRubro(r, null)}
                              >
                                <Plus className="h-3.5 w-3.5" aria-hidden />
                                Sub-rubro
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
          size="sm"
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
              <Button type="button" disabled={pending || !form?.nombre.trim()} onClick={() => void guardar()}>
                Guardar
              </Button>
            </div>
          }
        >
          <div className={FLEX_COL_GAP_1_CLASS}>
            {form?.tipo === "subRubro" ? (
              <p className={TEXT_XS_MUTED_CLASS}>
                RUBRO: <span className={FONT_SEMIBOLD_FOREGROUND_CLASS}>{form.rubroNombre}</span>
              </p>
            ) : null}
            <ModalMicroLabel>NOMBRE</ModalMicroLabel>
            <Input
              value={form?.nombre ?? ""}
              onChange={(e) => setForm((prev) => (prev ? { ...prev, nombre: e.target.value } : prev))}
              placeholder="NOMBRE (SE GUARDA EN MAYÚSCULAS)"
              disabled={pending}
              autoFocus
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  void guardar();
                }
              }}
            />
            {form?.tipo === "rubro" && form.id && form.productos > 0 ? (
              <p className={TEXT_XS_MUTED_CLASS}>
                Al renombrar también se actualiza la lista de precios de proveedores.
              </p>
            ) : null}
          </div>
        </AppModal>
      </Dialog>

      <Dialog open={Boolean(borrarTarget)} onOpenChange={(o) => !o && !borrando && setBorrarTarget(null)}>
        <AppModal
          title={borrarTarget?.tipo === "subRubro" ? "ELIMINAR SUB-RUBRO" : "ELIMINAR RUBRO"}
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
            ¿Eliminar el {entidadBorrar}{" "}
            <span className={FONT_SEMIBOLD_FOREGROUND_CLASS}>{borrarTarget?.nombre}</span>?
            {borrarTarget && borrarTarget.productos > 0
              ? ` Tiene ${borrarTarget.productos} producto(s): no se podrá eliminar.`
              : borrarTarget?.tipo === "rubro"
                ? " También se eliminan sus sub-rubros. Esta acción no se puede deshacer."
                : " Esta acción no se puede deshacer."}
          </p>
        </AppModal>
      </Dialog>
    </>
  );
}
