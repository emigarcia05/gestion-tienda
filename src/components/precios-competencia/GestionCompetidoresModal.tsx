"use client";

import { useMemo, useState } from "react";
import { Pencil, Trash2 } from "lucide-react";
import AppModal from "@/components/shared/AppModal";
import GestionarListaBusquedaBar from "@/components/shared/GestionarListaBusquedaBar";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { toast } from "sonner";
import { deleteCompetenciaAction } from "@/actions/competenciaPrecios";
import { useListaCompetencias } from "@/hooks/useListaCompetencias";
import type { CompetenciaParaCliente } from "@/services/competencia.service";
import { matchByMultiTerm } from "@/lib/busqueda";
import AltaCompetidorModal from "@/components/precios-competencia/AltaCompetidorModal";
import ConfiguracionCompetidorModal from "@/components/precios-competencia/ConfiguracionCompetidorModal";
import {
  GESTIONAR_LIST_ROW_CLASS,
  LIST_ROW_ICON_BTN_CLASS,
} from "@/lib/ui-classes";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onChanged: () => void;
}

export default function GestionCompetidoresModal({ open, onOpenChange, onChanged }: Props) {
  const { lista, loading, busqueda, setBusqueda, cargar } = useListaCompetencias(open);
  const [altaOpen, setAltaOpen] = useState(false);
  const [configCompetidor, setConfigCompetidor] = useState<CompetenciaParaCliente | null>(null);

  const listaFiltrada = useMemo(() => {
    const q = busqueda.trim();
    if (!q) return lista;
    return lista.filter((c) => matchByMultiTerm([c.nombre, c.web], q));
  }, [lista, busqueda]);

  const handleEliminar = async (row: CompetenciaParaCliente) => {
    const result = await deleteCompetenciaAction({ id: row.id });
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    toast.success("Competidor eliminado.");
    if (configCompetidor?.id === row.id) setConfigCompetidor(null);
    await cargar();
    onChanged();
  };

  const handleCreado = async (nuevo: CompetenciaParaCliente) => {
    await cargar();
    onChanged();
    setConfigCompetidor(nuevo);
  };

  const handleConfigGuardado = async () => {
    await cargar();
    onChanged();
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <AppModal
          size="lg"
          title="Gestionar Competidores"
          actions={
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cerrar
            </Button>
          }
        >
          <div className="flex flex-col gap-4">
            <GestionarListaBusquedaBar
              value={busqueda}
              onValueChange={setBusqueda}
              placeholder="BUSCAR COMPETIDOR POR NOMBRE..."
              searchAriaLabel="Buscar competidor por nombre"
              mostrarAgregar
              addAriaLabel="Agregar competidor"
              onAgregar={() => setAltaOpen(true)}
            />

            <div className="min-h-[12rem]">
              {loading ? (
                <p className="text-sm text-muted-foreground">Cargando...</p>
              ) : lista.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No hay competidores. Usá el botón + para agregar el primero.
                </p>
              ) : listaFiltrada.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  Ningún competidor coincide con la búsqueda.
                </p>
              ) : (
                <ul className="flex flex-col gap-2 max-h-[50vh] overflow-y-auto pr-1">
                  {listaFiltrada.map((row) => (
                    <li
                      key={row.id}
                      className={GESTIONAR_LIST_ROW_CLASS}
                    >
                      <div className="flex min-w-0 flex-1 items-center justify-start text-left">
                        <p className="w-full truncate text-left font-medium text-foreground">
                          {row.nombre}
                        </p>
                      </div>
                      <div className="ml-auto flex shrink-0 items-center justify-end gap-1.5">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className={LIST_ROW_ICON_BTN_CLASS}
                          aria-label={`Configurar ${row.nombre}`}
                          onClick={() => setConfigCompetidor(row)}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className={LIST_ROW_ICON_BTN_CLASS}
                          aria-label={`Eliminar ${row.nombre}`}
                          onClick={() => void handleEliminar(row)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </AppModal>
      </Dialog>

      <AltaCompetidorModal
        open={altaOpen}
        onOpenChange={setAltaOpen}
        onCreado={(c) => void handleCreado(c)}
      />

      <ConfiguracionCompetidorModal
        open={!!configCompetidor}
        onOpenChange={(o) => !o && setConfigCompetidor(null)}
        competidor={configCompetidor}
        onGuardado={() => void handleConfigGuardado()}
      />
    </>
  );
}
