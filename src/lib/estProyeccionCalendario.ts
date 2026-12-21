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
/** Casos ficticios que acercan el peso del día de semana a 1 cuando hay poca historia. */
export const CASOS_FRENO_PESO_DIA_SEMANA = 7;

export type PesosDiaSemanaProyeccion = ReadonlyMap<number, number>;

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
 * Peso relativo de cada día de semana con la historia de días abiertos.
 * El promedio de un día de semana se compara con el promedio de todos los días abiertos.
 * Con pocos casos, el peso se acerca a 1. Sin historia, el día abierto pesa 1.
 */
export function pesosDiaSemanaDesdeHistoria(
  diasAbiertos: readonly { diaSemana: number; unidades: number }[]
): Map<number, number> {
  const porDia = new Map<number, number[]>();
  for (const dia of diasAbiertos) {
    if (dia.diaSemana < 1 || dia.diaSemana > 6) continue;
    if (!Number.isFinite(dia.unidades)) continue;
    porDia.set(dia.diaSemana, [...(porDia.get(dia.diaSemana) ?? []), dia.unidades]);
  }
  const todos = [...porDia.values()].flat();
  const mediaGlobal =
    todos.length === 0 ? 0 : todos.reduce((acc, valor) => acc + valor, 0) / todos.length;
  const pesos = new Map<number, number>();
  for (let diaSemana = 1; diaSemana <= 6; diaSemana += 1) {
    const valores = porDia.get(diaSemana) ?? [];
    if (valores.length === 0 || !(mediaGlobal > 0)) {
      pesos.set(diaSemana, PESO_DIA_COMPLETO_PROYECCION);
      continue;
    }
    const mediaDia = valores.reduce((acc, valor) => acc + valor, 0) / valores.length;
    const crudo = mediaDia / mediaGlobal;
    const n = valores.length;
    const peso =
      1 + (crudo - 1) * (n / (n + CASOS_FRENO_PESO_DIA_SEMANA));
    pesos.set(diaSemana, Number.isFinite(peso) && peso > 0 ? peso : PESO_DIA_COMPLETO_PROYECCION);
  }
  return pesos;
}

/**
 * Peso del día al repartir el mes proyectado.
 * Domingo cerrado: 0. Día abierto: peso histórico de ese día de semana.
 * Feriado cerrado: 0. Feriado a medio día: la mitad del peso de ese día de semana.
 */
export function pesoDiaProyeccion(params: {
  anio: number;
  mes: number;
  dia: number;
  feriados: ReadonlyMap<string, AperturaFeriadoProyeccion>;
  pesosPorDiaSemana: PesosDiaSemanaProyeccion;
}): number {
  const feriado = params.feriados.get(isoDiaProyeccion(params.anio, params.mes, params.dia));
  if (feriado === "cerrado") return PESO_DIA_CERRADO_PROYECCION;
  const diaSemana = diaSemanaProyeccion(params.anio, params.mes, params.dia);
  if (diaSemana === 7 && feriado !== "medio_dia") return PESO_DIA_CERRADO_PROYECCION;
  const pesoSemana =
    params.pesosPorDiaSemana.get(diaSemana) ?? PESO_DIA_COMPLETO_PROYECCION;
  if (feriado === "medio_dia") return pesoSemana * PESO_MEDIO_DIA_PROYECCION;
  return pesoSemana;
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
  pesosPorDiaSemana: PesosDiaSemanaProyeccion;
}): { dias: DiaPesoProyeccion[]; suma: number } {
  const dias: DiaPesoProyeccion[] = [];
  let suma = 0;
  for (let dia = 1; dia <= params.diasMes; dia += 1) {
    const peso = pesoDiaProyeccion({
      anio: params.anio,
      mes: params.mes,
      dia,
      feriados: params.feriados,
      pesosPorDiaSemana: params.pesosPorDiaSemana,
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
