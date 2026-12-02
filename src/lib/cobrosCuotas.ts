/** Ítem del catálogo `cobros_cuotas` y sus pares forma de pago + entidad. */
export type CobrosCuotaVinculoItem = {
  pagoId: string;
  pagoNombre: string;
  entidadId: string;
  entidadNombre: string;
};

export type CobrosCuotaItem = {
  id: string;
  /** Etiqueta libre (ej. `06 CUOTAS SIN INTERES`). */
  cuotas: string;
  /** Cantidad de cuotas (`cobros_cuotas.numero`). En el alta es un entero >= 1. */
  numero: number | null;
  /** False si no hay número: la fila sigue para los cobros históricos. */
  habilitada: boolean;
  vinculos: CobrosCuotaVinculoItem[];
};

/** Primer entero ≥ 0 del texto de la cuota. */
export function numeroDeTextoCuota(texto: string): number | null {
  const match = /(\d+)/.exec(texto);
  if (!match?.[1]) return null;
  const numero = Number.parseInt(match[1], 10);
  return Number.isFinite(numero) && numero >= 0 ? numero : null;
}

/** Cuotas que incluyen el par seleccionado. Sin forma o sin entidad, no hay opciones. */
export function cuotasParaFormaYEntidad(
  cuotas: readonly CobrosCuotaItem[],
  pagoId: string,
  entidadId: string
): CobrosCuotaItem[] {
  if (!pagoId || !entidadId) return [];
  return cuotas.filter(
    (cuota) =>
      cuota.habilitada &&
      cuota.vinculos.some((vinculo) => vinculo.pagoId === pagoId && vinculo.entidadId === entidadId)
  );
}

/** Cuotas del catálogo vinculadas a una forma de pago (cualquier entidad). */
export function cuotasParaFormaPago(
  cuotas: readonly CobrosCuotaItem[],
  pagoId: string
): CobrosCuotaItem[] {
  if (!pagoId) return [];
  return cuotas.filter(
    (cuota) => cuota.habilitada && cuota.vinculos.some((vinculo) => vinculo.pagoId === pagoId)
  );
}
