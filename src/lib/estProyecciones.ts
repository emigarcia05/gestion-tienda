/** Cuántos meses cerrados, anteriores al mes calendario, alimentan la proyección. */
export const BASES_DATOS_PROYECCION = [
  { id: "1", meses: 1, etiqueta: "ULT. MES" },
  { id: "2", meses: 2, etiqueta: "ULT. 2 MESES" },
  { id: "3", meses: 3, etiqueta: "ULT. 3 MESES" },
] as const;

export type BaseDatosProyeccionId = (typeof BASES_DATOS_PROYECCION)[number]["id"];

/** Años que se pueden simular, desde el año calendario inclusive. */
export const ANIOS_PROYECCION_ADELANTE = 3;

export function esBaseDatosProyeccion(valor: string): valor is BaseDatosProyeccionId {
  return BASES_DATOS_PROYECCION.some((base) => base.id === valor);
}

export function mesesDeBaseProyeccion(id: BaseDatosProyeccionId): 1 | 2 | 3 {
  const base = BASES_DATOS_PROYECCION.find((item) => item.id === id);
  return base?.meses ?? 1;
}

/**
 * Meses cerrados inmediatamente anteriores a `hoy`, del más reciente al más viejo.
 * En diciembre de 2026, ULT. MES es noviembre de 2026.
 */
export function periodosBaseProyeccion(
  meses: 1 | 2 | 3,
  hoy: { mes: number; anio: number }
): { mes: number; anio: number }[] {
  const out: { mes: number; anio: number }[] = [];
  let mes = hoy.mes;
  let anio = hoy.anio;
  for (let i = 0; i < meses; i += 1) {
    mes -= 1;
    if (mes < 1) {
      mes = 12;
      anio -= 1;
    }
    out.push({ mes, anio });
  }
  return out;
}

export function aniosSimulablesProyeccion(anioActual: number): number[] {
  return Array.from({ length: ANIOS_PROYECCION_ADELANTE + 1 }, (_, i) => anioActual + i);
}

/**
 * Un mes del filtro solo entra si no arma un par anterior al mes calendario.
 * Con el año actual elegido, enero no se puede simular en diciembre.
 * Con solo años futuros, entran los doce meses.
 */
export function mesSimulableProyeccion(
  mes: number,
  anios: readonly number[],
  hoy: { mes: number; anio: number }
): boolean {
  if (anios.length > 0 && anios.every((anio) => anio > hoy.anio)) return true;
  return mes >= hoy.mes;
}

export function mesesSimulablesProyeccion(
  meses: readonly number[],
  anios: readonly number[],
  hoy: { mes: number; anio: number }
): number[] {
  const validos = meses.filter((mes) => mesSimulableProyeccion(mes, anios, hoy));
  if (validos.length > 0) return validos;
  if (anios.length > 0 && anios.every((anio) => anio > hoy.anio)) return [1];
  return [hoy.mes];
}
