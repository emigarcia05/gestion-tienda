"use client";

import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import ModalMicroLabel from "@/components/shared/ModalMicroLabel";
import { nombreCombinacionFamilia } from "@/lib/familiaCombinacion";
import type { CatalogoProductoTienda } from "@/components/tienda/GestionarCatalogosProductoTienda";
import type { CatalogosProductoTienda } from "@/lib/hooks/useCatalogosProductoTienda";
import {
  esTerminacionProdLista,
  TERMINACIONES_PROD_LISTA,
} from "@/lib/prodListaTerminacion";
import { cn } from "@/lib/utils";
import {
  FLEX_COL_GAP_1_CLASS,
  FLEX_MIN_W_0_COL_GAP_1_CLASS,
  FOCUS_WITHIN_BORDER_RING_CLASS,
  GRID_COLS_2_GAP_3_CLASS,
  W_FULL_MIN_W_0_CLASS,
} from "@/lib/ui-classes";

/** Sentinel de los Select opcionales (SUB-RUBRO / LÍNEA / PRESENTACIÓN / COLOR / TERMINACIÓN). */
export const SIN_VALOR_PRODUCTO_TIENDA = "none";

/** Grilla de dos columnas (switches / acciones) en Agregar / Editar producto. */
export const PRODUCTO_TIENDA_GRID_CLASS = GRID_COLS_2_GAP_3_CLASS;

/** Campos RUBRO…BULTO: hasta 3 columnas por fila (modal `xl`). */
export const PRODUCTO_TIENDA_CAMPOS_GRID_CLASS = "grid grid-cols-3 gap-3";

export type CamposProductoTiendaForm = {
  descripcion: string;
  idRubro: string;
  /** Sub-rubro del rubro elegido (`SIN_VALOR_PRODUCTO_TIENDA` = sin sub-rubro). */
  idSubRubro: string;
  idMarca: string;
  /** Línea de la marca (`SIN_VALOR_PRODUCTO_TIENDA` = sin línea). */
  idMarcaLinea: string;
  idPresentacion: string;
  idColor: string;
  /** `SIN_VALOR_PRODUCTO_TIENDA` = sin terminación. */
  terminacion: string;
  /** Texto del input UN. POR BULTO (solo dígitos; vacío = sin bulto). */
  bulto: string;
  /** `prod_lista.precio_editable`. */
  precioEditable: boolean;
};

export const CAMPOS_PRODUCTO_TIENDA_VACIOS: CamposProductoTiendaForm = {
  descripcion: "",
  idRubro: "",
  idSubRubro: SIN_VALOR_PRODUCTO_TIENDA,
  idMarca: "",
  idMarcaLinea: SIN_VALOR_PRODUCTO_TIENDA,
  idPresentacion: SIN_VALOR_PRODUCTO_TIENDA,
  idColor: SIN_VALOR_PRODUCTO_TIENDA,
  terminacion: SIN_VALOR_PRODUCTO_TIENDA,
  bulto: "",
  precioEditable: false,
};

export function parsearBultoProductoTienda(value: string): { bulto: number | null; invalido: boolean } {
  const trim = value.trim();
  const bulto = trim ? Number(trim) : null;
  return { bulto, invalido: bulto !== null && (!Number.isInteger(bulto) || bulto < 1) };
}

export function camposProductoTiendaCompletos(campos: CamposProductoTiendaForm): boolean {
  return (
    campos.descripcion.trim().length > 0 &&
    !!campos.idRubro &&
    !!campos.idMarca &&
    !parsearBultoProductoTienda(campos.bulto).invalido
  );
}

/** Campos en el formato que esperan las actions (`null` = vacío). */
/** Deja elegido en el formulario el atributo recién creado desde el «+». */
export function camposConCatalogoCreado(
  prev: CamposProductoTiendaForm,
  catalogo: CatalogoProductoTienda,
  id: string
): CamposProductoTiendaForm {
  if (catalogo === "rubros") {
    return { ...prev, idRubro: id, idSubRubro: SIN_VALOR_PRODUCTO_TIENDA };
  }
  if (catalogo === "subRubros") return { ...prev, idSubRubro: id };
  if (catalogo === "marcas") {
    return { ...prev, idMarca: id, idMarcaLinea: SIN_VALOR_PRODUCTO_TIENDA };
  }
  if (catalogo === "lineas") return { ...prev, idMarcaLinea: id };
  if (catalogo === "colores") return { ...prev, idColor: id };
  if (catalogo === "presentacion") return { ...prev, idPresentacion: id };
  return prev;
}

export function camposProductoTiendaParaAction(campos: CamposProductoTiendaForm) {
  return {
    descripcion: campos.descripcion,
    idRubro: campos.idRubro,
    idSubRubro: campos.idSubRubro === SIN_VALOR_PRODUCTO_TIENDA ? null : campos.idSubRubro,
    idMarca: campos.idMarca,
    idMarcaLinea: campos.idMarcaLinea === SIN_VALOR_PRODUCTO_TIENDA ? null : campos.idMarcaLinea,
    idPresentacion: campos.idPresentacion === SIN_VALOR_PRODUCTO_TIENDA ? null : campos.idPresentacion,
    idColor: campos.idColor === SIN_VALOR_PRODUCTO_TIENDA ? null : campos.idColor,
    terminacion:
      campos.terminacion !== SIN_VALOR_PRODUCTO_TIENDA && esTerminacionProdLista(campos.terminacion)
        ? campos.terminacion
        : null,
    bulto: parsearBultoProductoTienda(campos.bulto).bulto,
    precioEditable: campos.precioEditable,
  };
}

function SelectCatalogo({
  label,
  value,
  onChange,
  opciones,
  placeholder,
  opcionVacia,
  disabled,
  onGestionar,
  gestionarLabel,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  opciones: { id: string; nombre: string }[];
  placeholder: string;
  /** Texto de la opción sentinel; sin ella el campo es obligatorio. */
  opcionVacia?: string;
  disabled?: boolean;
  /** Botón «+» dentro del contorno del Select que abre el modal «GESTIONAR…». */
  onGestionar?: () => void;
  gestionarLabel: string;
}) {
  const select = (
    <Select value={value} onValueChange={onChange} disabled={disabled}>
      <SelectTrigger
        className={cn(
          W_FULL_MIN_W_0_CLASS,
          onGestionar &&
            "h-full min-h-0 flex-1 rounded-none border-0 shadow-none focus-visible:border-transparent focus-visible:ring-0"
        )}
      >
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        {opcionVacia ? <SelectItem value={SIN_VALOR_PRODUCTO_TIENDA}>{opcionVacia}</SelectItem> : null}
        {opciones.map((o) => (
          <SelectItem key={o.id} value={o.id}>
            {o.nombre}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );

  return (
    <div className={FLEX_MIN_W_0_COL_GAP_1_CLASS}>
      <ModalMicroLabel>{label}</ModalMicroLabel>
      {onGestionar ? (
        <div
          className={cn(
            "flex h-9 w-full min-w-0 items-stretch overflow-hidden rounded-md border border-input bg-transparent shadow-xs",
            "transition-[color,box-shadow]",
            FOCUS_WITHIN_BORDER_RING_CLASS
          )}
        >
          {select}
          <Button
            type="button"
            size="icon"
            className="h-auto w-9 shrink-0 rounded-none shadow-none focus-visible:ring-0"
            aria-label={gestionarLabel}
            title={gestionarLabel}
            disabled={disabled}
            onClick={onGestionar}
          >
            <Plus className="h-4 w-4" aria-hidden />
          </Button>
        </div>
      ) : (
        select
      )}
    </div>
  );
}

/**
 * Agregar / Editar producto:
 * DESCRIPCIÓN · RUBRO | SUB-RUBRO | MARCA · LÍNEA | COLOR | PRESENTACIÓN · TERMINACIÓN | UN. POR BULTO | FAMILIA.
 * FAMILIA es solo lectura: el nombre de la combinación. Al guardar se asigna esa familia.
 * PX. EDITABLE vive en la sección Px Venta.
 */
export default function ProductoTiendaCampos({
  campos,
  onChange,
  catalogos,
  disabled,
  autoFocus,
  onGestionar,
}: {
  campos: CamposProductoTiendaForm;
  onChange: (patch: Partial<CamposProductoTiendaForm>) => void;
  catalogos: CatalogosProductoTienda;
  disabled?: boolean;
  autoFocus?: boolean;
  /** Si viene, los Select muestran el botón «+» que abre su «GESTIONAR…» (SUB-RUBRO abre Gestionar Rubros). */
  onGestionar?: (catalogo: CatalogoProductoTienda) => void;
}) {
  const bultoInvalido = parsearBultoProductoTienda(campos.bulto).invalido;
  const rubro = catalogos.rubros.find((r) => r.id === campos.idRubro);
  const subRubros = rubro?.subRubros ?? [];
  const lineas = catalogos.lineas.find((m) => m.id === campos.idMarca)?.lineas ?? [];
  const marca = catalogos.marcas.find((m) => m.id === campos.idMarca);
  const subRubroNombre =
    campos.idSubRubro && campos.idSubRubro !== SIN_VALOR_PRODUCTO_TIENDA
      ? subRubros.find((s) => s.id === campos.idSubRubro)?.nombre ?? null
      : null;
  const lineaNombre =
    campos.idMarcaLinea && campos.idMarcaLinea !== SIN_VALOR_PRODUCTO_TIENDA
      ? lineas.find((l) => l.id === campos.idMarcaLinea)?.nombre ?? null
      : null;
  const familiaNombre =
    rubro && marca
      ? nombreCombinacionFamilia({
          rubro: rubro.nombre,
          subRubro: subRubroNombre,
          marca: marca.nombre,
          linea: lineaNombre,
        })
      : "";
  return (
    <>
      <div className={FLEX_COL_GAP_1_CLASS}>
        <ModalMicroLabel>DESCRIPCIÓN</ModalMicroLabel>
        <Input
          value={campos.descripcion}
          onChange={(e) => onChange({ descripcion: e.target.value })}
          placeholder="DESCRIPCIÓN DEL PRODUCTO"
          disabled={disabled}
          autoFocus={autoFocus}
        />
      </div>
      <div className={PRODUCTO_TIENDA_CAMPOS_GRID_CLASS}>
        <SelectCatalogo
          label="RUBRO"
          value={campos.idRubro}
          onChange={(v) =>
            onChange(v === campos.idRubro ? {} : { idRubro: v, idSubRubro: SIN_VALOR_PRODUCTO_TIENDA })
          }
          opciones={catalogos.rubros}
          placeholder="RUBRO (OBLIGATORIO)"
          disabled={disabled}
          onGestionar={onGestionar ? () => onGestionar("rubros") : undefined}
          gestionarLabel="Nuevo rubro"
        />
        <SelectCatalogo
          label="SUB-RUBRO"
          value={campos.idSubRubro}
          onChange={(v) => onChange({ idSubRubro: v })}
          opciones={subRubros}
          placeholder={campos.idRubro ? "SUB-RUBRO" : "ELEGÍ UN RUBRO"}
          opcionVacia="SIN SUB-RUBRO"
          disabled={disabled || !campos.idRubro}
          onGestionar={onGestionar ? () => onGestionar("subRubros") : undefined}
          gestionarLabel="Nuevo sub-rubro"
        />
        <SelectCatalogo
          label="MARCA"
          value={campos.idMarca}
          onChange={(v) =>
            onChange(v === campos.idMarca ? {} : { idMarca: v, idMarcaLinea: SIN_VALOR_PRODUCTO_TIENDA })
          }
          opciones={catalogos.marcas}
          placeholder="MARCA (OBLIGATORIO)"
          disabled={disabled}
          onGestionar={onGestionar ? () => onGestionar("marcas") : undefined}
          gestionarLabel="Nueva marca"
        />
        <SelectCatalogo
          label="LÍNEA"
          value={campos.idMarcaLinea}
          onChange={(v) => onChange({ idMarcaLinea: v })}
          opciones={lineas}
          placeholder={campos.idMarca ? "LÍNEA" : "ELEGÍ UNA MARCA"}
          opcionVacia="SIN LÍNEA"
          disabled={disabled || !campos.idMarca}
          onGestionar={onGestionar ? () => onGestionar("lineas") : undefined}
          gestionarLabel="Nueva línea"
        />
        <SelectCatalogo
          label="COLOR"
          value={campos.idColor}
          onChange={(v) => onChange({ idColor: v })}
          opciones={catalogos.colores}
          placeholder="COLOR"
          opcionVacia="SIN COLOR"
          disabled={disabled}
          onGestionar={onGestionar ? () => onGestionar("colores") : undefined}
          gestionarLabel="Nuevo color"
        />
        <SelectCatalogo
          label="PRESENTACIÓN"
          value={campos.idPresentacion}
          onChange={(v) => onChange({ idPresentacion: v })}
          opciones={catalogos.presentaciones}
          placeholder="PRESENTACIÓN"
          opcionVacia="SIN PRESENTACIÓN"
          disabled={disabled}
          onGestionar={onGestionar ? () => onGestionar("presentacion") : undefined}
          gestionarLabel="Nueva presentación"
        />
        <SelectCatalogo
          label="TERMINACIÓN"
          value={campos.terminacion}
          onChange={(v) => onChange({ terminacion: v })}
          opciones={TERMINACIONES_PROD_LISTA.map((nombre) => ({ id: nombre, nombre }))}
          placeholder="TERMINACIÓN"
          opcionVacia="SIN TERMINACIÓN"
          disabled={disabled}
          gestionarLabel="Terminación"
        />
        <div className={FLEX_MIN_W_0_COL_GAP_1_CLASS}>
          <ModalMicroLabel>UN. POR BULTO</ModalMicroLabel>
          <Input
            value={campos.bulto}
            onChange={(e) => onChange({ bulto: e.target.value.replace(/[^0-9]/g, "") })}
            inputMode="numeric"
            placeholder="UN. POR BULTO"
            disabled={disabled}
            aria-invalid={bultoInvalido || undefined}
          />
        </div>
        <div className={FLEX_MIN_W_0_COL_GAP_1_CLASS}>
          <ModalMicroLabel>FAMILIA</ModalMicroLabel>
          <Input
            value={familiaNombre}
            readOnly
            disabled={disabled}
            title={familiaNombre || undefined}
            placeholder="FAMILIA"
            aria-label="Familia según rubro, sub-rubro, marca y línea"
          />
        </div>
      </div>
    </>
  );
}
