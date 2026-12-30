"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, Pencil, Trash2 } from "lucide-react";
import { DropdownMenu } from "radix-ui";
import { toast } from "sonner";
import { Dialog } from "@/components/ui/dialog";
import AppModal from "@/components/shared/AppModal";
import GestionarListaBusquedaBar from "@/components/shared/GestionarListaBusquedaBar";
import ModalMicroLabel from "@/components/shared/ModalMicroLabel";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  crearProdIaDisenoPrompAction,
  editarProdIaDisenoPrompAction,
  eliminarProdIaDisenoPrompAction,
  listarProdIaDisenoPrompsAction,
} from "@/actions/prodIaDisenoPromp";
import { listarProdIaDisenoPrompVarsAction } from "@/actions/prodIaDisenoPrompVar";
import GestionarProdIaDisenoPrompVarsModal from "@/components/asistente-ia/GestionarProdIaDisenoPrompVarsModal";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  ASISTENTE_IA_PLANTILLA_SUPERFICIE_DEFAULT,
  moduloVariableDesdeSubmodulo,
  resolverVariablesPromptParaUi,
  submoduloCanonicoDesdeBd,
  submodulosPrompDisponiblesParaAlta,
  type AsistenteIaVariablePrompt,
  type ProdIaDisenoPrompItem,
  type ProdIaDisenoPrompVarItem,
} from "@/lib/asistenteIa";
import { matchByMultiTerm } from "@/lib/busqueda";
import type { ActionResult } from "@/lib/types";
import { LIST_ROW_ICON_BTN_CLASS, TEXT_SM_MUTED_CLASS, FLEX_COL_GAP_1_CLASS, FLEX_COL_GAP_2_CLASS, FLEX_COL_GAP_3_CLASS, FLEX_COL_GAP_4_CLASS, FLEX_WRAP_ITEMS_CENTER_GAP_2_CLASS, TEXT_XS_MUTED_CLASS, MIN_H_12REM_CLASS, MIN_W_0_FLEX_1_CLASS, TEXT_SM_FONT_SEMIBOLD_CLASS } from "@/lib/ui-classes";
import { cn } from "@/lib/utils";

/** Módulo del hub al que aplica la fila (el `submodulo` de BD puede ser legacy). */
function etiquetaModulo(item: ProdIaDisenoPrompItem): string {
  return submoduloCanonicoDesdeBd(item.submodulo) ?? item.submodulo;
}

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  itemsIniciales: ProdIaDisenoPrompItem[];
  esEditor: boolean;
  onCatalogoChanged?: () => void;
  onPromptGuardado?: (item: ProdIaDisenoPrompItem) => void;
  onPromptEliminado?: (submodulo: string) => void;
}

export default function GestionarProdIaDisenoPrompModal({
  open,
  onOpenChange,
  itemsIniciales,
  esEditor,
  onCatalogoChanged,
  onPromptGuardado,
  onPromptEliminado,
}: Props) {
  const [items, setItems] = useState<ProdIaDisenoPrompItem[]>(itemsIniciales);
  const [loading, setLoading] = useState(false);
  const [busqueda, setBusqueda] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<ProdIaDisenoPrompItem | null>(
    null,
  );
  const [formSubmodulo, setFormSubmodulo] = useState("");
  const [formPromp, setFormPromp] = useState("");
  const [formUrl, setFormUrl] = useState("");
  const [formPlantillaSuperficies, setFormPlantillaSuperficies] = useState<string>(
    ASISTENTE_IA_PLANTILLA_SUPERFICIE_DEFAULT,
  );
  const [pending, setPending] = useState(false);
  const [borrarTarget, setBorrarTarget] = useState<ProdIaDisenoPrompItem | null>(
    null,
  );
  const [borrando, setBorrando] = useState(false);
  const [varsOpen, setVarsOpen] = useState(false);
  const [varsGuardadas, setVarsGuardadas] = useState<ProdIaDisenoPrompVarItem[]>(
    [],
  );
  const prompTextareaRef = useRef<HTMLTextAreaElement>(null);

  const cargar = useCallback(async () => {
    setLoading(true);
    try {
      const res: ActionResult<ProdIaDisenoPrompItem[]> =
        await listarProdIaDisenoPrompsAction();
      if (!res.ok) {
        toast.error(res.error ?? "No se pudieron cargar los prompts.");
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
    setFormOpen(false);
    setEditingItem(null);
    setFormSubmodulo("");
    setFormPromp("");
    setFormUrl("");
    setFormPlantillaSuperficies(ASISTENTE_IA_PLANTILLA_SUPERFICIE_DEFAULT);
    setBorrarTarget(null);
    setVarsOpen(false);
    setVarsGuardadas([]);
    void cargar();
  }, [open, cargar, itemsIniciales]);

  const listaFiltrada = useMemo(() => {
    const q = busqueda.trim();
    if (!q) return items;
    return items.filter((item) =>
      matchByMultiTerm(
        [etiquetaModulo(item), item.submodulo, item.promp, item.urlRedireccion],
        q,
      ),
    );
  }, [items, busqueda]);

  const submodulosDisponibles = useMemo(
    () => submodulosPrompDisponiblesParaAlta(items),
    [items],
  );

  const submoduloForm =
    editingItem?.submodulo ?? formSubmodulo;
  const esFormDisenarColores =
    moduloVariableDesdeSubmodulo(submoduloForm) === "disenar_colores";
  const variablesDisponibles = useMemo(
    () =>
      resolverVariablesPromptParaUi(
        moduloVariableDesdeSubmodulo(submoduloForm),
        varsGuardadas,
      ),
    [submoduloForm, varsGuardadas],
  );

  async function cargarVars(prompId: string) {
    const res = await listarProdIaDisenoPrompVarsAction({ prompId });
    if (!res.ok) {
      setVarsGuardadas([]);
      return;
    }
    setVarsGuardadas(res.data);
  }

  function abrirCrear() {
    if (!esEditor || pending) return;
    if (submodulosDisponibles.length === 0) {
      toast.error("Sin Módulos Disponibles", {
        description: "Todos los módulos del hub ya tienen prompt.",
      });
      return;
    }
    setEditingItem(null);
    setFormSubmodulo(submodulosDisponibles[0] ?? "");
    setFormPromp("");
    setFormUrl("");
    setFormPlantillaSuperficies(ASISTENTE_IA_PLANTILLA_SUPERFICIE_DEFAULT);
    setVarsGuardadas([]);
    setFormOpen(true);
  }

  function abrirEditar(item: ProdIaDisenoPrompItem) {
    if (!esEditor || pending) return;
    setEditingItem(item);
    setFormSubmodulo(etiquetaModulo(item));
    setFormPromp(item.promp);
    setFormUrl(item.urlRedireccion);
    setFormPlantillaSuperficies(
      item.plantillaSuperficies?.trim() ||
        ASISTENTE_IA_PLANTILLA_SUPERFICIE_DEFAULT,
    );
    setFormOpen(true);
    void cargarVars(item.id);
  }

  function insertarVariable(variable: AsistenteIaVariablePrompt) {
    const el = prompTextareaRef.current;
    const token = variable.token;
    if (!el) {
      setFormPromp((prev) => `${prev}${token}`);
      return;
    }
    const start = el.selectionStart ?? formPromp.length;
    const end = el.selectionEnd ?? formPromp.length;
    const next = `${formPromp.slice(0, start)}${token}${formPromp.slice(end)}`;
    setFormPromp(next);
    requestAnimationFrame(() => {
      el.focus();
      const caret = start + token.length;
      el.setSelectionRange(caret, caret);
    });
  }

  async function handleGuardarForm() {
    if (!esEditor || pending) return;
    setPending(true);
    try {
      if (editingItem) {
        const res = await editarProdIaDisenoPrompAction({
          id: editingItem.id,
          promp: formPromp,
          urlRedireccion: formUrl,
          plantillaSuperficies: esFormDisenarColores
            ? formPlantillaSuperficies
            : null,
        });
        if (!res.ok) {
          toast.error(res.error ?? "No se pudo guardar.");
          return;
        }
        onPromptGuardado?.(res.data);
        toast.success("Prompt Actualizado");
      } else {
        const res = await crearProdIaDisenoPrompAction({
          submodulo: formSubmodulo,
          promp: formPromp,
          urlRedireccion: formUrl,
          plantillaSuperficies: esFormDisenarColores
            ? formPlantillaSuperficies
            : null,
        });
        if (!res.ok) {
          toast.error(res.error ?? "No se pudo crear.");
          return;
        }
        onPromptGuardado?.(res.data);
        toast.success("Prompt Creado");
      }
      setFormOpen(false);
      setEditingItem(null);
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
      const res = await eliminarProdIaDisenoPrompAction({ id: borrarTarget.id });
      if (!res.ok) {
        toast.error(res.error ?? "No se pudo eliminar.");
        return;
      }
      toast.success("Prompt Eliminado");
      onPromptEliminado?.(borrarTarget.submodulo);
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
        onOpenChange={(next) => !pending && !borrando && onOpenChange(next)}
      >
        <AppModal
          title="GESTION PROMP & URL"
          size="lg"
          className="max-w-3xl"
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
            <GestionarListaBusquedaBar
              value={busqueda}
              onValueChange={setBusqueda}
              placeholder="BUSCAR POR SUBMÓDULO..."
              searchAriaLabel="Buscar prompt por submódulo"
              mostrarAgregar={esEditor}
              addAriaLabel="Agregar prompt"
              addDisabled={pending || submodulosDisponibles.length === 0}
              addTitle={
                submodulosDisponibles.length === 0
                  ? "Todos los módulos ya tienen prompt"
                  : undefined
              }
              onAgregar={abrirCrear}
            />

            <div className={MIN_H_12REM_CLASS}>
              {loading ? (
                <p className={TEXT_SM_MUTED_CLASS}>Cargando...</p>
              ) : items.length === 0 ? (
                <p className={TEXT_SM_MUTED_CLASS}>
                  No hay prompts. Usá el botón + para agregar el primero.
                </p>
              ) : listaFiltrada.length === 0 ? (
                <p className={TEXT_SM_MUTED_CLASS}>Sin resultados.</p>
              ) : (
                <ul className={FLEX_COL_GAP_2_CLASS}>
                  {listaFiltrada.map((item) => (
                    <li
                      key={item.id}
                      className="flex items-center gap-2 rounded-lg border border-border bg-muted/30 p-3"
                    >
                      <div className={MIN_W_0_FLEX_1_CLASS}>
                        <p className={TEXT_SM_FONT_SEMIBOLD_CLASS}>
                          {etiquetaModulo(item)}
                        </p>
                      </div>
                      {esEditor ? (
                        <div className="flex shrink-0 gap-1">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className={LIST_ROW_ICON_BTN_CLASS}
                            aria-label={`Editar ${etiquetaModulo(item)}`}
                            disabled={pending || borrando}
                            onClick={() => abrirEditar(item)}
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className={LIST_ROW_ICON_BTN_CLASS}
                            aria-label={`Eliminar ${etiquetaModulo(item)}`}
                            disabled={pending || borrando}
                            onClick={() => setBorrarTarget(item)}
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
          setFormOpen(next);
          if (!next) setEditingItem(null);
        }}
      >
        <AppModal
          title={editingItem ? "Editar Prompt Y Url" : "Nuevo Prompt Y Url"}
          size="lg"
          className="max-w-2xl"
          scrollBody
          actions={
            <>
              <Button
                type="button"
                variant="outline"
                disabled={pending}
                onClick={() => setFormOpen(false)}
              >
                Cancelar
              </Button>
              <Button
                type="button"
                disabled={
                  pending ||
                  !formSubmodulo.trim() ||
                  !formPromp.trim() ||
                  !formUrl.trim()
                }
                onClick={() => void handleGuardarForm()}
              >
                Guardar
              </Button>
            </>
          }
        >
          <div className={FLEX_COL_GAP_3_CLASS}>
            <div className={FLEX_COL_GAP_1_CLASS}>
              <ModalMicroLabel>Submódulo</ModalMicroLabel>
              {editingItem ? (
                <Input
                  value={formSubmodulo}
                  readOnly
                  className="h-10 bg-muted"
                  aria-label="Submódulo (fijo al módulo)"
                  disabled={pending}
                />
              ) : (
                <Select
                  value={formSubmodulo ?? ""}
                  onValueChange={(v) => {
                    setFormSubmodulo(v);
                    if (
                      moduloVariableDesdeSubmodulo(v) === "disenar_colores" &&
                      !formPlantillaSuperficies.trim()
                    ) {
                      setFormPlantillaSuperficies(
                        ASISTENTE_IA_PLANTILLA_SUPERFICIE_DEFAULT,
                      );
                    }
                  }}
                  disabled={pending || submodulosDisponibles.length === 0}
                >
                  <SelectTrigger className="h-10 w-full" aria-label="Submódulo">
                    <SelectValue placeholder="SELECCIONAR MÓDULO" />
                  </SelectTrigger>
                  <SelectContent>
                    {submodulosDisponibles.map((nombre) => (
                      <SelectItem key={nombre} value={nombre}>
                        {nombre}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </div>
            <div className={FLEX_COL_GAP_1_CLASS}>
              <ModalMicroLabel>Prompt</ModalMicroLabel>
              <div className={FLEX_WRAP_ITEMS_CENTER_GAP_2_CLASS}>
                <DropdownMenu.Root modal={false}>
                  <DropdownMenu.Trigger asChild>
                    <Button
                      type="button"
                      variant="default"
                      size="sm"
                      disabled={pending || variablesDisponibles.length === 0}
                      aria-haspopup="menu"
                      title={
                        variablesDisponibles.length === 0
                          ? "Este submódulo no tiene variables"
                          : undefined
                      }
                    >
                      Insertar Variable
                      <ChevronDown className="opacity-80" aria-hidden />
                    </Button>
                  </DropdownMenu.Trigger>
                  <DropdownMenu.Portal>
                    <DropdownMenu.Content
                      className={cn(
                        "z-[200] max-h-[min(18rem,var(--radix-dropdown-menu-content-available-height))] min-w-[14rem] overflow-y-auto rounded-md border border-border bg-popover p-1 text-popover-foreground shadow-md",
                        "data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[side=bottom]:slide-in-from-top-2",
                      )}
                      side="bottom"
                      align="start"
                      sideOffset={4}
                      collisionPadding={8}
                    >
                      {variablesDisponibles.map((variable) => (
                        <DropdownMenu.Item
                          key={variable.clave}
                          className={cn(
                            "cursor-pointer rounded-sm px-2 py-1.5 text-sm outline-none select-none",
                            "focus:bg-accent focus:text-accent-foreground data-[highlighted]:bg-muted",
                          )}
                          title={variable.descripcion}
                          onSelect={() => insertarVariable(variable)}
                        >
                          <span className="flex flex-col gap-0.5">
                            <span className="font-mono text-xs font-semibold">
                              {variable.token}
                            </span>
                            <span className={TEXT_XS_MUTED_CLASS}>
                              {variable.etiqueta}
                            </span>
                          </span>
                        </DropdownMenu.Item>
                      ))}
                    </DropdownMenu.Content>
                  </DropdownMenu.Portal>
                </DropdownMenu.Root>
                {editingItem ? (
                  <Button
                    type="button"
                    variant="default"
                    size="sm"
                    disabled={pending}
                    onClick={() => setVarsOpen(true)}
                  >
                    Gestionar Variables
                  </Button>
                ) : null}
              </div>
              {!editingItem ? (
                <p className={TEXT_XS_MUTED_CLASS}>
                  Guardá el prompt para poder gestionar los nombres de las
                  variables.
                </p>
              ) : null}
              <textarea
                ref={prompTextareaRef}
                value={formPromp}
                onChange={(e) => setFormPromp(e.target.value)}
                rows={8}
                disabled={pending}
                className={cn(
                  "border-input min-h-[8rem] w-full rounded-md border bg-transparent px-3 py-2 text-sm",
                  "text-foreground shadow-xs outline-none",
                  "focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px]",
                  "disabled:cursor-not-allowed disabled:opacity-50",
                )}
              />
            </div>
            <div className={FLEX_COL_GAP_1_CLASS}>
              <ModalMicroLabel>Url Redirección</ModalMicroLabel>
              <Input
                value={formUrl}
                onChange={(e) => setFormUrl(e.target.value)}
                placeholder="https://..."
                className="h-10"
                disabled={pending}
              />
            </div>
            {esFormDisenarColores ? (
              <div className={FLEX_COL_GAP_1_CLASS}>
                <ModalMicroLabel>Plantilla Superficies</ModalMicroLabel>
                <Input
                  value={formPlantillaSuperficies}
                  onChange={(e) => setFormPlantillaSuperficies(e.target.value)}
                  placeholder={ASISTENTE_IA_PLANTILLA_SUPERFICIE_DEFAULT}
                  className="h-10 font-mono text-xs"
                  disabled={pending}
                />
              </div>
            ) : null}
            <p className={TEXT_XS_MUTED_CLASS}>
              Frases opcionales: envolvé el texto con{" "}
              <code className="rounded bg-muted px-1 py-0.5 text-[0.7rem]">
                {"{{#VARIABLE}}…{{/VARIABLE}}"}
              </code>
              . Si la variable queda vacía (p. ej. Combinar), esa frase no se
              incluye en el prompt generado.
            </p>
          </div>
        </AppModal>
      </Dialog>

      <Dialog
        open={borrarTarget != null}
        onOpenChange={(next) => {
          if (borrando) return;
          if (!next) setBorrarTarget(null);
        }}
      >
        <AppModal
          title="Eliminar Prompt"
          size="sm"
          actions={
            <>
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
            </>
          }
        >
          <p className="text-sm text-foreground">
            ¿Eliminar el prompt de{" "}
            <span className="font-semibold">
              {borrarTarget ? etiquetaModulo(borrarTarget) : ""}
            </span>
            ?
          </p>
        </AppModal>
      </Dialog>

      {editingItem ? (
        <GestionarProdIaDisenoPrompVarsModal
          open={varsOpen}
          onOpenChange={setVarsOpen}
          prompId={editingItem.id}
          submodulo={editingItem.submodulo}
          esEditor={esEditor}
          onSaved={(items) => {
            setVarsGuardadas(items);
            onCatalogoChanged?.();
          }}
        />
      ) : null}
    </>
  );
}
