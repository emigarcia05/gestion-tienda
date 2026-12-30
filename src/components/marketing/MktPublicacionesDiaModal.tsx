"use client";

import { Pencil, Plus, Trash2 } from "lucide-react";
import { Dialog } from "@/components/ui/dialog";
import AppModal from "@/components/shared/AppModal";
import MktRedSocialIcon from "@/components/marketing/MktRedSocialIcon";
import { Button } from "@/components/ui/button";
import type { MktPublicacionCalendarioItem } from "@/lib/mktPublicaciones";
import { formatIsoYmdDdMmYyyyArgentina } from "@/lib/fechaArgentina";
import {
  TABLE_ROW_ACTION_ICON_CLASS,
  TABLE_ROW_ICON_BUTTON_FILLED_BRAND_CLASS,
  FLEX_COL_GAP_4_CLASS,
  FLEX_SHRINK_0_ITEMS_CENTER_GAP_1_CLASS,
  FLEX_W_FULL_JUSTIFY_END_CLASS,
  MIN_W_0_FLEX_1_FLEX_COL_GAP_05_CLASS,
  TEXT_SM_MUTED_CLASS,
  TRUNCATE_TEXT_11_MUTED_CLASS,
} from "@/lib/ui-classes";

import { cn } from "@/lib/utils";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  fechaIso: string;
  publicaciones: MktPublicacionCalendarioItem[];
  esEditor: boolean;
  onCrearNueva: () => void;
  onEditar: (item: MktPublicacionCalendarioItem) => void;
  onEliminar: (item: MktPublicacionCalendarioItem) => void;
}

export default function MktPublicacionesDiaModal({
  open,
  onOpenChange,
  fechaIso,
  publicaciones,
  esEditor,
  onCrearNueva,
  onEditar,
  onEliminar,
}: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <AppModal
        title={`Publicaciones Del Día — ${fechaIso ? formatIsoYmdDdMmYyyyArgentina(fechaIso) : ""}`}
        size="lg"
        className="max-w-2xl"
        scrollBody
        hideBodyScrollbars
        actions={
          <div className={FLEX_W_FULL_JUSTIFY_END_CLASS}>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cerrar
            </Button>
          </div>
        }
      >
        <div className={FLEX_COL_GAP_4_CLASS}>
          {esEditor ? (
            <Button
              type="button"
              variant="default"
              className="h-10 w-full gap-2"
              onClick={onCrearNueva}
            >
              <Plus className="size-4 shrink-0" aria-hidden />
              Crear Nueva Publicación
            </Button>
          ) : null}

          {publicaciones.length === 0 ? (
            <p className={TEXT_SM_MUTED_CLASS}>No hay publicaciones para este día.</p>
          ) : (
            <ul className="flex flex-col divide-y divide-border rounded-lg border border-border">
              {publicaciones.map((item) => (
                <li
                  key={item.id}
                  className="flex items-center gap-3 px-3 py-3"
                >
                  <div className={FLEX_SHRINK_0_ITEMS_CENTER_GAP_1_CLASS}>
                    {(item.redesNombres.length > 0 ? item.redesNombres : ["SIN RED"]).map(
                      (redNombre, idx) => (
                        <span
                          key={`${item.id}-red-${item.redIds[idx] ?? idx}`}
                          className="inline-flex size-8 shrink-0 items-center justify-center rounded-md bg-primary text-primary-foreground"
                          title={redNombre}
                          aria-label={redNombre}
                        >
                          <MktRedSocialIcon redNombre={redNombre} className="size-4" />
                        </span>
                      )
                    )}
                  </div>
                  <div className={MIN_W_0_FLEX_1_FLEX_COL_GAP_05_CLASS}>
                    <p className="line-clamp-2 text-sm font-medium text-foreground" title={item.publicacion}>
                      {item.publicacion}
                    </p>
                    <p className={TRUNCATE_TEXT_11_MUTED_CLASS}>
                      {item.tipoContenidoNombre}
                      {item.redesNombres.length > 0
                        ? ` · ${item.redesNombres.join(", ")}`
                        : ""}
                      {item.contenidoCreado
                        ? " · CONTENIDO: SI"
                        : " · CONTENIDO: NO"}
                    </p>
                    {item.contenidoUrl ? (
                      <a
                        href={item.contenidoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="truncate text-[11px] text-primary underline-offset-2 hover:underline"
                        title={item.contenidoUrl}
                        onClick={(e) => e.stopPropagation()}
                      >
                        Abrir contenido
                      </a>
                    ) : null}
                  </div>
                  {esEditor ? (
                    <div className={FLEX_SHRINK_0_ITEMS_CENTER_GAP_1_CLASS}>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className={cn(TABLE_ROW_ICON_BUTTON_FILLED_BRAND_CLASS, "!h-8 !w-8 !p-1")}
                        title="Editar"
                        aria-label="Editar publicación"
                        onClick={() => onEditar(item)}
                      >
                        <Pencil className={TABLE_ROW_ACTION_ICON_CLASS} aria-hidden />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className={cn(TABLE_ROW_ICON_BUTTON_FILLED_BRAND_CLASS, "!h-8 !w-8 !p-1")}
                        title="Eliminar"
                        aria-label="Eliminar publicación"
                        onClick={() => onEliminar(item)}
                      >
                        <Trash2 className={TABLE_ROW_ACTION_ICON_CLASS} aria-hidden />
                      </Button>
                    </div>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </div>
      </AppModal>
    </Dialog>
  );
}
