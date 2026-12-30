"use client";

import { Dialog } from "@/components/ui/dialog";
import AppModal from "@/components/shared/AppModal";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import FiltroMultiSelect from "@/components/shared/FiltroMultiSelect";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { TERMINACIONES_PROD_LISTA } from "@/lib/prodListaTerminacion";
import type {
  CalidadAnalisisCat,
  ColorAnalisisCat,
  PresentacionAnalisisCat,
  RubroAnalisisCat,
  SubrubroAnalisisCat,
} from "@/services/analisisCatFamilias.service";

import {
  FLEX_COL_GAP_15_CLASS,
  FLEX_COL_GAP_3_CLASS,
  INPUT_FILTRO_W_FULL_CLASS,
} from "@/lib/ui-classes";

const SIN_ATRIBUTO = "none";

interface Props {
  open: boolean;
  titulo?: string;
  onOpenChange: (open: boolean) => void;
  /** Solo el rubro es obligatorio. Subrubro, color, terminación y calidad pueden ir vacíos. */
  atributosOpcionales?: boolean;
  rubros: RubroAnalisisCat[];
  subrubros: SubrubroAnalisisCat[];
  colores?: ColorAnalisisCat[];
  calidades: CalidadAnalisisCat[];
  rubroId: string;
  subrubroId: string;
  colorId?: string;
  terminacion?: string;
  calidadId: string;
  cargandoRubros: boolean;
  cargandoSubrubros: boolean;
  pending: boolean;
  onElegirRubro: (id: string) => void;
  onElegirSubrubro: (id: string) => void;
  onElegirColor?: (id: string) => void;
  onElegirTerminacion?: (valor: string) => void;
  onElegirCalidad: (id: string) => void;
  /** Solo EDITAR COMBINACIÓN de Comp. Para Compra. */
  mostrarPresentaciones?: boolean;
  presentaciones?: PresentacionAnalisisCat[];
  presentacionIds?: string[];
  onElegirPresentaciones?: (ids: string[]) => void;
  onGuardar: () => void;
}

export default function NuevaCombinacionAnalisisCatModal({
  open,
  titulo = "NUEVA COMBINACIÓN",
  onOpenChange,
  atributosOpcionales = false,
  rubros,
  subrubros,
  colores = [],
  calidades,
  rubroId,
  subrubroId,
  colorId = "",
  terminacion = "",
  calidadId,
  cargandoRubros,
  cargandoSubrubros,
  pending,
  onElegirRubro,
  onElegirSubrubro,
  onElegirColor,
  onElegirTerminacion,
  onElegirCalidad,
  mostrarPresentaciones = false,
  presentaciones = [],
  presentacionIds = [],
  onElegirPresentaciones,
  onGuardar,
}: Props) {
  const listo = atributosOpcionales
    ? rubroId !== ""
    : rubroId !== "" && subrubroId !== "" && calidadId !== "";

  function elegirOpcional(valor: string, onElegir: (id: string) => void) {
    onElegir(valor === SIN_ATRIBUTO ? "" : valor);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <AppModal
        title={titulo}
        size="md"
        actions={
          <>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={pending}>
              Volver
            </Button>
            <Button type="button" disabled={!listo || pending} onClick={onGuardar}>
              Guardar
            </Button>
          </>
        }
      >
        <div className={FLEX_COL_GAP_3_CLASS}>
          <div className={FLEX_COL_GAP_15_CLASS}>
            <Label htmlFor="analisis-cat-combo-rubro">RUBRO</Label>
            <Select
              value={rubroId || undefined}
              onValueChange={onElegirRubro}
              disabled={cargandoRubros || pending}
            >
              <SelectTrigger id="analisis-cat-combo-rubro" className={INPUT_FILTRO_W_FULL_CLASS}>
                <SelectValue placeholder={cargandoRubros ? "Cargando rubros…" : "RUBRO"} />
              </SelectTrigger>
              <SelectContent position="popper" side="bottom" align="start">
                {rubros.map((rubro) => (
                  <SelectItem key={rubro.id} value={rubro.id}>
                    {rubro.nombre}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className={FLEX_COL_GAP_15_CLASS}>
            <Label htmlFor="analisis-cat-combo-subrubro">SUBRUBRO</Label>
            <Select
              value={subrubroId || (atributosOpcionales ? SIN_ATRIBUTO : undefined)}
              onValueChange={(valor) => elegirOpcional(valor, onElegirSubrubro)}
              disabled={rubroId === "" || cargandoSubrubros || pending}
            >
              <SelectTrigger id="analisis-cat-combo-subrubro" className={INPUT_FILTRO_W_FULL_CLASS}>
                <SelectValue placeholder={cargandoSubrubros ? "Cargando subrubros…" : "SUBRUBRO"} />
              </SelectTrigger>
              <SelectContent position="popper" side="bottom" align="start">
                {atributosOpcionales ? <SelectItem value={SIN_ATRIBUTO}>SIN SUBRUBRO</SelectItem> : null}
                {subrubros.map((sub) => (
                  <SelectItem key={sub.id} value={sub.id}>
                    {sub.nombre}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {atributosOpcionales ? (
            <>
              <div className={FLEX_COL_GAP_15_CLASS}>
                <Label htmlFor="analisis-cat-combo-color">COLOR</Label>
                <Select
                  value={colorId || SIN_ATRIBUTO}
                  onValueChange={(valor) => elegirOpcional(valor, (id) => onElegirColor?.(id))}
                  disabled={pending}
                >
                  <SelectTrigger id="analisis-cat-combo-color" className={INPUT_FILTRO_W_FULL_CLASS}>
                    <SelectValue placeholder="COLOR" />
                  </SelectTrigger>
                  <SelectContent position="popper" side="bottom" align="start">
                    <SelectItem value={SIN_ATRIBUTO}>SIN COLOR</SelectItem>
                    {colores.map((color) => (
                      <SelectItem key={color.id} value={color.id}>
                        {color.nombre}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className={FLEX_COL_GAP_15_CLASS}>
                <Label htmlFor="analisis-cat-combo-terminacion">TERMINACIÓN</Label>
                <Select
                  value={terminacion || SIN_ATRIBUTO}
                  onValueChange={(valor) => elegirOpcional(valor, (id) => onElegirTerminacion?.(id))}
                  disabled={pending}
                >
                  <SelectTrigger id="analisis-cat-combo-terminacion" className={INPUT_FILTRO_W_FULL_CLASS}>
                    <SelectValue placeholder="TERMINACIÓN" />
                  </SelectTrigger>
                  <SelectContent position="popper" side="bottom" align="start">
                    <SelectItem value={SIN_ATRIBUTO}>SIN TERMINACIÓN</SelectItem>
                    {TERMINACIONES_PROD_LISTA.map((valor) => (
                      <SelectItem key={valor} value={valor}>
                        {valor}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </>
          ) : null}
          <div className={FLEX_COL_GAP_15_CLASS}>
            <Label htmlFor="analisis-cat-combo-calidad">CALIDAD</Label>
            <Select
              value={calidadId || (atributosOpcionales ? SIN_ATRIBUTO : undefined)}
              onValueChange={(valor) => elegirOpcional(valor, onElegirCalidad)}
              disabled={(!atributosOpcionales && subrubroId === "") || pending}
            >
              <SelectTrigger id="analisis-cat-combo-calidad" className={INPUT_FILTRO_W_FULL_CLASS}>
                <SelectValue placeholder="CALIDAD" />
              </SelectTrigger>
              <SelectContent position="popper" side="bottom" align="start">
                {atributosOpcionales ? <SelectItem value={SIN_ATRIBUTO}>SIN CALIDAD</SelectItem> : null}
                {calidades.map((calidad) => (
                  <SelectItem key={calidad.id} value={calidad.id}>
                    {calidad.nombre}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {mostrarPresentaciones ? (
            <div className={FLEX_COL_GAP_15_CLASS}>
              <Label>PRESENTACIÓN</Label>
              <FiltroMultiSelect
                opciones={presentaciones.map((presentacion) => ({
                  value: presentacion.id,
                  label: presentacion.texto,
                }))}
                selected={presentacionIds}
                onChange={(ids) => onElegirPresentaciones?.(ids)}
                placeholder="PRESENTACIÓN"
                ariaLabel="PRESENTACIÓN"
                disabled={pending}
              />
            </div>
          ) : null}
        </div>
      </AppModal>
    </Dialog>
  );
}
