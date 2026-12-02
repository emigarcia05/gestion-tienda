"use client";

import { Dialog } from "@/components/ui/dialog";
import AppModal from "@/components/shared/AppModal";
import { Button } from "@/components/ui/button";

interface FamiliaOpcion {
  id: string;
  familiaNombre: string;
}

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  rubroNombre: string;
  subrubroNombre: string;
  familias: FamiliaOpcion[];
  cargando: boolean;
  pendingId: string | null;
  onElegir: (familiaId: string) => void;
}

export default function AgregarFamiliaAnalisisCatModal({
  open,
  onOpenChange,
  rubroNombre,
  subrubroNombre,
  familias,
  cargando,
  pendingId,
  onElegir,
}: Props) {
  const tituloComparacion = [rubroNombre, subrubroNombre].filter((parte) => parte.trim()).join(" · ");
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <AppModal
        title="Agregar familia"
        size="lg"
        bodyClassName="flex flex-col min-h-0 max-h-[min(28rem,62vh)]"
        scrollBody={false}
        actions={
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Volver
          </Button>
        }
      >
        <div className="min-h-0 flex-1 overflow-y-auto">
          <p className="px-1 pb-2 text-center text-xs font-bold uppercase tracking-wide text-foreground">
            {tituloComparacion}
          </p>
          {cargando ? (
            <p className="px-1 py-4 text-sm text-muted-foreground">Cargando familias…</p>
          ) : familias.length === 0 ? (
            <p className="px-1 py-4 text-sm text-muted-foreground">
              No hay familias de {tituloComparacion} sin calidad.
            </p>
          ) : (
            <ul className="flex flex-col">
              {familias.map((familia) => (
                <li key={familia.id} className="border-b border-border">
                  <Button
                    type="button"
                    variant="ghost"
                    className="h-auto w-full justify-start rounded-none px-2 py-2 font-normal"
                    disabled={pendingId != null}
                    onClick={() => onElegir(familia.id)}
                  >
                    {familia.familiaNombre}
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </AppModal>
    </Dialog>
  );
}
