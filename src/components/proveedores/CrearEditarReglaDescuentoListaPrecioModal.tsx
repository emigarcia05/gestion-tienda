"use client";

import { useEffect, useMemo, useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Dialog } from "@/components/ui/dialog";
import AppModal from "@/components/shared/AppModal";
import ModalFormRow from "@/components/shared/ModalFormRow";
import PorcentajeCentInput from "@/components/shared/PorcentajeCentInput";
import ModalMicroLabel from "@/components/shared/ModalMicroLabel";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  crearReglaDescuentosListaPrecioAction,
  actualizarReglaDescuentosListaPrecioAction,
  type ReglaDescuentoListaPrecio,
  type CatalogosReglasDescuentosListaPrecio,
} from "@/actions/descuentosListaPrecioReglas";
import type { CampoReglaDescuentoListaPrecioInput } from "@/lib/validations/descuentosListaPrecioReglas";
import {
  CAMPOS_REGLA_DESCUENTO_OPCIONES,
} from "@/lib/descuentosListaPrecioReglasUi";
import {
  PORCENTAJE_ENTERO_MAX_CENTS,
  parsePorcentajeCentNormalized,
  porcentajeCentFromNumber,
} from "@/lib/porcentajeCentMask";
import { cn } from "@/lib/utils";

import {
  FLEX_COL_GAP_4_CLASS,
  INPUT_FILTRO_W_FULL_MIN_W_0_CLASS,
  LOADER_H4_SPIN_CLASS,
  RECUADRO_MUTED_30_CLASS,
  TEXT_SM_TABULAR_CLASS,
} from "@/lib/ui-classes";

type Modo = "crear" | "editar";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  modo: Modo;
  regla?: ReglaDescuentoListaPrecio | null;
  catalogos: CatalogosReglasDescuentosListaPrecio;
  onSuccess?: () => void;
}

const FORM_GRID_CLASS = "grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-x-4 gap-y-2 items-center";

export default function CrearEditarReglaDescuentoListaPrecioModal({
  open,
  onOpenChange,
  modo,
  regla,
  catalogos,
  onSuccess,
}: Props) {
  const [pending, setPending] = useState(false);
  const [campo, setCampo] = useState<CampoReglaDescuentoListaPrecioInput>("dto_marca");
  const [valorNorm, setValorNorm] = useState("");
  const [idProveedor, setIdProveedor] = useState("");
  const [idMarca, setIdMarca] = useState("");
  const [idRubro, setIdRubro] = useState("");

  useEffect(() => {
    if (!open) return;
    if (modo === "editar" && regla) {
      setCampo(regla.campo);
      setValorNorm(porcentajeCentFromNumber(regla.valor, PORCENTAJE_ENTERO_MAX_CENTS));
      setIdProveedor(regla.idProveedor ?? "");
      setIdMarca(regla.idMarca ?? "");
      setIdRubro(regla.idRubro ?? "");
      return;
    }
    setCampo("dto_marca");
    setValorNorm("");
    setIdProveedor("");
    setIdMarca("");
    setIdRubro("");
  }, [open, modo, regla]);

  const titulo = modo === "crear" ? "Nueva Regla De Descuento" : "Editar Regla De Descuento";

  const especificidadPreview = useMemo(() => {
    let n = 0;
    if (idProveedor) n += 1;
    if (idMarca) n += 1;
    if (idRubro) n += 1;
    return n;
  }, [idProveedor, idMarca, idRubro]);

  async function handleGuardar() {
    if (!idProveedor && !idMarca && !idRubro) {
      toast.error("Seleccioná al menos una condición (proveedor, marca o rubro).");
      return;
    }

    const valor = parsePorcentajeCentNormalized(valorNorm, PORCENTAJE_ENTERO_MAX_CENTS);
    if (valor === undefined) {
      toast.error("Ingresá un porcentaje de 0 a 100, con hasta 2 decimales.");
      return;
    }

    const payload = {
      campo,
      valor,
      idProveedor: idProveedor || null,
      idMarca: idMarca || null,
      idRubro: idRubro || null,
    };

    setPending(true);
    try {
      const result =
        modo === "editar" && regla
          ? await actualizarReglaDescuentosListaPrecioAction({ id: regla.id, ...payload })
          : await crearReglaDescuentosListaPrecioAction(payload);

      if (!result.ok) {
        toast.error(result.error ?? "No se pudo guardar la regla.");
        return;
      }

      toast.success(
        modo === "crear"
          ? "Regla creada. Se recalculó la lista de precios."
          : "Regla actualizada. Se recalculó la lista de precios."
      );
      onOpenChange(false);
      onSuccess?.();
    } finally {
      setPending(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(next) => !pending && onOpenChange(next)}>
      <AppModal
        title={titulo}
        size="md"
        actions={
          <>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={pending}>
              Cancelar
            </Button>
            <Button type="button" onClick={handleGuardar} disabled={pending}>
              {pending ? <Loader2 className={LOADER_H4_SPIN_CLASS} /> : "Guardar"}
            </Button>
          </>
        }
      >
          <div className={FLEX_COL_GAP_4_CLASS}>
            <div className={cn(FORM_GRID_CLASS, "py-1")}>
            <ModalFormRow id="campo-regla" label="CAMPO">
              <Select
                value={campo}
                onValueChange={(v) => setCampo(v as CampoReglaDescuentoListaPrecioInput)}
              >
                <SelectTrigger id="campo-regla" className={INPUT_FILTRO_W_FULL_MIN_W_0_CLASS}>
                  <SelectValue placeholder="SELECCIONAR CAMPO" />
                </SelectTrigger>
                <SelectContent>
                  {CAMPOS_REGLA_DESCUENTO_OPCIONES.map((o) => (
                    <SelectItem key={o.value} value={o.value}>
                      {o.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </ModalFormRow>

            <ModalFormRow id="proveedor-regla" label="PROVEEDOR">
              <Select
                value={idProveedor || "none"}
                onValueChange={(v) => setIdProveedor(v === "none" ? "" : v)}
              >
                <SelectTrigger id="proveedor-regla" className={INPUT_FILTRO_W_FULL_MIN_W_0_CLASS}>
                  <SelectValue placeholder="TODOS" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">TODOS</SelectItem>
                  {catalogos.proveedores.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.prefijo ? `[${p.prefijo}] ` : ""}
                      {p.nombre}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </ModalFormRow>

            <ModalFormRow id="marca-regla" label="MARCA">
              <Select value={idMarca || "none"} onValueChange={(v) => setIdMarca(v === "none" ? "" : v)}>
                <SelectTrigger id="marca-regla" className={INPUT_FILTRO_W_FULL_MIN_W_0_CLASS}>
                  <SelectValue placeholder="TODAS" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">TODAS</SelectItem>
                  {catalogos.marcas.map((m) => (
                    <SelectItem key={m.id} value={m.id}>
                      {m.nombre}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </ModalFormRow>

            <ModalFormRow id="rubro-regla" label="RUBRO">
              <Select value={idRubro || "none"} onValueChange={(v) => setIdRubro(v === "none" ? "" : v)}>
                <SelectTrigger id="rubro-regla" className={INPUT_FILTRO_W_FULL_MIN_W_0_CLASS}>
                  <SelectValue placeholder="TODOS" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">TODOS</SelectItem>
                  {catalogos.rubros.map((r) => (
                    <SelectItem key={r.id} value={r.id}>
                      {r.nombre}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </ModalFormRow>

            <ModalFormRow id="valor-regla" label="VALOR">
              <PorcentajeCentInput
                id="valor-regla"
                valueNormalized={valorNorm}
                onValueNormalizedChange={setValorNorm}
                maxCents={PORCENTAJE_ENTERO_MAX_CENTS}
                placeholder="0,00%"
                className="h-9"
              />
            </ModalFormRow>
          </div>

          <div className={RECUADRO_MUTED_30_CLASS}>
            <ModalMicroLabel>ESPECIFICIDAD</ModalMicroLabel>
            <p className={TEXT_SM_TABULAR_CLASS}>
              {especificidadPreview} condición{especificidadPreview !== 1 ? "es" : ""} activa
              {especificidadPreview > 0 ? ` (prioridad ${especificidadPreview})` : ""}
            </p>
          </div>
        </div>
      </AppModal>
    </Dialog>
  );
}
