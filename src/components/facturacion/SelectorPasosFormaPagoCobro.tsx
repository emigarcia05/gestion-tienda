"use client";

import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  BOTON_FORMA_PAGO_CLASS,
  BOTON_FORMA_PAGO_ETIQUETA_CLASS,
  MODAL_SECCION_TITULO_CLASS,
  FLEX_MIN_W_0_FLEX_1_WRAP_CENTER_GAP_2_CLASS,
  FLEX_W_FIFTH_SHRINK_JUSTIFY_END_CLASS,
  FLEX_W_FULL_COL_GAP_2_CLASS,
  FLEX_W_FULL_ITEMS_CENTER_GAP_2_CLASS,
} from "@/lib/ui-classes";
import { cn } from "@/lib/utils";
import type { CobrosCuotaItem } from "@/lib/cobrosCuotas";
import {
  iconoFormaPagoDesdeNombre,
  opcionesEntidadCobro,
  type FinAnaCosFinaPagoItem,
} from "@/lib/finAnaCosFinaPagos";
import {
  cuotasVisiblesCobro,
  elegirOpcionFormaPago,
  entidadIdDeOpcionCobro,
  metodosDeCuotaCobro,
  volverPasoFormaPago,
  type FiltrarCuotasCobro,
  type PasoFormaPagoId,
  type SeleccionPasosFormaPago,
} from "@/lib/pasosFormaPagoCobro";

const ETIQUETA_PASO: Record<PasoFormaPagoId, string> = {
  forma: "Forma de pago",
  alias: "Alias",
  entidad: "Entidad",
  cuota: "Cuotas",
  metodo: "Método",
};

type OpcionPaso = {
  id: string;
  etiqueta: string;
  prioritario?: boolean;
};

interface Props {
  pagos: readonly FinAnaCosFinaPagoItem[];
  cuotas: readonly CobrosCuotaItem[];
  paso: PasoFormaPagoId;
  seleccion: SeleccionPasosFormaPago;
  onChange: (seleccion: SeleccionPasosFormaPago, paso: PasoFormaPagoId) => void;
  disabled?: boolean;
  filtrarCuotas?: FiltrarCuotasCobro;
  /** Primer paso sin nada elegido: cierra el formulario de cobro. */
  onVolverRaiz?: () => void;
  etiquetaForma?: string;
}

export default function SelectorPasosFormaPagoCobro({
  pagos,
  cuotas,
  paso,
  seleccion,
  onChange,
  disabled = false,
  filtrarCuotas,
  onVolverRaiz,
  etiquetaForma = "Forma de pago",
}: Props) {
  const pago = pagos.find((item) => item.id === seleccion.pagoId) ?? null;
  const entidadId = entidadIdDeOpcionCobro(pago, seleccion.opcionEntidadId);
  const opciones = opcionesDelPaso(paso, pagos, cuotas, pago, entidadId, seleccion, filtrarCuotas);
  const etiqueta = paso === "forma" ? etiquetaForma : ETIQUETA_PASO[paso];
  const elegido =
    paso === "forma"
      ? seleccion.pagoId
      : paso === "alias" || paso === "entidad"
        ? seleccion.opcionEntidadId
        : paso === "cuota"
          ? seleccion.cuotaId
          : seleccion.metodoId;
  const volverDeshabilitado = disabled || (paso === "forma" && !seleccion.pagoId && !onVolverRaiz);
  const hayPrioritario = opciones.some((opcion) => opcion.prioritario);
  const elegidoTexto = textoElegido(pago, cuotas, entidadId, seleccion, filtrarCuotas);

  function elegir(opcionId: string) {
    if (disabled) return;
    const resultado = elegirOpcionFormaPago(
      pagos,
      cuotas,
      seleccion,
      paso,
      opcionId,
      filtrarCuotas
    );
    onChange(resultado.seleccion, resultado.paso);
  }

  function volver() {
    if (disabled) return;
    if (paso === "forma" && !seleccion.pagoId) {
      onVolverRaiz?.();
      return;
    }
    const resultado = volverPasoFormaPago(pagos, cuotas, seleccion, paso, filtrarCuotas);
    onChange(resultado.seleccion, resultado.paso);
  }

  if (pagos.length === 0) return null;

  return (
    <div className={FLEX_W_FULL_COL_GAP_2_CLASS}>
      <p
        aria-live="polite"
        className={cn(MODAL_SECCION_TITULO_CLASS, !elegidoTexto && "invisible")}
      >
        {elegidoTexto || "\u00A0"}
      </p>
      <div className={FLEX_W_FULL_ITEMS_CENTER_GAP_2_CLASS}>
      <div
        role="radiogroup"
        aria-label={etiqueta}
        className={cn(
          FLEX_MIN_W_0_FLEX_1_WRAP_CENTER_GAP_2_CLASS,
          hayPrioritario && "pt-3"
        )}
      >
        {opciones.map((opcion) => {
          const Icono = iconoFormaPagoDesdeNombre(opcion.etiqueta);
          const activo = opcion.id === elegido;
          return (
            <div key={opcion.id} className="relative">
              {opcion.prioritario ? (
                <span className="pointer-events-none absolute left-1/2 top-0 z-10 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap bg-background px-1 text-[0.55rem] font-semibold uppercase leading-none tracking-wide text-primary">
                  Prioritario
                </span>
              ) : null}
              <Button
                type="button"
                role="radio"
                aria-checked={activo}
                variant={activo ? "default" : "outline"}
                disabled={disabled}
                className={BOTON_FORMA_PAGO_CLASS}
                onClick={() => elegir(opcion.id)}
              >
                <Icono className="size-5 shrink-0" aria-hidden />
                <span className={BOTON_FORMA_PAGO_ETIQUETA_CLASS}>
                  {opcion.etiqueta}
                </span>
              </Button>
            </div>
          );
        })}
      </div>
      <div className={FLEX_W_FIFTH_SHRINK_JUSTIFY_END_CLASS}>
        <Button
          type="button"
          variant="outline"
          className={BOTON_FORMA_PAGO_CLASS}
          disabled={volverDeshabilitado}
          onClick={volver}
        >
          <ArrowLeft className="size-5 shrink-0" aria-hidden />
          <span className={BOTON_FORMA_PAGO_ETIQUETA_CLASS}>
            Volver
          </span>
        </Button>
      </div>
    </div>
    </div>
  );
}

function textoElegido(
  pago: FinAnaCosFinaPagoItem | null,
  cuotas: readonly CobrosCuotaItem[],
  entidadId: string,
  seleccion: SeleccionPasosFormaPago,
  filtrar?: FiltrarCuotasCobro
): string {
  if (!pago) return "";
  const partes = [pago.nombre];
  const opcionesEntidad = opcionesEntidadCobro(pago);
  if (seleccion.opcionEntidadId && opcionesEntidad.length > 1) {
    const opcion = opcionesEntidad.find((item) => item.id === seleccion.opcionEntidadId);
    const texto = pago.alias ? opcion?.etiquetaBase : opcion?.entidadNombre;
    if (texto) partes.push(texto);
  }
  if (seleccion.cuotaId) {
    const cuota = cuotasVisiblesCobro(pago, entidadId, cuotas, filtrar).find(
      (item) => item.id === seleccion.cuotaId
    );
    if (cuota) partes.push(cuota.cuotas);
  }
  if (seleccion.metodoId) {
    const metodo = metodosDeCuotaCobro(pago, seleccion.cuotaId).find(
      (item) => item.id === seleccion.metodoId
    );
    if (metodo) partes.push(metodo.nombre);
  }
  return partes.join(" · ");
}

function opcionesDelPaso(
  paso: PasoFormaPagoId,
  pagos: readonly FinAnaCosFinaPagoItem[],
  cuotas: readonly CobrosCuotaItem[],
  pago: FinAnaCosFinaPagoItem | null,
  entidadId: string,
  seleccion: SeleccionPasosFormaPago,
  filtrar?: FiltrarCuotasCobro
): OpcionPaso[] {
  if (paso === "forma") {
    return pagos.map((item) => ({ id: item.id, etiqueta: item.nombre }));
  }
  if (!pago) return [];
  if (paso === "alias" || paso === "entidad") {
    return opcionesEntidadCobro(pago).map((opcion) => ({
      id: opcion.id,
      etiqueta: paso === "alias" ? opcion.etiquetaBase : opcion.entidadNombre,
      prioritario: paso === "alias" && opcion.prioritario,
    }));
  }
  if (paso === "cuota") {
    return cuotasVisiblesCobro(pago, entidadId, cuotas, filtrar).map((cuota) => ({
      id: cuota.id,
      etiqueta: cuota.cuotas,
    }));
  }
  return metodosDeCuotaCobro(pago, seleccion.cuotaId).map((metodo) => ({
    id: metodo.id,
    etiqueta: metodo.nombre,
  }));
}
