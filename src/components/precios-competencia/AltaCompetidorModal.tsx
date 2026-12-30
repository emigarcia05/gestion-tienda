"use client";

import { useEffect, useState } from "react";
import AppModal from "@/components/shared/AppModal";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { toast } from "sonner";
import { createCompetenciaAction } from "@/actions/competenciaPrecios";
import type { CompetenciaParaCliente } from "@/services/competencia.service";
import CompetidorProveedorNombrePaginaFields, {
  SIN_PROVEEDOR_ASOCIADO,
  aplicarCambioProveedorCompetidor,
  listarProveedoresCompetidorOption,
  type ProveedorCompetidorOption,
} from "@/components/precios-competencia/CompetidorProveedorNombrePaginaFields";
import {
  FLEX_COL_GAP_3_CLASS,
  TEXT_SM_MUTED_CLASS,
} from "@/lib/ui-classes";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreado: (competidor: CompetenciaParaCliente) => void;
}

export default function AltaCompetidorModal({ open, onOpenChange, onCreado }: Props) {
  const [nombre, setNombre] = useState("");
  const [prefijo, setPrefijo] = useState("");
  const [web, setWeb] = useState("");
  const [idProveedor, setIdProveedor] = useState<string>(SIN_PROVEEDOR_ASOCIADO);
  const [proveedores, setProveedores] = useState<ProveedorCompetidorOption[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setNombre("");
    setPrefijo("");
    setWeb("");
    setIdProveedor(SIN_PROVEEDOR_ASOCIADO);
    void listarProveedoresCompetidorOption().then(setProveedores);
  }, [open]);

  const handleGuardar = async () => {
    setSaving(true);
    try {
      const result = await createCompetenciaAction({
        nombre: nombre.trim(),
        prefijo,
        web: web.trim(),
        idProveedor:
          idProveedor === SIN_PROVEEDOR_ASOCIADO ? null : idProveedor,
        configExtraccion: { reglaDefaultId: "", reglas: [] },
      });
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success("Competidor creado.");
      onOpenChange(false);
      onCreado(result.data);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <AppModal
        size="md"
        title="Nuevo Competidor"
        actions={
          <>
            <Button
              type="button"
              variant="outline"
              disabled={saving}
              onClick={() => onOpenChange(false)}
            >
              Cancelar
            </Button>
            <Button
              type="button"
              variant="default"
              disabled={saving || !nombre.trim()}
              onClick={() => void handleGuardar()}
            >
              Crear
            </Button>
          </>
        }
      >
        <div className={FLEX_COL_GAP_3_CLASS}>
          <p className={TEXT_SM_MUTED_CLASS}>
            Después de crearlo podés configurar cómo leer el precio en su sitio.
          </p>
          <CompetidorProveedorNombrePaginaFields
            idProveedor={idProveedor}
            nombre={nombre}
            prefijo={prefijo}
            web={web}
            proveedores={proveedores}
            disabled={saving}
            onIdProveedorChange={(value) =>
              aplicarCambioProveedorCompetidor(value, proveedores, setIdProveedor, setNombre)
            }
            onNombreChange={setNombre}
            onPrefijoChange={setPrefijo}
            onWebChange={setWeb}
          />
        </div>
      </AppModal>
    </Dialog>
  );
}
