"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Dialog } from "@/components/ui/dialog";
import AppModal from "@/components/shared/AppModal";
import GestionarListaBusquedaBar from "@/components/shared/GestionarListaBusquedaBar";
import GestionarListaFilaAcciones from "@/components/shared/GestionarListaFilaAcciones";
import InputNombreMayusculas from "@/components/shared/InputNombreMayusculas";
import ModalMicroLabel from "@/components/shared/ModalMicroLabel";
import ModalSiNoChoice from "@/components/shared/ModalSiNoChoice";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  crearFinAnaCosFinaPagoAction,
  deshabilitarFinAnaCosFinaPagoAction,
  editarFinAnaCosFinaPagoAction,
  eliminarFinAnaCosFinaPagoAction,
  listarCobrosCuotasAction,
  listarCobrosMetodosAction,
  listarFinAnaCosFinaPagosAction,
  listarFinAnaCosFinaTerminalesMarcasAction,
} from "@/actions/finAnaCosFina";
import { matchByMultiTerm } from "@/lib/busqueda";
import { useIgnorarCierrePadreGestionar } from "@/lib/hooks/useIgnorarCierrePadreGestionar";
import type { CobrosCuotaItem } from "@/lib/cobrosCuotas";
import type { CobrosMetodoItem, FinAnaCosFinaPagoItem } from "@/lib/finAnaCosFinaPagos";
import type { FinAnaCosFinaTerminalMarcaItem } from "@/lib/finAnaCosFinaTerminalesMarcas";
import {
  GESTIONAR_LIST_ROW_CLASS,
  GESTIONAR_LIST_UL_CLASS,
  LIST_ROW_ICON_BTN_CLASS,
  FLEX_COL_GAP_1_CLASS,
  FLEX_COL_GAP_2_CLASS,
  FLEX_COL_GAP_4_CLASS,
  FLEX_ITEMS_CENTER_GAP_2_CLASS,
  FONT_SEMIBOLD_FOREGROUND_CLASS,
  MIN_H_12REM_CLASS,
  MIN_W_0_FLEX_1_CLASS,
  ML_2_TEXT_XS_FONT_SEMIBOLD_MUTED_CLASS,
  MODAL_FOOTER_ACTIONS_CLASS,
  TEXT_SM_MUTED_CLASS,
  TRUNCATE_TEXT_LEFT_FONT_MEDIUM_FOREGROUND_CLASS,
  TRUNCATE_TEXT_XS_MUTED_CLASS,
} from "@/lib/ui-classes";
import { cn } from "@/lib/utils";
import FiltroMultiSelect from "@/components/shared/FiltroMultiSelect";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  pagosIniciales: FinAnaCosFinaPagoItem[];
  entidadesIniciales: FinAnaCosFinaTerminalMarcaItem[];
  esEditor: boolean;
  onCatalogoChanged?: () => void;
}

const MAX_CUOTAS_FORMA = 24;

type FilaCuotaForma = {
  key: string;
  cuotaId: string;
  metodoIds: string[];
};

let filaCuotaSeq = 0;

function nuevaFilaCuota(cuotaId = "", metodoIds: string[] = []): FilaCuotaForma {
  filaCuotaSeq += 1;
  return { key: `cuota-${filaCuotaSeq}`, cuotaId, metodoIds };
}

export default function GestionarPagosFinAnaCosFinaModal({
  open,
  onOpenChange,
  pagosIniciales,
  entidadesIniciales,
  esEditor,
  onCatalogoChanged,
}: Props) {
  const [items, setItems] = useState<FinAnaCosFinaPagoItem[]>(pagosIniciales);
  const [entidades, setEntidades] =
    useState<FinAnaCosFinaTerminalMarcaItem[]>(entidadesIniciales);
  const [metodos, setMetodos] = useState<CobrosMetodoItem[]>([]);
  const [cuotasCatalogo, setCuotasCatalogo] = useState<CobrosCuotaItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [busqueda, setBusqueda] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<FinAnaCosFinaPagoItem | null>(null);
  const [formNombre, setFormNombre] = useState("");
  const [formEntidadIds, setFormEntidadIds] = useState<string[]>([]);
  const [formAlias, setFormAlias] = useState(false);
  const [formAceptaCuotas, setFormAceptaCuotas] = useState(false);
  const [formHabilitada, setFormHabilitada] = useState(true);
  const [formCuotas, setFormCuotas] = useState<FilaCuotaForma[]>([]);
  const [pending, setPending] = useState(false);
  const [borrarTarget, setBorrarTarget] = useState<FinAnaCosFinaPagoItem | null>(null);
  const [borrando, setBorrando] = useState(false);
  const { ignoreParentCloseRef, markNestedDialogClosing } = useIgnorarCierrePadreGestionar();

  const bloqueado = pending || borrando;

  const cargar = useCallback(async () => {
    setLoading(true);
    try {
      const [resPagos, resEntidades, resMetodos, resCuotas] = await Promise.all([
        listarFinAnaCosFinaPagosAction(),
        listarFinAnaCosFinaTerminalesMarcasAction(),
        listarCobrosMetodosAction(),
        listarCobrosCuotasAction(),
      ]);
      if (!resPagos.ok) {
        toast.error(resPagos.error ?? "No se pudieron cargar las formas de pago.");
        setItems([]);
      } else {
        setItems(resPagos.data);
      }
      if (!resEntidades.ok) {
        toast.error(resEntidades.error ?? "No se pudieron cargar las entidades.");
        setEntidades([]);
      } else {
        setEntidades(resEntidades.data);
      }
      if (!resMetodos.ok) {
        toast.error(resMetodos.error ?? "No se pudieron cargar los métodos.");
        setMetodos([]);
      } else {
        setMetodos(resMetodos.data);
      }
      if (!resCuotas.ok) {
        toast.error(resCuotas.error ?? "No se pudieron cargar las cuotas.");
        setCuotasCatalogo([]);
      } else {
        setCuotasCatalogo(resCuotas.data);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    setItems(pagosIniciales);
    setEntidades(entidadesIniciales);
    setBusqueda("");
    setFormOpen(false);
    setEditingItem(null);
    setFormNombre("");
    setFormEntidadIds([]);
    setFormAlias(false);
    setFormAceptaCuotas(false);
    setFormCuotas([]);
    setBorrarTarget(null);
    void cargar();
    // Solo al abrir: no resetear en refresh de props.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- open
  }, [open]);

  const listaFiltrada = useMemo(() => {
    const q = busqueda.trim();
    if (!q) return items;
    return items.filter((item) =>
      matchByMultiTerm(
        [
          item.nombre,
          ...item.entidadNombres,
          item.entidadNombres.length === 0 ? "sin entidad" : "",
        ],
        q
      )
    );
  }, [items, busqueda]);

  function resetForm() {
    setEditingItem(null);
    setFormNombre("");
    setFormEntidadIds([]);
    setFormAlias(false);
    setFormAceptaCuotas(false);
    setFormHabilitada(true);
    setFormCuotas([]);
  }

  function abrirCrear() {
    if (!esEditor || pending) return;
    resetForm();
    setFormOpen(true);
  }

  function abrirEditar(item: FinAnaCosFinaPagoItem) {
    if (!esEditor || pending) return;
    setEditingItem(item);
    setFormNombre(item.nombre);
    setFormEntidadIds([...item.entidadIds]);
    setFormAlias(item.alias);
    setFormAceptaCuotas(item.aceptaCuotas);
    setFormHabilitada(item.habilitada);
    setFormCuotas(
      (item.cuotasConfig ?? []).map((cuota) => nuevaFilaCuota(cuota.cuotaId, cuota.metodoIds))
    );
    setFormOpen(true);
  }

  const pideEntidad = formAlias || formAceptaCuotas;
  const opcionesMetodos = useMemo(
    () =>
      [...metodos]
        .sort((a, b) => a.nombre.localeCompare(b.nombre, "es"))
        .map((metodo) => ({ value: metodo.id, label: metodo.nombre })),
    [metodos]
  );
  const opcionesCuota = useMemo(() => {
    const elegidas = new Set(formCuotas.map((fila) => fila.cuotaId).filter((id) => id.length > 0));
    return cuotasCatalogo
      .filter((cuota) => cuota.habilitada || elegidas.has(cuota.id))
      .sort(
        (a, b) =>
          (a.numero ?? 0) - (b.numero ?? 0) || a.cuotas.localeCompare(b.cuotas, "es")
      );
  }, [cuotasCatalogo, formCuotas]);
  const idsCuotaPermitidos = useMemo(
    () => new Set(opcionesCuota.map((cuota) => cuota.id)),
    [opcionesCuota]
  );
  const idsMetodosPermitidos = useMemo(
    () => new Set(metodos.map((metodo) => metodo.id)),
    [metodos]
  );
  const cuotasElegidas = formCuotas.map((fila) => fila.cuotaId);
  const cuotasValidas =
    !formAceptaCuotas ||
    (formCuotas.length > 0 &&
      cuotasElegidas.every((id) => idsCuotaPermitidos.has(id)) &&
      new Set(cuotasElegidas).size === cuotasElegidas.length &&
      formCuotas.every((fila) =>
        fila.metodoIds.every((id) => idsMetodosPermitidos.has(id))
      ));
  const formValido =
    formNombre.trim().length > 0 && (!pideEntidad || formEntidadIds.length > 0) && cuotasValidas;

  function cuotasPayload(): { cuotaId: string; metodoIds: string[] }[] {
    if (!formAceptaCuotas) return [];
    return formCuotas.flatMap((fila) => {
      if (!fila.cuotaId) return [];
      return [{ cuotaId: fila.cuotaId, metodoIds: fila.metodoIds }];
    });
  }

  function cambiarEntidades(ids: string[]) {
    setFormEntidadIds(ids);
  }

  async function handleGuardarForm() {
    if (!esEditor || !formValido || pending) return;
    setPending(true);
    try {
      if (editingItem) {
        const res = await editarFinAnaCosFinaPagoAction({
          id: editingItem.id,
          nombre: formNombre,
          entidadIds: pideEntidad ? formEntidadIds : [],
          alias: formAlias,
          aceptaCuotas: formAceptaCuotas,
          habilitada: formHabilitada,
          cuotas: cuotasPayload(),
        });
        if (!res.ok) {
          toast.error(res.error ?? "No se pudo guardar.");
          return;
        }
        toast.success("Forma de pago actualizada.");
      } else {
        const res = await crearFinAnaCosFinaPagoAction({
          nombre: formNombre,
          entidadIds: pideEntidad ? formEntidadIds : [],
          alias: formAlias,
          aceptaCuotas: formAceptaCuotas,
          habilitada: formHabilitada,
          cuotas: cuotasPayload(),
        });
        if (!res.ok) {
          toast.error(res.error ?? "No se pudo crear la forma de pago.");
          return;
        }
        toast.success("Forma de pago creada.");
      }
      markNestedDialogClosing();
      setFormOpen(false);
      resetForm();
      await cargar();
      onCatalogoChanged?.();
    } finally {
      setPending(false);
    }
  }

  async function confirmarDeshabilitar() {
    if (!borrarTarget || borrando || !borrarTarget.habilitada) return;
    setBorrando(true);
    try {
      const res = await deshabilitarFinAnaCosFinaPagoAction({ id: borrarTarget.id });
      if (!res.ok) {
        toast.error(res.error ?? "No se pudo deshabilitar.");
        return;
      }
      toast.success("Forma de pago deshabilitada.");
      markNestedDialogClosing();
      setBorrarTarget(null);
      await cargar();
      onCatalogoChanged?.();
    } finally {
      setBorrando(false);
    }
  }

  async function confirmarBorrar() {
    if (!borrarTarget || borrando) return;
    setBorrando(true);
    try {
      const res = await eliminarFinAnaCosFinaPagoAction({ id: borrarTarget.id });
      if (!res.ok) {
        toast.error(res.error ?? "No se pudo eliminar.");
        return;
      }
      toast.success("Forma de pago eliminada.");
      markNestedDialogClosing();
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
        open={open}
        onOpenChange={(next) => {
          if (
            !next &&
            (bloqueado || formOpen || Boolean(borrarTarget) || ignoreParentCloseRef.current)
          ) {
            return;
          }
          onOpenChange(next);
        }}
      >
        <AppModal
          title="GESTIONAR FORMAS PAGO"
          size="lg"
          scrollBody
          hideBodyScrollbars
          actions={
            <Button type="button" variant="outline" disabled={bloqueado} onClick={() => onOpenChange(false)}>
              Cerrar
            </Button>
          }
        >
          <div className={FLEX_COL_GAP_4_CLASS}>
            <GestionarListaBusquedaBar
              value={busqueda}
              onValueChange={setBusqueda}
              placeholder="BUSCAR FORMA DE PAGO O ENTIDAD..."
              searchAriaLabel="Buscar forma de pago"
              mostrarAgregar={esEditor}
              addAriaLabel="Agregar forma de pago"
              addDisabled={bloqueado}
              onAgregar={abrirCrear}
            />

            {esEditor ? (
              <p className={TEXT_SM_MUTED_CLASS}>
                Alias y aceptar cuotas exigen al menos una entidad.
                Las cuotas se vinculan desde Gestionar Cuotas. Los métodos, desde Gestionar Métodos.
              </p>
            ) : null}

            <div className={MIN_H_12REM_CLASS}>
              {loading ? (
                <p className={TEXT_SM_MUTED_CLASS}>Cargando...</p>
              ) : items.length === 0 ? (
                <p className={TEXT_SM_MUTED_CLASS}>
                  No hay formas de pago. Usá el botón + para agregar la primera.
                </p>
              ) : listaFiltrada.length === 0 ? (
                <p className={TEXT_SM_MUTED_CLASS}>
                  Ninguna forma de pago coincide con la búsqueda.
                </p>
              ) : (
                <ul className={GESTIONAR_LIST_UL_CLASS}>
                  {listaFiltrada.map((pago) => (
                    <li
                      key={pago.id}
                      className={GESTIONAR_LIST_ROW_CLASS}
                    >
                      <div className={MIN_W_0_FLEX_1_CLASS}>
                        <p className={TRUNCATE_TEXT_LEFT_FONT_MEDIUM_FOREGROUND_CLASS}>
                          {pago.nombre}
                          <span className={ML_2_TEXT_XS_FONT_SEMIBOLD_MUTED_CLASS}>
                            {pago.habilitada ? "HABILITADA" : "DESHABILITADA"}
                          </span>
                        </p>
                        <p className={TRUNCATE_TEXT_XS_MUTED_CLASS}>
                          {pago.entidadNombres.length > 0
                            ? pago.entidadNombres.join(", ")
                            : "Sin entidades"}
                          {pago.aceptaCuotas ? " · ACEPTA CUOTAS" : ""}
                        </p>
                      </div>
                      {esEditor ? (
                        <GestionarListaFilaAcciones
                          etiqueta={pago.nombre}
                          disabled={bloqueado}
                          onEditar={() => abrirEditar(pago)}
                          onEliminar={() => setBorrarTarget(pago)}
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
        open={formOpen}
        onOpenChange={(next) => {
          if (pending) return;
          if (!next) markNestedDialogClosing();
          setFormOpen(next);
          if (!next) resetForm();
        }}
      >
        <AppModal
          title={editingItem ? "EDITAR FORMA DE PAGO" : "NUEVA FORMA DE PAGO"}
          size="lg"
          scrollBody
          actions={
            <div className={MODAL_FOOTER_ACTIONS_CLASS}>
              <Button
                type="button"
                variant="outline"
                disabled={pending}
                onClick={() => {
                  markNestedDialogClosing();
                  setFormOpen(false);
                  resetForm();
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
            <div className={FLEX_COL_GAP_1_CLASS}>
              <ModalMicroLabel>Nombre</ModalMicroLabel>
              <InputNombreMayusculas
                value={formNombre}
                onValueChange={setFormNombre}
                disabled={pending}
                autoFocus
              />
            </div>
            <ModalSiNoChoice
              label="HABILITADA"
              value={formHabilitada}
              onChange={setFormHabilitada}
              disabled={pending}
            />
            <ModalSiNoChoice
              label="ALIAS"
              value={formAlias}
              onChange={setFormAlias}
              disabled={pending}
            />
            <ModalSiNoChoice
              label="ACEPTA CUOTAS"
              value={formAceptaCuotas}
              onChange={(value) => {
                setFormAceptaCuotas(value);
                if (value && formCuotas.length === 0) setFormCuotas([nuevaFilaCuota()]);
              }}
              disabled={pending}
            />
            {pideEntidad ? (
              <div className={FLEX_COL_GAP_1_CLASS}>
                <ModalMicroLabel>Entidad</ModalMicroLabel>
                {entidades.length === 0 ? (
                  <p className={TEXT_SM_MUTED_CLASS}>
                    No hay entidades. Cargá una desde Gestionar Entidades.
                  </p>
                ) : (
                  <FiltroMultiSelect
                    opciones={entidades.map((entidad) => ({
                      value: entidad.id,
                      label: entidad.nombre,
                    }))}
                    selected={formEntidadIds}
                    onChange={cambiarEntidades}
                    placeholder="SELECCIONAR ENTIDADES"
                    ariaLabel="Seleccionar entidades"
                    disabled={pending}
                  />
                )}
              </div>
            ) : null}
            {formAceptaCuotas ? (
              <div className={FLEX_COL_GAP_2_CLASS}>
                <ModalMicroLabel>Cuotas</ModalMicroLabel>
                {opcionesCuota.length === 0 ? (
                  <p className={TEXT_SM_MUTED_CLASS}>
                    No hay cuotas. Cargalas en Gestionar Cuotas.
                  </p>
                ) : opcionesMetodos.length === 0 ? (
                  <p className={TEXT_SM_MUTED_CLASS}>
                    No hay métodos. Cargalos en Gestionar Métodos.
                  </p>
                ) : (
                  <>
                  {formCuotas.map((fila) => {
                    const ocupadas = new Set(
                      formCuotas
                        .filter((otra) => otra.key !== fila.key && otra.cuotaId)
                        .map((otra) => otra.cuotaId)
                    );
                    return (
                      <div key={fila.key} className={FLEX_ITEMS_CENTER_GAP_2_CLASS}>
                        <Select
                          value={fila.cuotaId || undefined}
                          disabled={pending}
                          onValueChange={(cuotaId) =>
                            setFormCuotas((prev) =>
                              prev.map((actual) =>
                                actual.key === fila.key ? { ...actual, cuotaId } : actual
                              )
                            )
                          }
                        >
                          <SelectTrigger className="h-9 w-52 shrink-0" aria-label="Cuota">
                            <SelectValue placeholder="CUOTAS" />
                          </SelectTrigger>
                          <SelectContent
                            position="popper"
                            side="bottom"
                            align="start"
                            className="select-content-filtro"
                          >
                            {opcionesCuota
                              .filter((cuota) => !ocupadas.has(cuota.id))
                              .map((cuota) => (
                                <SelectItem key={cuota.id} value={cuota.id}>
                                  {cuota.cuotas}
                                </SelectItem>
                              ))}
                          </SelectContent>
                        </Select>
                        <div className={MIN_W_0_FLEX_1_CLASS}>
                          <FiltroMultiSelect
                            opciones={opcionesMetodos}
                            selected={fila.metodoIds}
                            onChange={(metodoIds) =>
                              setFormCuotas((prev) =>
                                prev.map((actual) =>
                                  actual.key === fila.key ? { ...actual, metodoIds } : actual
                                )
                              )
                            }
                            placeholder="MÉTODOS"
                            ariaLabel="Métodos aceptados en la cuota"
                            disabled={pending}
                          />
                        </div>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className={cn(LIST_ROW_ICON_BTN_CLASS, "shrink-0")}
                          aria-label="Quitar cuota"
                          disabled={pending}
                          onClick={() =>
                            setFormCuotas((prev) => prev.filter((actual) => actual.key !== fila.key))
                          }
                        >
                          <Trash2 className="h-4 w-4" aria-hidden />
                        </Button>
                      </div>
                    );
                  })}
                  <Button
                    type="button"
                    variant="outline"
                    className="self-start"
                    disabled={pending || formCuotas.length >= MAX_CUOTAS_FORMA}
                    onClick={() => setFormCuotas((prev) => [...prev, nuevaFilaCuota()])}
                  >
                    <Plus aria-hidden />
                    Nueva Cuota
                  </Button>
                  </>
                )}
              </div>
            ) : null}
          </div>
        </AppModal>
      </Dialog>

      <Dialog
        open={Boolean(borrarTarget)}
        onOpenChange={(o) => {
          if (!o && !borrando) {
            markNestedDialogClosing();
            setBorrarTarget(null);
          }
        }}
      >
        <AppModal
          title="ELIMINAR FORMA DE PAGO"
          size="sm"
          actions={
            <div className={MODAL_FOOTER_ACTIONS_CLASS}>
              <Button
                type="button"
                variant="outline"
                disabled={borrando}
                onClick={() => {
                  markNestedDialogClosing();
                  setBorrarTarget(null);
                }}
              >
                Cancelar
              </Button>
              <Button
                type="button"
                variant="outline"
                disabled={borrando || borrarTarget?.habilitada === false}
                onClick={() => void confirmarDeshabilitar()}
              >
                Deshabilitar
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
            ¿Eliminar la forma de pago{" "}
            <span className={FONT_SEMIBOLD_FOREGROUND_CLASS}>{borrarTarget?.nombre}</span>? Si ya tiene
            cobros o descuentos, no se puede borrar. Deshabilitarla la deja en el catálogo y no aparece
            al registrar un pago.
          </p>
        </AppModal>
      </Dialog>
    </>
  );
}
