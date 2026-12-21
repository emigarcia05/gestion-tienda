/** Apertura de un feriado. El feriado pisa el peso del día de semana. */
export type AperturaFeriadoProyeccion = "medio_dia" | "cerrado";

export type FeriadoProyeccion = {
  id: string;
  fechaIso: string;
  nombre: string;
  apertura: AperturaFeriadoProyeccion;
};

export const PESO_DIA_COMPLETO_PROYECCION = 1;
export const PESO_MEDIO_DIA_PROYECCION = 0.5;
export const PESO_DIA_CERRADO_PROYECCION = 0;

/** `YYYY-MM-DD` de un día civil. */
export function isoDiaProyeccion(anio: number, mes: number, dia: number): string {
  return `${anio}-${String(mes).padStart(2, "0")}-${String(dia).padStart(2, "0")}`;
}

/** 1 = lunes … 7 = domingo. */
export function diaSemanaProyeccion(anio: number, mes: number, dia: number): number {
  const dow = new Date(Date.UTC(anio, mes - 1, dia)).getUTCDay();
  return dow === 0 ? 7 : dow;
}

/**
 * Peso del día al repartir el mes proyectado.
 * Lunes a viernes: 1. Sábado: 0,5. Domingo: 0.
 * Un feriado pisa esa regla: medio día 0,5 o cerrado 0.
 */
export function pesoDiaProyeccion(params: {
  anio: number;
  mes: number;
  dia: number;
  feriados: ReadonlyMap<string, AperturaFeriadoProyeccion>;
}): number {
  const feriado = params.feriados.get(isoDiaProyeccion(params.anio, params.mes, params.dia));
  if (feriado === "cerrado") return PESO_DIA_CERRADO_PROYECCION;
  if (feriado === "medio_dia") return PESO_MEDIO_DIA_PROYECCION;
  const diaSemana = diaSemanaProyeccion(params.anio, params.mes, params.dia);
  if (diaSemana === 7) return PESO_DIA_CERRADO_PROYECCION;
  if (diaSemana === 6) return PESO_MEDIO_DIA_PROYECCION;
  return PESO_DIA_COMPLETO_PROYECCION;
}

export function mapaFeriadosProyeccion(
  feriados: readonly Pick<FeriadoProyeccion, "fechaIso" | "apertura">[]
): Map<string, AperturaFeriadoProyeccion> {
  const mapa = new Map<string, AperturaFeriadoProyeccion>();
  for (const feriado of feriados) {
    mapa.set(feriado.fechaIso, feriado.apertura);
  }
  return mapa;
}

export type DiaPesoProyeccion = {
  dia: number;
  diaSemana: number;
  peso: number;
};

/** Pesos de cada día del mes y la suma. Si la suma es 0, el mes no se reparte. */
export function pesosDiasMesProyeccion(params: {
  anio: number;
  mes: number;
  diasMes: number;
  feriados: ReadonlyMap<string, AperturaFeriadoProyeccion>;
}): { dias: DiaPesoProyeccion[]; suma: number } {
  const dias: DiaPesoProyeccion[] = [];
  let suma = 0;
  for (let dia = 1; dia <= params.diasMes; dia += 1) {
    const peso = pesoDiaProyeccion({
      anio: params.anio,
      mes: params.mes,
      dia,
      feriados: params.feriados,
    });
    dias.push({
      dia,
      diaSemana: diaSemanaProyeccion(params.anio, params.mes, dia),
      peso,
    });
    suma += peso;
  }
  return { dias, suma };
}

export function etiquetaAperturaFeriadoProyeccion(
  apertura: AperturaFeriadoProyeccion
): string {
  return apertura === "medio_dia" ? "MEDIO DÍA" : "CERRADO";
}
