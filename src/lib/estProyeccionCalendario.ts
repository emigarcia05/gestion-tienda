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

/** Número de semana del día dentro del mes: 1 = primera vez que aparece ese día de semana. */
export function semanaDelDiaMesProyeccion(anio: number, mes: number, dia: number): number {
  const objetivo = diaSemanaProyeccion(anio, mes, dia);
  let semana = 0;
  for (let cursor = 1; cursor <= dia; cursor += 1) {
    if (diaSemanaProyeccion(anio, mes, cursor) === objetivo) semana += 1;
  }
  return semana;
}

/** Días del mes civil. Febrero usa 28 o 29. */
export function diasDelMesProyeccion(anio: number, mes: number): number {
  return new Date(Date.UTC(anio, mes, 0)).getUTCDate();
}

/** Día del mes de la semana pedida. Si esa semana no existe, devuelve null. */
export function diaDeSemanaEnMesProyeccion(
  anio: number,
  mes: number,
  diaSemana: number,
  semana: number
): number | null {
  let n = 0;
  const diasMes = diasDelMesProyeccion(anio, mes);
  for (let dia = 1; dia <= diasMes; dia += 1) {
    if (diaSemanaProyeccion(anio, mes, dia) !== diaSemana) continue;
    n += 1;
    if (n === semana) return dia;
  }
  return null;
}

export function retrocederMesCalendario(
  mes: number,
  anio: number,
  pasos: number
): { mes: number; anio: number } {
  let mesCursor = mes;
  let anioCursor = anio;
  for (let i = 0; i < pasos; i += 1) {
    mesCursor -= 1;
    if (mesCursor < 1) {
      mesCursor = 12;
      anioCursor -= 1;
    }
  }
  return { mes: mesCursor, anio: anioCursor };
}

function fechaSemanaEnMes(params: {
  anio: number;
  mes: number;
  diaSemana: number;
  semana: number;
}): { anio: number; mes: number; dia: number } | null {
  const diaExacto = diaDeSemanaEnMesProyeccion(
    params.anio,
    params.mes,
    params.diaSemana,
    params.semana
  );
  if (diaExacto != null) {
    return { anio: params.anio, mes: params.mes, dia: diaExacto };
  }
  if (params.semana !== 5) return null;
  const diaSemana4 = diaDeSemanaEnMesProyeccion(params.anio, params.mes, params.diaSemana, 4);
  if (diaSemana4 == null) return null;
  return { anio: params.anio, mes: params.mes, dia: diaSemana4 };
}

/**
 * Día comparable de la misma semana y el mismo día de semana, en el mes anterior.
 * Si ese día es feriado, busca el mismo día de semana y semana dos meses atrás.
 * Si el mes no tiene semana 5, usa la semana 4.
 */
export function fechaComparacionSemanalProyeccion(params: {
  anio: number;
  mes: number;
  dia: number;
  feriados: ReadonlyMap<string, AperturaFeriadoProyeccion>;
  mesValido: (anio: number, mes: number) => boolean;
}): { anio: number; mes: number; dia: number } | null {
  const diaSemana = diaSemanaProyeccion(params.anio, params.mes, params.dia);
  const semana = semanaDelDiaMesProyeccion(params.anio, params.mes, params.dia);
  const anterior = retrocederMesCalendario(params.mes, params.anio, 1);
  if (!params.mesValido(anterior.anio, anterior.mes)) return null;
  const candidata = fechaSemanaEnMes({
    anio: anterior.anio,
    mes: anterior.mes,
    diaSemana,
    semana,
  });
  if (candidata == null) return null;
  const iso = isoDiaProyeccion(candidata.anio, candidata.mes, candidata.dia);
  if (!params.feriados.has(iso)) return candidata;

  const dosAtras = retrocederMesCalendario(params.mes, params.anio, 2);
  if (!params.mesValido(dosAtras.anio, dosAtras.mes)) return null;
  const alternativa = fechaSemanaEnMes({
    anio: dosAtras.anio,
    mes: dosAtras.mes,
    diaSemana,
    semana,
  });
  if (alternativa == null) return null;
  const isoAlternativa = isoDiaProyeccion(alternativa.anio, alternativa.mes, alternativa.dia);
  if (params.feriados.has(isoAlternativa)) return null;
  return alternativa;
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
 * Peso de un día hábil para el ritmo de unidades y litros.
 * Domingo y feriado cerrado: 0. Sábado y feriado a medio día: 0,5.
 * Lunes a viernes abierto: 1. El feriado pisa el día de semana.
 */
export function pesoDiaHabilProyeccion(params: {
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

/** Suma de pesos hábiles del día 1 al `diaHasta` inclusive. */
export function sumaDiasHabilesMesProyeccion(params: {
  anio: number;
  mes: number;
  diaHasta: number;
  feriados: ReadonlyMap<string, AperturaFeriadoProyeccion>;
}): number {
  const diasMes = diasDelMesProyeccion(params.anio, params.mes);
  const hasta = Math.min(Math.max(Math.trunc(params.diaHasta), 0), diasMes);
  let suma = 0;
  for (let dia = 1; dia <= hasta; dia += 1) {
    suma += pesoDiaHabilProyeccion({
      anio: params.anio,
      mes: params.mes,
      dia,
      feriados: params.feriados,
    });
  }
  return suma;
}

/**
 * Suma de pesos hábiles de los `diasCalendario` días posteriores a `desdeIso`.
 * `desdeIso` no entra. Si `diasCalendario` es 0, la suma es 0.
 */
export function sumaDiasHabilesSiguientesProyeccion(params: {
  desdeIso: string;
  diasCalendario: number;
  feriados: ReadonlyMap<string, AperturaFeriadoProyeccion>;
}): number {
  const dias = Math.max(0, Math.trunc(params.diasCalendario));
  if (dias === 0) return 0;
  const [anio0, mes0, dia0] = params.desdeIso.split("-").map(Number);
  if (![anio0, mes0, dia0].every((n) => Number.isFinite(n))) return 0;
  let anio = anio0 ?? 0;
  let mes = mes0 ?? 1;
  let dia = dia0 ?? 1;
  let suma = 0;
  for (let i = 0; i < dias; i += 1) {
    const diasMes = diasDelMesProyeccion(anio, mes);
    if (dia < diasMes) {
      dia += 1;
    } else {
      dia = 1;
      mes += 1;
      if (mes > 12) {
        mes = 1;
        anio += 1;
      }
    }
    suma += pesoDiaHabilProyeccion({ anio, mes, dia, feriados: params.feriados });
  }
  return suma;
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
