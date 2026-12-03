"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Pencil, Plus, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Dialog } from "@/components/ui/dialog";
import AppModal from "@/components/shared/AppModal";
import ModalMicroLabel from "@/components/shared/ModalMicroLabel";
import ModalSiNoChoice from "@/components/shared/ModalSiNoChoice";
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
import type { CobrosCuotaItem } from "@/lib/cobrosCuotas";
import type { CobrosMetodoItem, FinAnaCosFinaPagoItem } from "@/lib/finAnaCosFinaPagos";
import type { FinAnaCosFinaTerminalMarcaItem } from "@/lib/finAnaCosFinaTerminalesMarcas";
import { TABLE_ROW_ICON_BUTTON_FILLED_BRAND_CLASS } from "@/lib/ui-classes";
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

const LIST_ROW_ICON_BTN_CLASS = cn(
  TABLE_ROW_ICON_BUTTON_FILLED_BRAND_CLASS,
  "h-9 w-9 min-h-9 max-h-9"
);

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
  const ignoreParentCloseRef = useRef(false);

  const bloqueado = pending || borrando;

  function markNestedDialogClosing() {
    ignoreParentCloseRef.current = true;
    queueMicrotask(() => {
      ignoreParentCloseRef.current = false;
    });
  }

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
          <div className="flex flex-col gap-4">
            <div className="flex items-center gap-2">
              <div className="relative min-w-0 flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-primary" />
                <Input
                  value={busqueda}
                  onChange={(e) => setBusqueda(e.target.value)}
                  placeholder="BUSCAR FORMA DE PAGO O ENTIDAD..."
                  className="h-10 pl-9"
                  aria-label="Buscar forma de pago"
                />
              </div>
              {esEditor ? (
                <Button
                  type="button"
                  variant="default"
                  size="icon"
                  className="h-10 w-10 shrink-0"
                  aria-label="Agregar forma de pago"
                  disabled={bloqueado}
                  onClick={abrirCrear}
                >
                  <Plus className="h-5 w-5" />
                </Button>
              ) : null}
            </div>

            {esEditor ? (
              <p className="text-sm text-muted-foreground">
                Alias y aceptar cuotas exigen al menos una entidad.
                Las cuotas se vinculan desde Gestionar Cuotas. Los métodos, desde Gestionar Métodos.
              </p>
            ) : null}

            <div className="min-h-[12rem]">
              {loading ? (
                <p className="text-sm text-muted-foreground">Cargando...</p>
              ) : items.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No hay formas de pago. Usá el botón + para agregar la primera.
                </p>
              ) : listaFiltrada.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  Ninguna forma de pago coincide con la búsqueda.
                </p>
              ) : (
                <ul className="flex max-h-[50vh] flex-col gap-2 overflow-y-auto pr-1">
                  {listaFiltrada.map((pago) => (
                    <li
                      key={pago.id}
                      className="flex items-center gap-2 rounded-md border border-border bg-card px-3 py-2"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-left font-medium text-foreground">
                          {pago.nombre}
                          <span className="ml-2 text-xs font-semibold text-muted-foreground">
                            {pago.habilitada ? "HABILITADA" : "DESHABILITADA"}
                          </span>
                          {pago.entidadNombres.length === 0 ? (
                            <span className="ml-2 text-xs font-normal text-muted-foreground">
                              · SIN ENTIDAD
                            </span>
                          ) : null}
                        </p>
                        <p className="truncate text-xs text-muted-foreground">
                          {pago.entidadNombres.length > 0
                            ? pago.entidadNombres.join(", ")
                            : "Sin entidades"}
                          {pago.aceptaCuotas ? " · ACEPTA CUOTAS" : ""}
                        </p>
                      </div>
                      {esEditor ? (
                        <div className="ml-auto flex shrink-0 items-center justify-end gap-1.5">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className={LIST_ROW_ICON_BTN_CLASS}
                            aria-label={`Editar ${pago.nombre}`}
                            disabled={bloqueado}
                            onClick={() => abrirEditar(pago)}
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className={LIST_ROW_ICON_BTN_CLASS}
                            aria-label={`Eliminar ${pago.nombre}`}
                            disabled={bloqueado}
                            onClick={() => setBorrarTarget(pago)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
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
            <div className="flex w-full justify-end gap-2">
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
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-1">
              <ModalMicroLabel>Nombre</ModalMicroLabel>
              <Input
                value={formNombre}
                onChange={(e) => setFormNombre(e.target.value.toLocaleUpperCase("es-AR"))}
                placeholder="NOMBRE (SE GUARDARÁ EN MAYÚSCULAS)"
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
              <div className="flex flex-col gap-1">
                <ModalMicroLabel>Entidad</ModalMicroLabel>
                {entidades.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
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
              <div className="flex flex-col gap-2">
                <ModalMicroLabel>Cuotas</ModalMicroLabel>
                {opcionesCuota.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    No hay cuotas. Cargalas en Gestionar Cuotas.
                  </p>
                ) : opcionesMetodos.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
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
                      <div key={fila.key} className="flex items-center gap-2">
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
                        <div className="min-w-0 flex-1">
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
            <div className="flex w-full justify-end gap-2">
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
          <p className="text-sm text-muted-foreground">
            ¿Eliminar la forma de pago{" "}
            <span className="font-semibold text-foreground">{borrarTarget?.nombre}</span>? Si ya tiene
            cobros o descuentos, no se puede borrar. Deshabilitarla la deja en el catálogo y no aparece
            al registrar un pago.
          </p>
        </AppModal>
      </Dialog>
    </>
  );
}
