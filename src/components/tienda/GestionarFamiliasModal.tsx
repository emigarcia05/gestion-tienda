"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Pencil, Search } from "lucide-react";
import { toast } from "sonner";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { FiltroIndividualContainer } from "@/components/FilterBar";
import AppModal from "@/components/shared/AppModal";
import ModalMicroLabel from "@/components/shared/ModalMicroLabel";
import {
  EmptyTableRow,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { editarFamiliaAction, listarFamiliasCatalogoAction } from "@/actions/listaProductos";
import { matchByMultiTerm } from "@/lib/busqueda";
import type { FamiliaCatalogoItem } from "@/lib/listaProductos";
import {
  FLEX_COL_GAP_1_CLASS,
  FLEX_COL_GAP_4_CLASS,
  FLEX_ITEMS_CENTER_GAP_2_CLASS,
  GESTIONAR_LIST_ROW_CLASS,
  GESTIONAR_LIST_UL_55VH_CLASS,
  H_10_PL_9_CLASS,
  LIST_ROW_ICON_BTN_CLASS,
  MIN_H_12REM_CLASS,
  MIN_W_0_FLEX_1_TRUNCATE_SM_FOREGROUND_CLASS,
  ML_2_TEXT_XS_MUTED_CLASS,
  RELATIVE_MIN_W_0_FLEX_1_CLASS,
  SEARCH_ICON_ABS_LEFT_3_CLASS,
  TEXT_SM_FOREGROUND_CLASS,
  TEXT_SM_MUTED_CLASS,
} from "@/lib/ui-classes";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  esEditor: boolean;
  onCatalogoChanged?: () => void;
  /** El alta ya no existe: la familia sale de la combinación del producto. */
  soloCrear?: boolean;
  onCreado?: (id: string) => void;
}

export default function GestionarFamiliasModal({
  open,
  onOpenChange,
  esEditor,
  onCatalogoChanged,
  soloCrear = false,
}: Props) {
  const [items, setItems] = useState<FamiliaCatalogoItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [busqueda, setBusqueda] = useState("");
  const [fichaFiltro, setFichaFiltro] = useState<"" | "si" | "no">("");
  const [editing, setEditing] = useState<FamiliaCatalogoItem | null>(null);
  const [formUrl, setFormUrl] = useState("");
  const [pending, setPending] = useState(false);

  const cargar = useCallback(async () => {
    setLoading(true);
    try {
      const res = await listarFamiliasCatalogoAction();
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

  useEffect(() => {
    if (!open) return;
    setBusqueda("");
    setFichaFiltro("");
    setEditing(null);
    setFormUrl("");
    if (soloCrear) {
      onOpenChange(false);
      return;
    }
    void cargar();
  }, [open, cargar, soloCrear, onOpenChange]);

  const listaFiltrada = useMemo(() => {
    const q = busqueda.trim();
    return items.filter((familia) => {
      if (fichaFiltro === "si" && !familia.tieneFicha) return false;
      if (fichaFiltro === "no" && familia.tieneFicha) return false;
      if (!q) return true;
      return matchByMultiTerm([familia.nombre, ...familia.descripciones], q);
    });
  }, [items, busqueda, fichaFiltro]);

  function abrirFicha(item: FamiliaCatalogoItem) {
    if (!esEditor || pending) return;
    setEditing(item);
    setFormUrl(item.url);
  }

  async function guardar() {
    if (!editing || pending) return;
    setPending(true);
    try {
      const res = await editarFamiliaAction({ id: editing.id, url: formUrl });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success("Ficha actualizada.");
      setEditing(null);
      await cargar();
      onCatalogoChanged?.();
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <Dialog open={open && editing == null && !soloCrear} onOpenChange={(next) => !pending && onOpenChange(next)}>
        <AppModal
          title="GESTIONAR FAMILIAS"
          size="lg"
          scrollBody
          hideBodyScrollbars
          actions={
            <Button type="button" variant="outline" disabled={pending} onClick={() => onOpenChange(false)}>
              Cerrar
            </Button>
          }
        >
          <div className={FLEX_COL_GAP_4_CLASS}>
            <div className={FLEX_ITEMS_CENTER_GAP_2_CLASS}>
              <FiltroIndividualContainer
                className="w-44 max-w-44 shrink-0 flex-none"
                activo={Boolean(fichaFiltro)}
                onLimpiar={() => setFichaFiltro("")}
              >
                <Select
                  value={fichaFiltro}
                  onValueChange={(valor) => setFichaFiltro(valor === "si" || valor === "no" ? valor : "")}
                >
                  <SelectTrigger id="filtro-familia-ficha" className="input-filtro-unificado">
                    <SelectValue placeholder="FICHA TECNICA" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="no">NO</SelectItem>
                    <SelectItem value="si">SI</SelectItem>
                  </SelectContent>
                </Select>
              </FiltroIndividualContainer>
              <div className={RELATIVE_MIN_W_0_FLEX_1_CLASS}>
                <Search className={SEARCH_ICON_ABS_LEFT_3_CLASS} />
                <Input
                  value={busqueda}
                  onChange={(e) => setBusqueda(e.target.value)}
                  placeholder="BUSCAR POR DESCRIPCIÓN..."
                  className={H_10_PL_9_CLASS}
                  aria-label="Buscar familia"
                />
              </div>
            </div>
            <div className={MIN_H_12REM_CLASS}>
              {loading && items.length === 0 ? (
                <p className={TEXT_SM_MUTED_CLASS}>Cargando...</p>
              ) : listaFiltrada.length === 0 ? (
                <p className={TEXT_SM_MUTED_CLASS}>
                  {items.length === 0
                    ? "No hay familias. Se crean al guardar un producto."
                    : "Ninguna familia coincide con la búsqueda."}
                </p>
              ) : (
                <ul className={GESTIONAR_LIST_UL_55VH_CLASS}>
                  {listaFiltrada.map((familia) => (
                    <li
                      key={familia.id}
                      className={GESTIONAR_LIST_ROW_CLASS}
                    >
                      <p className={MIN_W_0_FLEX_1_TRUNCATE_SM_FOREGROUND_CLASS} title={familia.nombre}>
                        {familia.nombre}
                        {familia.tieneFicha ? (
                          <span className={ML_2_TEXT_XS_MUTED_CLASS}>CON FICHA</span>
                        ) : null}
                      </p>
                      {esEditor ? (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className={LIST_ROW_ICON_BTN_CLASS}
                          aria-label={`Ficha de ${familia.nombre}`}
                          disabled={pending}
                          onClick={() => abrirFicha(familia)}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                      ) : null}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </AppModal>
      </Dialog>

      <Dialog open={editing != null} onOpenChange={(next) => !pending && !next && setEditing(null)}>
        <AppModal
          title="FICHA TECNICA"
          size="sm"
          actions={
            <>
              <Button type="button" variant="outline" disabled={pending} onClick={() => setEditing(null)}>
                Cancelar
              </Button>
              <Button type="button" disabled={pending} onClick={() => void guardar()}>
                Guardar
              </Button>
            </>
          }
        >
          <div className={FLEX_COL_GAP_4_CLASS}>
            <p className={TEXT_SM_FOREGROUND_CLASS}>{editing?.nombre ?? ""}</p>
            <div className={FLEX_COL_GAP_1_CLASS}>
              <ModalMicroLabel>URL</ModalMicroLabel>
              <Input
                value={formUrl}
                maxLength={2048}
                disabled={pending}
                placeholder="https://"
                aria-label="URL de la ficha técnica"
                onChange={(e) => setFormUrl(e.target.value.trimStart())}
              />
            </div>
            <div className="contenedor-tabla-gestion overflow-hidden rounded-md border border-border bg-card">
              <Table variant="compact" scrollX={false} className="table-fixed">
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="!text-left">DESCRIPCIÓN</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(editing?.descripciones.length ?? 0) === 0 ? (
                    <EmptyTableRow colSpan={1} message="Esta familia no tiene ítems." />
                  ) : (
                    editing?.descripciones.map((descripcion, indice) => (
                      <TableRow key={`${indice}-${descripcion}`}>
                        <TableCell className="celda-datos celda-datos--crece !text-left">
                          {descripcion}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </div>
        </AppModal>
      </Dialog>
    </>
  );
}
