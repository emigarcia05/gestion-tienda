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
import { TABLE_ROW_ICON_BUTTON_FILLED_BRAND_CLASS } from "@/lib/ui-classes";
import { cn } from "@/lib/utils";

const LIST_ROW_ICON_BTN_CLASS = cn(TABLE_ROW_ICON_BUTTON_FILLED_BRAND_CLASS, "h-9 w-9 min-h-9 max-h-9");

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
          <div className="flex flex-col gap-4">
            <div className="flex items-center gap-2">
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
              <div className="relative min-w-0 flex-1">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-primary" />
                <Input
                  value={busqueda}
                  onChange={(e) => setBusqueda(e.target.value)}
                  placeholder="BUSCAR POR DESCRIPCIÓN..."
                  className="h-10 pl-9"
                  aria-label="Buscar familia"
                />
              </div>
            </div>
            <div className="min-h-[12rem]">
              {loading && items.length === 0 ? (
                <p className="text-sm text-muted-foreground">Cargando...</p>
              ) : listaFiltrada.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  {items.length === 0
                    ? "No hay familias. Se crean al guardar un producto."
                    : "Ninguna familia coincide con la búsqueda."}
                </p>
              ) : (
                <ul className="flex max-h-[55vh] flex-col gap-2 overflow-y-auto pr-1">
                  {listaFiltrada.map((familia) => (
                    <li
                      key={familia.id}
                      className="flex items-center gap-2 rounded-md border border-border bg-card px-3 py-2"
                    >
                      <p className="min-w-0 flex-1 truncate text-sm text-foreground" title={familia.nombre}>
                        {familia.nombre}
                        {familia.tieneFicha ? (
                          <span className="ml-2 text-xs text-muted-foreground">CON FICHA</span>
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
          <div className="flex flex-col gap-4">
            <p className="text-sm text-foreground">{editing?.nombre ?? ""}</p>
            <div className="flex flex-col gap-1">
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
