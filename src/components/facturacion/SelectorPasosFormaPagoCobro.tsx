"use client";

import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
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

const BOTON_FORMA_PAGO_CLASS =
  "h-16 w-[6.5rem] shrink-0 flex-col gap-1 whitespace-normal border border-primary px-2 py-1.5";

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
    <div
      role="radiogroup"
      aria-label={etiqueta}
      className="flex flex-wrap justify-center gap-2"
    >
      <Button
        type="button"
        variant="outline"
        className={BOTON_FORMA_PAGO_CLASS}
        disabled={volverDeshabilitado}
        onClick={volver}
      >
        <ArrowLeft className="size-5 shrink-0" aria-hidden />
        <span className="line-clamp-2 text-center text-[0.65rem] font-semibold uppercase leading-tight tracking-wide">
          Volver
        </span>
      </Button>
      {opciones.map((opcion) => {
        const Icono = iconoFormaPagoDesdeNombre(opcion.etiqueta);
        const activo = opcion.id === elegido;
        return (
          <Button
            key={opcion.id}
            type="button"
            role="radio"
            aria-checked={activo}
            variant={activo ? "default" : "outline"}
            disabled={disabled}
            className={BOTON_FORMA_PAGO_CLASS}
            onClick={() => elegir(opcion.id)}
          >
            <Icono className="size-5 shrink-0" aria-hidden />
            <span className="line-clamp-2 text-center text-[0.65rem] font-semibold uppercase leading-tight tracking-wide">
              {opcion.etiqueta}
            </span>
          </Button>
        );
      })}
    </div>
  );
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
      etiqueta: paso === "alias" ? opcion.etiqueta : opcion.entidadNombre,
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
