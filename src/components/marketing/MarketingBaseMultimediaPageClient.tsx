"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, Pencil, Plus, Settings2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import ClassicFilteredTableLayout from "@/components/shared/ClassicFilteredTableLayout";
import ColgroupAnchosPct from "@/components/shared/ColgroupAnchosPct";
import CrearEditarMktContenidoUrlDriveModal from "@/components/marketing/CrearEditarMktContenidoUrlDriveModal";
import GestionarMktContenidoDriveTipoModal from "@/components/marketing/GestionarMktContenidoDriveTipoModal";
import FilterBar, {
  FILTER_SELECT_WRAPPER_CLASS,
  FiltroIndividualContainer,
  FilaFiltrosDesplegables,
  FilterRowSearch,
  FilterRowSelection,
  LimpiarFiltrosButton,
  SELECT_TRIGGER_FILTER_CLASS,
} from "@/components/FilterBar";
import FiltroBusquedaInput from "@/components/shared/FiltroBusquedaInput";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  EmptyTableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Dialog } from "@/components/ui/dialog";
import AppModal from "@/components/shared/AppModal";
import { eliminarMktContenidoUrlDriveAction } from "@/actions/mktContenidoUrlDrive";
import type {
  MktContenidoDriveTipoItem,
  MktContenidoUrlDriveItem,
} from "@/lib/mktContenidoUrlDrive";
import { matchByMultiTerm } from "@/lib/busqueda";
import { useFiltrosConBusqueda } from "@/lib/hooks/useFiltrosConBusqueda";
import {
  TABLE_ROW_ACTION_ICON_CLASS,
  TABLE_ROW_CELL_ICON_ACTIONS_FLEX_CLASS,
  TABLE_ROW_ICON_BUTTON_FILLED_BRAND_CLASS,
  TEXTO_LINEA_CLAMP_2_CLASS,
  BTN_H10_PX4_GAP_2_CLASS,
  CONTENEDOR_TABLA_FLEX_CLASS,
  FILTROS_CONTENEDOR_TIENDA_CARD_CLASS,
  FLEX_ITEMS_CENTER_GAP_3_CLASS,
  FLEX_WRAP_ITEMS_CENTER_GAP_2_CLASS,
  FONT_MEDIUM_UPPERCASE_CLASS,
  MODAL_FOOTER_ACTIONS_CLASS,
  SELECT_CONTENT_FILTRO_MAX_H_60_CLASS,
  TABLA_BLOQUE_SECUNDARIO_HEAD_CENTER_CLASS,
  TABLA_GESTION_W_FULL_CLASS,
  TEXT_SM_FOREGROUND_CLASS,
  W_FULL_MIN_W_0_CLASS,
} from "@/lib/ui-classes";

const FILTRO_TODOS = "__todos__";

interface Props {
  items: MktContenidoUrlDriveItem[];
  tipos: MktContenidoDriveTipoItem[];
  esEditor: boolean;
}

export default function MarketingBaseMultimediaPageClient({
  items,
  tipos,
  esEditor,
}: Props) {
  const router = useRouter();
  const [filtroTipoId, setFiltroTipoId] = useState(FILTRO_TODOS);
  const [qDebounced, setQDebounced] = useState("");
  const { q, setQ, handleQChange, isDebouncing, ref: searchRef } = useFiltrosConBusqueda({
    qActual: qDebounced,
    debounceMs: 300,
    onDebouncedSearch: setQDebounced,
  });
  const [modalForm, setModalForm] = useState<
    | { open: false }
    | { open: true; modo: "crear" | "editar"; item?: MktContenidoUrlDriveItem }
  >({ open: false });
  const [modalTipos, setModalTipos] = useState(false);
  const [modalEliminar, setModalEliminar] = useState<
    { open: false } | { open: true; id: string; label: string }
  >({ open: false });
  const [deleting, setDeleting] = useState(false);

  const itemsFiltrados = useMemo(() => {
    return items.filter((item) => {
      if (filtroTipoId !== FILTRO_TODOS && item.tipoId !== filtroTipoId) return false;
      if (qDebounced.trim() && !matchByMultiTerm([item.descripcion], qDebounced)) {
        return false;
      }
      return true;
    });
  }, [items, filtroTipoId, qDebounced]);

  function limpiarFiltros() {
    setFiltroTipoId(FILTRO_TODOS);
    setQ("");
    setQDebounced("");
  }

  function refresh() {
    router.refresh();
  }

  async function handleEliminar() {
    if (!modalEliminar.open || deleting) return;
    setDeleting(true);
    try {
      const res = await eliminarMktContenidoUrlDriveAction({ id: modalEliminar.id });
      if (!res.ok) {
        toast.error(res.error ?? "No se pudo eliminar.");
        return;
      }
      toast.success("Registro eliminado.");
      setModalEliminar({ open: false });
      refresh();
    } finally {
      setDeleting(false);
    }
  }

  return (
    <>
      <ClassicFilteredTableLayout
        title="Marketing"
        subtitle="Base Multimedia"
        contentWidth="full"
        actions={
          esEditor ? (
            <div className={FLEX_WRAP_ITEMS_CENTER_GAP_2_CLASS}>
              <Button
                type="button"
                variant="default"
                className={BTN_H10_PX4_GAP_2_CLASS}
                onClick={() => setModalTipos(true)}
              >
                <Settings2 className="size-4 shrink-0" aria-hidden />
                Gestionar Tipos
              </Button>
              <Button
                type="button"
                variant="default"
                className={BTN_H10_PX4_GAP_2_CLASS}
                onClick={() => setModalForm({ open: true, modo: "crear" })}
              >
                <Plus className="size-4 shrink-0" aria-hidden />
                Nuevo
              </Button>
            </div>
          ) : undefined
        }
        filters={
          <FilterBar className={FILTROS_CONTENEDOR_TIENDA_CARD_CLASS}>
            <FilterRowSelection className={W_FULL_MIN_W_0_CLASS}>
              <FilaFiltrosDesplegables>
                <FiltroIndividualContainer
                  className={FILTER_SELECT_WRAPPER_CLASS}
                  activo={filtroTipoId !== FILTRO_TODOS}
                  onLimpiar={() => setFiltroTipoId(FILTRO_TODOS)}
                >
                  <Select value={filtroTipoId} onValueChange={setFiltroTipoId}>
                    <SelectTrigger
                      className={SELECT_TRIGGER_FILTER_CLASS}
                      aria-label="Tipo"
                    >
                      <SelectValue placeholder="TIPO" />
                    </SelectTrigger>
                    <SelectContent
                      position="popper"
                      side="bottom"
                      align="start"
                      className={SELECT_CONTENT_FILTRO_MAX_H_60_CLASS}
                    >
                      <SelectItem value={FILTRO_TODOS}>TIPO</SelectItem>
                      {tipos.map((t) => (
                        <SelectItem key={t.id} value={t.id}>
                          {t.tipo.toUpperCase()}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </FiltroIndividualContainer>
                <div className={FILTER_SELECT_WRAPPER_CLASS} />
                <div className={FILTER_SELECT_WRAPPER_CLASS} />
                <div className={FILTER_SELECT_WRAPPER_CLASS} />
                <div className={FILTER_SELECT_WRAPPER_CLASS} />
              </FilaFiltrosDesplegables>
            </FilterRowSelection>

            <div className={FLEX_ITEMS_CENTER_GAP_3_CLASS}>
              <FilterRowSearch className="flex-1">
                <FiltroBusquedaInput
                  id="filtro-base-multimedia-descripcion"
                  placeholder="BUSCAR POR DESCRIPCIÓN..."
                  value={q}
                  onChange={handleQChange}
                  isDebouncing={isDebouncing}
                  inputRef={searchRef}
                />
              </FilterRowSearch>
              <LimpiarFiltrosButton onClick={limpiarFiltros} />
            </div>
          </FilterBar>
        }
      >
        <div className={CONTENEDOR_TABLA_FLEX_CLASS}>
            <Table variant="compact" className={TABLA_GESTION_W_FULL_CLASS}>
              <ColgroupAnchosPct anchos={[40, 20, 30, 10]} />
              <TableHeader>
                <TableRow>
                  <TableHead>NOMBRE</TableHead>
                  <TableHead>TIPO</TableHead>
                  <TableHead>DESCRIPCIÓN</TableHead>
                  <TableHead className={TABLA_BLOQUE_SECUNDARIO_HEAD_CENTER_CLASS}>
                    ACCIONES
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {itemsFiltrados.length === 0 ? (
                  <EmptyTableRow
                    colSpan={4}
                    message={
                      items.length === 0
                        ? "No hay registros. Usá Nuevo para crear el primero."
                        : "No hay registros con los filtros aplicados."
                    }
                  />
                ) : (
                  itemsFiltrados.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell className={FONT_MEDIUM_UPPERCASE_CLASS}>{item.nombre}</TableCell>
                      <TableCell className="uppercase">{item.tipoNombre}</TableCell>
                      <TableCell>
                        <span className={TEXTO_LINEA_CLAMP_2_CLASS}>
                          {item.descripcion || "—"}
                        </span>
                      </TableCell>
                      <TableCell className="tabla-bloque-secundario-cell-divider">
                        <div className={TABLE_ROW_CELL_ICON_ACTIONS_FLEX_CLASS}>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className={TABLE_ROW_ICON_BUTTON_FILLED_BRAND_CLASS}
                            title="Ver"
                            aria-label={`Ver ${item.nombre}`}
                            onClick={() =>
                              window.open(item.url, "_blank", "noopener,noreferrer")
                            }
                          >
                            <Eye className={TABLE_ROW_ACTION_ICON_CLASS} aria-hidden />
                          </Button>
                          {esEditor ? (
                            <>
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className={TABLE_ROW_ICON_BUTTON_FILLED_BRAND_CLASS}
                                title="Editar"
                                aria-label={`Editar ${item.nombre}`}
                                onClick={() =>
                                  setModalForm({ open: true, modo: "editar", item })
                                }
                              >
                                <Pencil className={TABLE_ROW_ACTION_ICON_CLASS} aria-hidden />
                              </Button>
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className={TABLE_ROW_ICON_BUTTON_FILLED_BRAND_CLASS}
                                title="Eliminar"
                                aria-label={`Eliminar ${item.nombre}`}
                                onClick={() =>
                                  setModalEliminar({
                                    open: true,
                                    id: item.id,
                                    label: item.nombre,
                                  })
                                }
                              >
                                <Trash2 className={TABLE_ROW_ACTION_ICON_CLASS} aria-hidden />
                              </Button>
                            </>
                          ) : null}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
      </ClassicFilteredTableLayout>

      <CrearEditarMktContenidoUrlDriveModal
        open={modalForm.open}
        onOpenChange={(o) => !o && setModalForm({ open: false })}
        modo={modalForm.open ? modalForm.modo : "crear"}
        item={modalForm.open ? modalForm.item ?? null : null}
        tipos={tipos}
        onSuccess={refresh}
      />

      <GestionarMktContenidoDriveTipoModal
        open={modalTipos}
        onOpenChange={setModalTipos}
        itemsIniciales={tipos}
        esEditor={esEditor}
        onCatalogoChanged={refresh}
      />

      <Dialog
        open={modalEliminar.open}
        onOpenChange={(o) => {
          if (deleting && !o) return;
          if (!o) setModalEliminar({ open: false });
        }}
      >
        <AppModal
          title="Eliminar Contenido"
          size="sm"
          actions={
            <div className={MODAL_FOOTER_ACTIONS_CLASS}>
              <Button
                type="button"
                variant="outline"
                disabled={deleting}
                onClick={() => setModalEliminar({ open: false })}
              >
                Cancelar
              </Button>
              <Button type="button" disabled={deleting} onClick={() => void handleEliminar()}>
                Eliminar
              </Button>
            </div>
          }
        >
          <p className={TEXT_SM_FOREGROUND_CLASS}>
            ¿Eliminar <span className="font-semibold">{modalEliminar.open ? modalEliminar.label : ""}</span>?
          </p>
        </AppModal>
      </Dialog>
    </>
  );
}
