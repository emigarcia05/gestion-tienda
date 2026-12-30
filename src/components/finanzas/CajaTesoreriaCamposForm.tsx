"use client";

import type { ReactNode } from "react";
import { SELECT_TRIGGER_FILTER_CLASS } from "@/components/FilterBar";
import ModalMicroLabel from "@/components/shared/ModalMicroLabel";
import ModalSiNoChoice from "@/components/shared/ModalSiNoChoice";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  OPCIONES_TIPO_CAJA_TESORERIA_UI,
  OPCIONES_TIPO_VALOR_CAJA_MODAL_UI,
  cajaTesoreriaUsaSucursal,
  siguienteTipoValorAlCambiarTipoCaja,
} from "@/lib/cajasTesoreriaTipos";
import type { FinTesoreriaEntidadItem } from "@/lib/cajasTesoreriaEntidades";
import {
  MODAL_SECCION_TITULO_CLASS,
  FLEX_COL_GAP_1_CLASS,
  GRID_MIN_H_0_COLS_1_GAP_3_CLASS,
} from "@/lib/ui-classes";
import { cn } from "@/lib/utils";
import type { SucursalTesoreriaOption } from "@/services/cajasTesoreria.service";
import type { TipoCajaTesoreria, TipoValorTesoreria } from "@prisma/client";

interface Props {
  saving: boolean;
  tipoCaja: TipoCajaTesoreria;
  onTipoCajaChange: (tipoCaja: TipoCajaTesoreria) => void;
  entidadId: string;
  onEntidadIdChange: (entidadId: string) => void;
  entidades: readonly FinTesoreriaEntidadItem[];
  sucursalId: string;
  onSucursalIdChange: (sucursalId: string) => void;
  sucursales: readonly SucursalTesoreriaOption[];
  titular: string;
  onTitularChange: (titular: string) => void;
  titulares: readonly string[];
  tipoValor: TipoValorTesoreria;
  onTipoValorChange: (tipoValor: TipoValorTesoreria) => void;
  recibeCheque: boolean;
  onRecibeChequeChange: (value: boolean) => void;
  depositaCheque: boolean;
  onDepositaChequeChange: (value: boolean) => void;
  emiteCheque: boolean;
  onEmiteChequeChange: (value: boolean) => void;
  encabezado?: ReactNode;
}

/** Campos compartidos de Nueva Caja y Editar Caja. */
export default function CajaTesoreriaCamposForm({
  saving,
  tipoCaja,
  onTipoCajaChange,
  entidadId,
  onEntidadIdChange,
  entidades,
  sucursalId,
  onSucursalIdChange,
  sucursales,
  titular,
  onTitularChange,
  titulares,
  tipoValor,
  onTipoValorChange,
  recibeCheque,
  onRecibeChequeChange,
  depositaCheque,
  onDepositaChequeChange,
  emiteCheque,
  onEmiteChequeChange,
  encabezado,
}: Props) {
  const muestraTipoValor = cajaTesoreriaUsaSucursal(tipoCaja);

  return (
    <div className={GRID_MIN_H_0_COLS_1_GAP_3_CLASS}>
      {encabezado}
      <label className={FLEX_COL_GAP_1_CLASS}>
        <ModalMicroLabel>TIPO DE CAJA</ModalMicroLabel>
        <Select
          value={tipoCaja}
          onValueChange={(value) => {
            const next = value as TipoCajaTesoreria;
            onTipoCajaChange(next);
            if (!cajaTesoreriaUsaSucursal(next)) onSucursalIdChange("");
            onTipoValorChange(siguienteTipoValorAlCambiarTipoCaja(next, tipoValor));
          }}
          disabled={saving}
        >
          <SelectTrigger className={cn(SELECT_TRIGGER_FILTER_CLASS, "w-full")}>
            <SelectValue placeholder="SELECCIONAR TIPO DE CAJA" />
          </SelectTrigger>
          <SelectContent position="popper" side="bottom" align="start" className="select-content-filtro">
            {OPCIONES_TIPO_CAJA_TESORERIA_UI.map((opt) => (
              <SelectItem key={opt.value} value={opt.value}>
                {opt.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </label>

      <label className={FLEX_COL_GAP_1_CLASS}>
        <ModalMicroLabel>ENTIDAD</ModalMicroLabel>
        <Select
          value={entidadId || "none"}
          onValueChange={(value) => onEntidadIdChange(value === "none" ? "" : value)}
          disabled={saving}
        >
          <SelectTrigger className={cn(SELECT_TRIGGER_FILTER_CLASS, "w-full")}>
            <SelectValue placeholder="SELECCIONAR ENTIDAD" />
          </SelectTrigger>
          <SelectContent position="popper" side="bottom" align="start" className="select-content-filtro">
            <SelectItem value="none">SELECCIONAR ENTIDAD</SelectItem>
            {entidades.map((e) => (
              <SelectItem key={e.id} value={e.id}>
                {e.nombre}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </label>

      {cajaTesoreriaUsaSucursal(tipoCaja) ? (
        <label className={FLEX_COL_GAP_1_CLASS}>
          <ModalMicroLabel>SUCURSAL</ModalMicroLabel>
          <Select
            value={sucursalId || "none"}
            onValueChange={(value) => onSucursalIdChange(value === "none" ? "" : value)}
            disabled={saving}
          >
            <SelectTrigger className={cn(SELECT_TRIGGER_FILTER_CLASS, "w-full")}>
              <SelectValue placeholder="SELECCIONAR SUCURSAL" />
            </SelectTrigger>
            <SelectContent position="popper" side="bottom" align="start" className="select-content-filtro">
              <SelectItem value="none">SELECCIONAR SUCURSAL</SelectItem>
              {sucursales.map((s) => (
                <SelectItem key={s.id} value={s.id}>
                  {s.nombre}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </label>
      ) : null}

      <label className={FLEX_COL_GAP_1_CLASS}>
        <ModalMicroLabel>TITULAR</ModalMicroLabel>
        <Select
          value={titular || "none"}
          onValueChange={(value) => onTitularChange(value === "none" ? "" : value)}
          disabled={saving}
        >
          <SelectTrigger className={cn(SELECT_TRIGGER_FILTER_CLASS, "w-full")}>
            <SelectValue placeholder="SELECCIONAR TITULAR" />
          </SelectTrigger>
          <SelectContent position="popper" side="bottom" align="start" className="select-content-filtro">
            <SelectItem value="none">SELECCIONAR TITULAR</SelectItem>
            {titulares.map((titularOption) => (
              <SelectItem key={titularOption} value={titularOption}>
                {titularOption}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </label>

      {muestraTipoValor ? (
        <label className={FLEX_COL_GAP_1_CLASS}>
          <ModalMicroLabel>TIPO DE VALOR</ModalMicroLabel>
          <Select
            value={tipoValor}
            onValueChange={(value) => onTipoValorChange(value as TipoValorTesoreria)}
            disabled={saving}
          >
            <SelectTrigger className={cn(SELECT_TRIGGER_FILTER_CLASS, "w-full")}>
              <SelectValue placeholder="SELECCIONAR TIPO DE VALOR" />
            </SelectTrigger>
            <SelectContent position="popper" side="bottom" align="start" className="select-content-filtro">
              {OPCIONES_TIPO_VALOR_CAJA_MODAL_UI.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </label>
      ) : null}

      <section className="modal-seccion-formulario">
        <p className={MODAL_SECCION_TITULO_CLASS}>CHEQUES</p>
        <ModalSiNoChoice
          label="RECIBE CHEQUE"
          value={recibeCheque}
          onChange={onRecibeChequeChange}
          disabled={saving}
        />
        <ModalSiNoChoice
          label="DEPOSITA CHEQUE"
          value={depositaCheque}
          onChange={onDepositaChequeChange}
          disabled={saving}
        />
        <ModalSiNoChoice
          label="EMITE CHEQUE"
          value={emiteCheque}
          onChange={onEmiteChequeChange}
          disabled={saving}
        />
      </section>
    </div>
  );
}
