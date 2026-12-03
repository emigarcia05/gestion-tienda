import {
  cuotasParaFormaPago,
  cuotasParaFormaYEntidad,
  type CobrosCuotaItem,
} from "@/lib/cobrosCuotas";
import {
  opcionEntidadCobroPorId,
  opcionesEntidadCobro,
  type FinAnaCosFinaPagoItem,
} from "@/lib/finAnaCosFinaPagos";

export type PasoFormaPagoId = "forma" | "alias" | "entidad" | "cuota" | "metodo";

export type SeleccionPasosFormaPago = {
  pagoId: string;
  /** Id de la opción de entidad o alias (`opcionesEntidadCobro`). */
  opcionEntidadId: string;
  cuotaId: string;
  metodoId: string;
};

export const SELECCION_FORMA_PAGO_VACIA: SeleccionPasosFormaPago = {
  pagoId: "",
  opcionEntidadId: "",
  cuotaId: "",
  metodoId: "",
};

export type FiltrarCuotasCobro = (
  cuotas: CobrosCuotaItem[],
  pagoId: string
) => CobrosCuotaItem[];

export function entidadIdDeOpcionCobro(
  pago: FinAnaCosFinaPagoItem | null | undefined,
  opcionEntidadId: string
): string {
  if (!pago || !opcionEntidadId) return "";
  return opcionEntidadCobroPorId(pago, opcionEntidadId)?.entidadId ?? "";
}

/** Cuotas que el cobro puede mostrar. Sin `aceptaCuotas`, ninguna. */
export function cuotasVisiblesCobro(
  pago: FinAnaCosFinaPagoItem,
  entidadId: string,
  cuotas: readonly CobrosCuotaItem[],
  filtrar?: FiltrarCuotasCobro
): CobrosCuotaItem[] {
  if (!pago.aceptaCuotas) return [];
  const base = entidadId
    ? cuotasParaFormaYEntidad(cuotas, pago.id, entidadId)
    : cuotasParaFormaPago(cuotas, pago.id);
  return filtrar ? filtrar([...base], pago.id) : [...base];
}

export function metodosDeCuotaCobro(
  pago: FinAnaCosFinaPagoItem,
  cuotaId: string
): { id: string; nombre: string }[] {
  if (!cuotaId) return [];
  return pago.cuotasConfig?.find((cuota) => cuota.cuotaId === cuotaId)?.metodos ?? [];
}

export function nombreMetodoCobro(
  pago: FinAnaCosFinaPagoItem | null | undefined,
  cuotaId: string,
  metodoId: string
): string {
  if (!pago || !metodoId) return "";
  return metodosDeCuotaCobro(pago, cuotaId).find((metodo) => metodo.id === metodoId)?.nombre ?? "";
}

function pasosAplicables(
  pago: FinAnaCosFinaPagoItem,
  entidadId: string,
  cuotaId: string,
  cuotas: readonly CobrosCuotaItem[],
  filtrar?: FiltrarCuotasCobro
): PasoFormaPagoId[] {
  const pasos: PasoFormaPagoId[] = ["forma"];
  const opciones = opcionesEntidadCobro(pago);
  if (opciones.length > 1) pasos.push(pago.alias ? "alias" : "entidad");
  if (opciones.length > 1 && !entidadId) return pasos;
  const lista = cuotasVisiblesCobro(pago, entidadId, cuotas, filtrar);
  if (lista.length > 1) pasos.push("cuota");
  const cuotaResuelta = cuotaId || (lista.length === 1 ? lista[0]?.id ?? "" : "");
  if (lista.length > 1 && !cuotaId) return pasos;
  if (cuotaResuelta && metodosDeCuotaCobro(pago, cuotaResuelta).length > 1) {
    pasos.push("metodo");
  }
  return pasos;
}

/** Completa la opción única de cada paso y deja el paso que el usuario tiene que ver. */
export function completarSeleccionFormaPago(
  pago: FinAnaCosFinaPagoItem,
  cuotas: readonly CobrosCuotaItem[],
  seleccion: SeleccionPasosFormaPago,
  filtrar?: FiltrarCuotasCobro
): { seleccion: SeleccionPasosFormaPago; paso: PasoFormaPagoId } {
  const next: SeleccionPasosFormaPago = { ...seleccion, pagoId: pago.id };
  const opciones = opcionesEntidadCobro(pago);
  if (opciones.length === 1) next.opcionEntidadId = opciones[0]?.id ?? "";
  if (opciones.length > 1 && !next.opcionEntidadId) {
    next.cuotaId = "";
    next.metodoId = "";
    return { seleccion: next, paso: pago.alias ? "alias" : "entidad" };
  }
  const entidadId = entidadIdDeOpcionCobro(pago, next.opcionEntidadId);
  const lista = cuotasVisiblesCobro(pago, entidadId, cuotas, filtrar);
  if (lista.length === 1) next.cuotaId = lista[0]?.id ?? "";
  else if (!lista.some((cuota) => cuota.id === next.cuotaId)) next.cuotaId = "";
  if (lista.length > 1 && !next.cuotaId) {
    next.metodoId = "";
    return { seleccion: next, paso: "cuota" };
  }
  const metodos = metodosDeCuotaCobro(pago, next.cuotaId);
  if (metodos.length === 1) next.metodoId = metodos[0]?.id ?? "";
  else if (!metodos.some((metodo) => metodo.id === next.metodoId)) next.metodoId = "";
  if (metodos.length > 1 && !next.metodoId) {
    return { seleccion: next, paso: "metodo" };
  }
  const pasos = pasosAplicables(pago, entidadId, next.cuotaId, cuotas, filtrar);
  return { seleccion: next, paso: pasos[pasos.length - 1] ?? "forma" };
}

export function elegirOpcionFormaPago(
  pagos: readonly FinAnaCosFinaPagoItem[],
  cuotas: readonly CobrosCuotaItem[],
  actual: SeleccionPasosFormaPago,
  paso: PasoFormaPagoId,
  opcionId: string,
  filtrar?: FiltrarCuotasCobro
): { seleccion: SeleccionPasosFormaPago; paso: PasoFormaPagoId } {
  if (paso === "forma") {
    const pago = pagos.find((item) => item.id === opcionId);
    if (!pago) return { seleccion: SELECCION_FORMA_PAGO_VACIA, paso: "forma" };
    return completarSeleccionFormaPago(
      pago,
      cuotas,
      { ...SELECCION_FORMA_PAGO_VACIA, pagoId: pago.id },
      filtrar
    );
  }
  const pago = pagos.find((item) => item.id === actual.pagoId);
  if (!pago) return { seleccion: SELECCION_FORMA_PAGO_VACIA, paso: "forma" };
  if (paso === "alias" || paso === "entidad") {
    return completarSeleccionFormaPago(
      pago,
      cuotas,
      {
        pagoId: pago.id,
        opcionEntidadId: opcionId,
        cuotaId: "",
        metodoId: "",
      },
      filtrar
    );
  }
  if (paso === "cuota") {
    return completarSeleccionFormaPago(
      pago,
      cuotas,
      { ...actual, pagoId: pago.id, cuotaId: opcionId, metodoId: "" },
      filtrar
    );
  }
  return {
    seleccion: { ...actual, pagoId: pago.id, metodoId: opcionId },
    paso: "metodo",
  };
}

export function volverPasoFormaPago(
  pagos: readonly FinAnaCosFinaPagoItem[],
  cuotas: readonly CobrosCuotaItem[],
  actual: SeleccionPasosFormaPago,
  paso: PasoFormaPagoId,
  filtrar?: FiltrarCuotasCobro
): { seleccion: SeleccionPasosFormaPago; paso: PasoFormaPagoId } {
  const pago = pagos.find((item) => item.id === actual.pagoId);
  if (!pago || paso === "forma") {
    return { seleccion: SELECCION_FORMA_PAGO_VACIA, paso: "forma" };
  }
  if (paso === "alias" || paso === "entidad") {
    return {
      seleccion: { ...SELECCION_FORMA_PAGO_VACIA, pagoId: pago.id },
      paso: "forma",
    };
  }
  const opciones = opcionesEntidadCobro(pago);
  if (paso === "cuota") {
    if (opciones.length > 1) {
      return {
        seleccion: {
          pagoId: pago.id,
          opcionEntidadId: "",
          cuotaId: "",
          metodoId: "",
        },
        paso: pago.alias ? "alias" : "entidad",
      };
    }
    return {
      seleccion: { ...SELECCION_FORMA_PAGO_VACIA, pagoId: pago.id },
      paso: "forma",
    };
  }
  const entidadId = entidadIdDeOpcionCobro(pago, actual.opcionEntidadId);
  const lista = cuotasVisiblesCobro(pago, entidadId, cuotas, filtrar);
  if (lista.length > 1) {
    return { seleccion: { ...actual, metodoId: "" }, paso: "cuota" };
  }
  if (opciones.length > 1) {
    return {
      seleccion: {
        pagoId: pago.id,
        opcionEntidadId: "",
        cuotaId: "",
        metodoId: "",
      },
      paso: pago.alias ? "alias" : "entidad",
    };
  }
  return {
    seleccion: { ...SELECCION_FORMA_PAGO_VACIA, pagoId: pago.id },
    paso: "forma",
  };
}

export function errorSeleccionFormaPago(
  pago: FinAnaCosFinaPagoItem | null | undefined,
  seleccion: SeleccionPasosFormaPago,
  cuotas: readonly CobrosCuotaItem[],
  filtrar?: FiltrarCuotasCobro
): string | null {
  if (!pago || !seleccion.pagoId) return "Seleccioná una forma de pago.";
  const opciones = opcionesEntidadCobro(pago);
  if (opciones.length > 1 && !seleccion.opcionEntidadId) {
    return pago.alias ? "Seleccioná un alias." : "Seleccioná una entidad.";
  }
  const entidadId = entidadIdDeOpcionCobro(pago, seleccion.opcionEntidadId);
  const lista = cuotasVisiblesCobro(pago, entidadId, cuotas, filtrar);
  if (lista.length > 0 && !seleccion.cuotaId) return "Seleccioná las cuotas.";
  const metodos = metodosDeCuotaCobro(pago, seleccion.cuotaId);
  if (metodos.length > 1 && !seleccion.metodoId) return "Seleccioná un método.";
  return null;
}
