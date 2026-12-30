"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Dialog } from "@/components/ui/dialog";
import AppModal from "@/components/shared/AppModal";
import ModalMicroLabel from "@/components/shared/ModalMicroLabel";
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
  EmptyTableRow,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  crearEstProyFeriadoAction,
  editarEstProyFeriadoAction,
  eliminarEstProyFeriadoAction,
  listarEstProyFeriadosAction,
} from "@/actions/estProyFeriado";
import {
  etiquetaAperturaFeriadoProyeccion,
  type AperturaFeriadoProyeccion,
  type FeriadoProyeccion,
} from "@/lib/estProyeccionCalendario";
import { formatIsoYmdDdMmYyyyArgentina } from "@/lib/fechaArgentina";
import {
  TABLE_ROW_ACTION_ICON_CLASS,
  TABLE_ROW_ICON_BUTTON_FILLED_BRAND_CLASS,
  FLEX_COL_GAP_1_CLASS,
  FLEX_COL_GAP_4_CLASS,
  FLEX_ITEMS_CENTER_JUSTIFY_CENTER_GAP_1_CLASS,
  FLEX_W_FULL_ITEMS_CENTER_JUSTIFY_END_GAP_2_CLASS,
} from "@/lib/ui-classes";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  itemsIniciales: FeriadoProyeccion[];
  esEditor: boolean;
  onFeriadosChanged?: (items: FeriadoProyeccion[]) => void;
}

const APERTURA_VACIA = "none";

function ordenarFeriados(items: readonly FeriadoProyeccion[]): FeriadoProyeccion[] {
  return [...items].sort((a, b) => a.fechaIso.localeCompare(b.fechaIso));
}

export default function GestionarDiasFeriadosProyeccionModal({
  open,
  onOpenChange,
  itemsIniciales,
  esEditor,
  onFeriadosChanged,
}: Props) {
  const [filas, setFilas] = useState<FeriadoProyeccion[]>(() => ordenarFeriados(itemsIniciales));
  const [editandoId, setEditandoId] = useState<string | null>(null);
  const [fechaIso, setFechaIso] = useState("");
  const [nombre, setNombre] = useState("");
  const [apertura, setApertura] = useState<string>(APERTURA_VACIA);
  const [cargando, setCargando] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const itemsInicialesRef = useRef(itemsIniciales);
  itemsInicialesRef.current = itemsIniciales;

  const bloqueado = cargando || guardando;

  const limpiarFormulario = useCallback(() => {
    setEditandoId(null);
    setFechaIso("");
    setNombre("");
    setApertura(APERTURA_VACIA);
  }, []);

  const publicar = useCallback(
    (items: FeriadoProyeccion[], avisarPadre: boolean) => {
      const ordenadas = ordenarFeriados(items);
      setFilas(ordenadas);
      if (avisarPadre) onFeriadosChanged?.(ordenadas);
    },
    [onFeriadosChanged]
  );

  const cargar = useCallback(async () => {
    setCargando(true);
    try {
      const res = await listarEstProyFeriadosAction();
      if (!res.ok) {
        toast.error(res.error ?? "No se pudieron cargar los feriados.");
        setFilas(ordenarFeriados(itemsInicialesRef.current));
        return;
      }
      publicar(res.data, false);
    } finally {
      setCargando(false);
    }
  }, [publicar]);

  useEffect(() => {
    if (!open) return;
    limpiarFormulario();
    setFilas(ordenarFeriados(itemsInicialesRef.current));
    void cargar();
  }, [open, cargar, limpiarFormulario]);

  function empezarEdicion(fila: FeriadoProyeccion) {
    setEditandoId(fila.id);
    setFechaIso(fila.fechaIso);
    setNombre(fila.nombre);
    setApertura(fila.apertura);
  }

  async function handleGuardar() {
    if (!esEditor || bloqueado) return;
    if (apertura !== "medio_dia" && apertura !== "cerrado") {
      toast.error("Elegí si el feriado es medio día o cerrado.");
      return;
    }
    const payload = {
      fechaIso,
      nombre,
      apertura: apertura as AperturaFeriadoProyeccion,
    };
    setGuardando(true);
    try {
      const res = editandoId
        ? await editarEstProyFeriadoAction({ id: editandoId, ...payload })
        : await crearEstProyFeriadoAction(payload);
      if (!res.ok) {
        toast.error(res.error ?? "No se pudo guardar el feriado.");
        return;
      }
      toast.success(editandoId ? "Feriado guardado." : "Feriado creado.");
      publicar(
        editandoId
          ? filas.map((fila) => (fila.id === res.data.id ? res.data : fila))
          : [...filas, res.data],
        true
      );
      limpiarFormulario();
    } finally {
      setGuardando(false);
    }
  }

  async function handleBorrar(id: string) {
    if (!esEditor || bloqueado) return;
    setGuardando(true);
    try {
      const res = await eliminarEstProyFeriadoAction({ id });
      if (!res.ok) {
        toast.error(res.error ?? "No se pudo borrar el feriado.");
        return;
      }
      toast.success("Feriado borrado.");
      publicar(filas.filter((fila) => fila.id !== id), true);
      if (editandoId === id) limpiarFormulario();
    } finally {
      setGuardando(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(next) => !guardando && onOpenChange(next)}>
      <AppModal
        title="Gestionar Días Feriados"
        size="xl"
        actions={
          <div className={FLEX_W_FULL_ITEMS_CENTER_JUSTIFY_END_GAP_2_CLASS}>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={guardando}
            >
              Cerrar
            </Button>
          </div>
        }
      >
        <div className={FLEX_COL_GAP_4_CLASS}>
          {esEditor ? (
            <div className="grid grid-cols-[10rem_minmax(0,1fr)_10rem_auto] items-end gap-2">
              <div className={FLEX_COL_GAP_1_CLASS}>
                <ModalMicroLabel>FECHA</ModalMicroLabel>
                <Input
                  type="date"
                  className="input-filtro-unificado"
                  value={fechaIso}
                  onChange={(event) => setFechaIso(event.target.value)}
                  disabled={bloqueado}
                  aria-label="Fecha del feriado"
                />
              </div>
              <div className={FLEX_COL_GAP_1_CLASS}>
                <ModalMicroLabel>NOMBRE</ModalMicroLabel>
                <Input
                  className="input-filtro-unificado"
                  value={nombre}
                  onChange={(event) => setNombre(event.target.value)}
                  disabled={bloqueado}
                  aria-label="Nombre del feriado"
                />
              </div>
              <div className={FLEX_COL_GAP_1_CLASS}>
                <ModalMicroLabel>APERTURA</ModalMicroLabel>
                <Select
                  value={apertura}
                  onValueChange={setApertura}
                  disabled={bloqueado}
                >
                  <SelectTrigger className="input-filtro-unificado" aria-label="Apertura del feriado">
                    <SelectValue placeholder="APERTURA" />
                  </SelectTrigger>
                  <SelectContent position="popper" className="select-content-filtro z-[90]">
                    <SelectItem value={APERTURA_VACIA}>APERTURA</SelectItem>
                    <SelectItem value="cerrado">CERRADO</SelectItem>
                    <SelectItem value="medio_dia">MEDIO DÍA</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <Button
                type="button"
                onClick={() => void handleGuardar()}
                disabled={bloqueado}
              >
                {editandoId ? (
                  guardando ? "Guardando…" : "Guardar"
                ) : (
                  <>
                    <Plus className="size-4" aria-hidden />
                    Nuevo Día Feriado
                  </>
                )}
              </Button>
            </div>
          ) : null}

          <div className="contenedor-tabla-gestion max-h-[24rem]">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>FECHA</TableHead>
                  <TableHead>NOMBRE</TableHead>
                  <TableHead>APERTURA</TableHead>
                  {esEditor ? <TableHead>ACCIONES</TableHead> : null}
                </TableRow>
              </TableHeader>
              <TableBody>
                {filas.length === 0 ? (
                  <EmptyTableRow
                    colSpan={esEditor ? 4 : 3}
                    message="NO HAY DÍAS FERIADOS."
                  />
                ) : (
                  filas.map((fila) => (
                    <TableRow key={fila.id}>
                      <TableCell>{formatIsoYmdDdMmYyyyArgentina(fila.fechaIso)}</TableCell>
                      <TableCell>{fila.nombre}</TableCell>
                      <TableCell>{etiquetaAperturaFeriadoProyeccion(fila.apertura)}</TableCell>
                      {esEditor ? (
                        <TableCell>
                          <div className={FLEX_ITEMS_CENTER_JUSTIFY_CENTER_GAP_1_CLASS}>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className={TABLE_ROW_ICON_BUTTON_FILLED_BRAND_CLASS}
                              disabled={bloqueado}
                              onClick={() => empezarEdicion(fila)}
                              aria-label={`Editar ${fila.nombre}`}
                              title="Editar"
                            >
                              <Pencil className={TABLE_ROW_ACTION_ICON_CLASS} aria-hidden />
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className={TABLE_ROW_ICON_BUTTON_FILLED_BRAND_CLASS}
                              disabled={bloqueado}
                              onClick={() => void handleBorrar(fila.id)}
                              aria-label={`Borrar ${fila.nombre}`}
                              title="Borrar"
                            >
                              <Trash2 className={TABLE_ROW_ACTION_ICON_CLASS} aria-hidden />
                            </Button>
                          </div>
                        </TableCell>
                      ) : null}
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </div>
      </AppModal>
    </Dialog>
  );
}
