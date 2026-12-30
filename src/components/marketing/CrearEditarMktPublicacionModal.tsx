"use client";

import { useEffect, useMemo, useState } from "react";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { Dialog } from "@/components/ui/dialog";
import AppModal from "@/components/shared/AppModal";
import ModalMicroLabel from "@/components/shared/ModalMicroLabel";
import MktMultiSelectCatalogo from "@/components/marketing/MktMultiSelectCatalogo";
import CrearEditarMktIdeaDetalleModal from "@/components/marketing/CrearEditarMktIdeaDetalleModal";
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
  crearMktPublicacionAction,
  editarMktPublicacionAction,
} from "@/actions/mktPublicaciones";
import type { MktCatalogoNombreItem } from "@/lib/mktPublicacionesCatalogo";
import type { MktIdeaDetalleItem, MktIdeaSeccionItem } from "@/lib/mktPublicacionesIdeas";
import type { MktPublicacionCalendarioItem } from "@/lib/mktPublicaciones";
import { formatIsoYmdDdMmYyyyArgentina } from "@/lib/fechaArgentina";
import { cn } from "@/lib/utils";
import {
  FLEX_COL_DIVIDE_Y_PRIMARY_25_CLASS,
  FLEX_COL_GAP_1_CLASS,
  FLEX_ITEMS_CENTER_GAP_2_CLASS,
  MIN_W_0_FLEX_1_CLASS,
  MODAL_FOOTER_ACTIONS_CLASS,
  TEXT_SM_FONT_MEDIUM_FOREGROUND_CLASS,
  TEXT_XS_FONT_BOLD_UPPER_TRACKING_PRIMARY_CLASS,
} from "@/lib/ui-classes";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  modo: "crear" | "editar";
  fechaIso: string;
  redes: MktCatalogoNombreItem[];
  contenidos: MktCatalogoNombreItem[];
  seccionesIdeas: MktIdeaSeccionItem[];
  /** Obligatorio en modo editar. */
  item?: MktPublicacionCalendarioItem | null;
  onSuccess?: () => void;
  /** Tras crear una idea desde el «+» (refresca jerarquía en el padre). */
  onIdeasChange?: () => void;
}

export default function CrearEditarMktPublicacionModal({
  open,
  onOpenChange,
  modo,
  fechaIso,
  redes,
  contenidos,
  seccionesIdeas,
  item = null,
  onSuccess,
  onIdeasChange,
}: Props) {
  const [redIds, setRedIds] = useState<string[]>([]);
  const [tipoContenidoId, setTipoContenidoId] = useState("");
  const [seccionId, setSeccionId] = useState("");
  const [ideaDetalleId, setIdeaDetalleId] = useState("");
  const [contenidoUrl, setContenidoUrl] = useState("");
  const [saving, setSaving] = useState(false);
  const [openNuevaIdea, setOpenNuevaIdea] = useState(false);
  /** Ideas creadas en esta sesión (antes del refresh del padre). */
  const [ideasLocales, setIdeasLocales] = useState<MktIdeaDetalleItem[]>([]);

  useEffect(() => {
    if (!open) return;
    setIdeasLocales([]);
    setOpenNuevaIdea(false);
    if (modo === "editar" && item) {
      setRedIds([...item.redIds]);
      setTipoContenidoId(item.tipoContenidoId);
      setSeccionId(item.ideaSeccionId ?? "");
      setIdeaDetalleId(item.ideaDetalleId ?? "");
      setContenidoUrl(item.contenidoUrl ?? "");
      return;
    }
    setRedIds([]);
    setTipoContenidoId("");
    setSeccionId("");
    setIdeaDetalleId("");
    setContenidoUrl("");
  }, [open, modo, fechaIso, item]);

  const seccionSeleccionada = useMemo(
    () => seccionesIdeas.find((s) => s.id === seccionId) ?? null,
    [seccionesIdeas, seccionId]
  );

  const ideasDisponibles = useMemo(() => {
    if (!seccionId) return [];
    const deJerarquia = seccionSeleccionada?.detalles ?? [];
    const locales = ideasLocales.filter((d) => d.seccionId === seccionId);
    const byId = new Map<string, MktIdeaDetalleItem>();
    for (const d of [...deJerarquia, ...locales]) {
      byId.set(d.id, d);
    }
    return [...byId.values()]
      .filter((d) => !d.usada || d.id === ideaDetalleId)
      .sort((a, b) => a.tituloIdea.localeCompare(b.tituloIdea, "es"));
  }, [seccionId, seccionSeleccionada, ideasLocales, ideaDetalleId]);

  /** Solo lectura: `detalle` de `mkt_publi_ideas_detalle`. */
  const detalleIdea = useMemo(() => {
    if (!ideaDetalleId) return "";
    const local = ideasLocales.find((d) => d.id === ideaDetalleId);
    if (local) return local.detalle.trim();
    for (const seccion of seccionesIdeas) {
      const idea = seccion.detalles.find((d) => d.id === ideaDetalleId);
      if (idea) return idea.detalle.trim();
    }
    return modo === "editar" ? (item?.publicacion.trim() ?? "") : "";
  }, [ideaDetalleId, ideasLocales, seccionesIdeas, modo, item]);

  function handleSeccionChange(nextSeccionId: string) {
    setSeccionId(nextSeccionId);
    setIdeaDetalleId("");
  }

  function handleIdeaChange(nextIdeaId: string) {
    setIdeaDetalleId(nextIdeaId);
    const idea =
      ideasLocales.find((d) => d.id === nextIdeaId) ??
      seccionSeleccionada?.detalles.find((d) => d.id === nextIdeaId);
    if (!idea) return;
    if (idea.redIds.length > 0) {
      setRedIds([...idea.redIds]);
    }
  }

  const puedeGuardar =
    Boolean(fechaIso) &&
    redIds.length > 0 &&
    Boolean(tipoContenidoId) &&
    Boolean(seccionId) &&
    Boolean(ideaDetalleId) &&
    (modo === "crear" || Boolean(item?.id));

  async function handleSubmit() {
    if (!puedeGuardar || saving) return;
    setSaving(true);
    try {
      const res =
        modo === "crear"
          ? await crearMktPublicacionAction({
              fechaIso,
              redIds,
              tipoContenidoId,
              ideaDetalleId,
              contenidoUrl: contenidoUrl.trim(),
            })
          : await editarMktPublicacionAction({
              id: item!.id,
              fechaIso,
              redIds,
              tipoContenidoId,
              ideaDetalleId,
              contenidoUrl: contenidoUrl.trim(),
            });
      if (!res.ok) {
        toast.error(res.error ?? "No se pudo guardar.");
        return;
      }
      toast.success(modo === "crear" ? "Publicación creada." : "Publicación actualizada.");
      onOpenChange(false);
      onSuccess?.();
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <Dialog
        open={open}
        onOpenChange={(next) => {
          if (saving && !next) return;
          if (openNuevaIdea && !next) return;
          onOpenChange(next);
        }}
      >
        <AppModal
          title={modo === "crear" ? "Nueva Publicación" : "Editar Publicación"}
          size="md"
          className="max-w-lg"
          scrollBody
          hideBodyScrollbars
          actions={
            <div className={MODAL_FOOTER_ACTIONS_CLASS}>
              <Button type="button" variant="outline" disabled={saving} onClick={() => onOpenChange(false)}>
                Cancelar
              </Button>
              <Button
                type="button"
                disabled={saving || !puedeGuardar}
                onClick={() => void handleSubmit()}
              >
                Guardar
              </Button>
            </div>
          }
        >
          <div className={FLEX_COL_DIVIDE_Y_PRIMARY_25_CLASS}>
            <section className="flex flex-col gap-3 pb-4" aria-labelledby="mkt-pub-sec-publicacion">
              <h3
                id="mkt-pub-sec-publicacion"
                className={TEXT_XS_FONT_BOLD_UPPER_TRACKING_PRIMARY_CLASS}
              >
                Publicación
              </h3>
              <div className={FLEX_COL_GAP_1_CLASS}>
                <ModalMicroLabel>Fecha</ModalMicroLabel>
                <p className={TEXT_SM_FONT_MEDIUM_FOREGROUND_CLASS}>
                  {fechaIso ? formatIsoYmdDdMmYyyyArgentina(fechaIso) : "—"}
                </p>
              </div>
              <MktMultiSelectCatalogo
                opciones={redes}
                selectedIds={redIds}
                onChange={setRedIds}
                placeholder="RED"
                emptyPlaceholder="SIN REDES CARGADAS"
                ariaLabel="Redes"
                disabled={saving}
              />
              <Select
                value={tipoContenidoId ?? ""}
                onValueChange={setTipoContenidoId}
                disabled={saving || contenidos.length === 0}
              >
                <SelectTrigger className="w-full" aria-label="Tipo de contenido">
                  <SelectValue
                    placeholder={
                      contenidos.length === 0 ? "SIN CONTENIDOS CARGADOS" : "TIPO DE CONTENIDO"
                    }
                  />
                </SelectTrigger>
                <SelectContent>
                  {contenidos.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.nombre}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </section>

            <section className="flex flex-col gap-3 py-4" aria-labelledby="mkt-pub-sec-idea">
              <h3
                id="mkt-pub-sec-idea"
                className={TEXT_XS_FONT_BOLD_UPPER_TRACKING_PRIMARY_CLASS}
              >
                Idea
              </h3>
              <div className={FLEX_ITEMS_CENTER_GAP_2_CLASS}>
                <Select
                  value={seccionId ?? ""}
                  onValueChange={handleSeccionChange}
                  disabled={saving || seccionesIdeas.length === 0}
                >
                  <SelectTrigger className={cn(MIN_W_0_FLEX_1_CLASS)} aria-label="Sección">
                    <SelectValue
                      placeholder={
                        seccionesIdeas.length === 0 ? "SIN SECCIONES CARGADAS" : "SECCION"
                      }
                    />
                  </SelectTrigger>
                  <SelectContent>
                    {seccionesIdeas.map((s) => (
                      <SelectItem key={s.id} value={s.id}>
                        {s.nombre}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button
                  type="button"
                  variant="default"
                  size="icon"
                  className="size-9 shrink-0"
                  aria-label="Nueva idea en la sección"
                  disabled={saving || !seccionId}
                  onClick={() => setOpenNuevaIdea(true)}
                >
                  <Plus className="size-4" aria-hidden />
                </Button>
              </div>
              <Select
                value={ideaDetalleId ?? ""}
                onValueChange={handleIdeaChange}
                disabled={saving || !seccionId || ideasDisponibles.length === 0}
              >
                <SelectTrigger className="w-full" aria-label="Idea">
                  <SelectValue
                    placeholder={
                      !seccionId
                        ? "ELEGIR SECCION"
                        : ideasDisponibles.length === 0
                          ? "SIN IDEAS DISPONIBLES"
                          : "IDEA"
                    }
                  />
                </SelectTrigger>
                <SelectContent>
                  {ideasDisponibles.map((idea) => (
                    <SelectItem key={idea.id} value={idea.id}>
                      {idea.tituloIdea}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <div className={FLEX_COL_GAP_1_CLASS}>
                <ModalMicroLabel>Detalle</ModalMicroLabel>
                <p
                  className="min-h-[5.5rem] whitespace-pre-wrap rounded-md border border-border bg-muted/30 px-3 py-2 text-sm text-foreground"
                  aria-label="Detalle de la idea"
                >
                  {detalleIdea || "Seleccioná una idea para ver el detalle."}
                </p>
              </div>
            </section>

            <section className="flex flex-col gap-3 pt-4" aria-labelledby="mkt-pub-sec-contenido">
              <h3
                id="mkt-pub-sec-contenido"
                className={TEXT_XS_FONT_BOLD_UPPER_TRACKING_PRIMARY_CLASS}
              >
                Contenido
              </h3>
              <div className={FLEX_COL_GAP_1_CLASS}>
                <ModalMicroLabel>URL (Google Drive)</ModalMicroLabel>
                <Input
                  type="url"
                  value={contenidoUrl}
                  onChange={(e) => setContenidoUrl(e.target.value)}
                  placeholder="https://drive.google.com/..."
                  disabled={saving}
                  aria-label="URL del contenido"
                  autoComplete="off"
                />
                <p className="text-[11px] text-muted-foreground">
                  Vacío = contenido planificado. Con URL = contenido creado.
                </p>
              </div>
            </section>
          </div>
        </AppModal>
      </Dialog>

      <CrearEditarMktIdeaDetalleModal
        open={openNuevaIdea}
        onOpenChange={setOpenNuevaIdea}
        modo="crear"
        seccionId={seccionId}
        seccionNombre={seccionSeleccionada?.nombre ?? ""}
        onSuccessCreated={(idea) => {
          setIdeasLocales((prev) => [...prev.filter((d) => d.id !== idea.id), idea]);
          setIdeaDetalleId(idea.id);
          onIdeasChange?.();
        }}
      />
    </>
  );
}
