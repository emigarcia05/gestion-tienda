import type { EstVtasVentaItem } from "@/lib/estVtasTypes";

/** Años que se pueden simular, desde el año calendario inclusive. */
export const ANIOS_PROYECCION_ADELANTE = 3;

export type HoyProyeccion = { mes: number; anio: number; dia: number };

/** La venta es histórica si su día es hoy o anterior. */
export function ventaHastaHoyProyeccion(
  venta: { anio: number; mes: number; dia: number },
  hoy: HoyProyeccion
): boolean {
  if (venta.anio !== hoy.anio) return venta.anio < hoy.anio;
  if (venta.mes !== hoy.mes) return venta.mes < hoy.mes;
  return venta.dia <= hoy.dia;
}

export type TramoBaseProyeccion = { mes: number; anio: number; diaHasta: number };

/** Días del mes civil. Febrero usa 28 o 29. */
export function diasDelMesProyeccion(anio: number, mes: number): number {
  return new Date(Date.UTC(anio, mes, 0)).getUTCDate();
}

function avanzarMes(mes: number, anio: number): { mes: number; anio: number } {
  if (mes >= 12) return { mes: 1, anio: anio + 1 };
  return { mes: mes + 1, anio };
}

function retrocederMes(mes: number, anio: number, pasos: number): { mes: number; anio: number } {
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

/**
 * Base fija de la proyección: el mes en curso hasta el día de hoy
 * y los dos meses anteriores completos.
 * En diciembre, son diciembre (hasta hoy), noviembre y octubre.
 */
export function tramosBaseProyeccion(hoy: HoyProyeccion): TramoBaseProyeccion[] {
  const diasCurso = diasDelMesProyeccion(hoy.anio, hoy.mes);
  const dia = Math.min(Math.max(Math.trunc(hoy.dia), 1), diasCurso);
  const uno = retrocederMes(hoy.mes, hoy.anio, 1);
  const dos = retrocederMes(hoy.mes, hoy.anio, 2);
  return [
    { mes: hoy.mes, anio: hoy.anio, diaHasta: dia },
    { mes: uno.mes, anio: uno.anio, diaHasta: diasDelMesProyeccion(uno.anio, uno.mes) },
    { mes: dos.mes, anio: dos.anio, diaHasta: diasDelMesProyeccion(dos.anio, dos.mes) },
  ];
}

/**
 * Meses equivalentes de la base. Los dos meses cerrados valen 1 cada uno.
 * El mes en curso vale la fracción de días ya transcurridos.
 */
export function mesesEquivalentesBaseProyeccion(hoy: HoyProyeccion): number {
  const curso = tramosBaseProyeccion(hoy)[0];
  if (!curso) return 2;
  return 2 + curso.diaHasta / diasDelMesProyeccion(curso.anio, curso.mes);
}

function compararMesAnio(
  a: { mes: number; anio: number },
  b: { mes: number; anio: number }
): number {
  if (a.anio !== b.anio) return a.anio - b.anio;
  return a.mes - b.mes;
}

/**
 * Meses del gráfico de tiempo.
 * Arranca en enero del año en curso, o antes si la base de dos meses cae en el año anterior.
 * Termina en el último mes elegido para proyectar.
 * Puede cruzar de un año al otro: no queda atado a enero–diciembre.
 */
export function mesesEjeProyeccion(
  hoy: HoyProyeccion,
  destinos: readonly { mes: number; anio: number }[]
): { mes: number; anio: number }[] {
  const baseDesde = retrocederMes(hoy.mes, hoy.anio, 2);
  const eneroCurso = { mes: 1, anio: hoy.anio };
  const inicio = compararMesAnio(baseDesde, eneroCurso) < 0 ? baseDesde : eneroCurso;
  let fin = { mes: hoy.mes, anio: hoy.anio };
  for (const destino of destinos) {
    if (compararMesAnio(destino, fin) > 0) fin = { mes: destino.mes, anio: destino.anio };
  }
  const out: { mes: number; anio: number }[] = [];
  let cursor = inicio;
  while (compararMesAnio(cursor, fin) <= 0) {
    out.push(cursor);
    cursor = avanzarMes(cursor.mes, cursor.anio);
  }
  return out;
}

export function claveMesAnioProyeccion(anio: number, mes: number): number {
  return anio * 12 + mes;
}

/** Pares año × mes elegidos que no son anteriores al mes calendario. */
export function destinosProyeccion(
  anios: readonly number[],
  meses: readonly number[],
  hoy: { mes: number; anio: number }
): { mes: number; anio: number }[] {
  const out: { mes: number; anio: number }[] = [];
  for (const anio of anios) {
    for (const mes of meses) {
      if (anio > hoy.anio || (anio === hoy.anio && mes >= hoy.mes)) {
        out.push({ mes, anio });
      }
    }
  }
  return out;
}

function ventaEnBase(venta: EstVtasVentaItem, tramos: readonly TramoBaseProyeccion[]): boolean {
  return tramos.some(
    (tramo) =>
      tramo.anio === venta.anio &&
      tramo.mes === venta.mes &&
      venta.dia >= 1 &&
      venta.dia <= tramo.diaHasta
  );
}

export type PromedioMensualProyeccion = {
  sucursalId: string;
  codTienda: string;
  promedioMensual: number;
};

/**
 * Único cálculo del promedio mensual de Proyecciones.
 * Unidades de la base (mes en curso hasta hoy + dos meses completos)
 * divididas por los meses equivalentes. Pedido a Fábrica usa este mismo promedio.
 */
export function promediosMensualesProyeccion(
  ventas: readonly EstVtasVentaItem[],
  hoy: HoyProyeccion
): PromedioMensualProyeccion[] {
  const tramos = tramosBaseProyeccion(hoy);
  const mesesEquivalentes = mesesEquivalentesBaseProyeccion(hoy);
  if (!(mesesEquivalentes > 0)) return [];

  const tasas = new Map<string, { sucursalId: string; codTienda: string; unidades: number }>();
  for (const venta of ventas) {
    if (!ventaEnBase(venta, tramos)) continue;
    const key = `${venta.sucursalId}|${venta.codTienda}`;
    const prev = tasas.get(key);
    if (prev) prev.unidades += venta.vtasEnUn;
    else {
      tasas.set(key, {
        sucursalId: venta.sucursalId,
        codTienda: venta.codTienda,
        unidades: venta.vtasEnUn,
      });
    }
  }

  const out: PromedioMensualProyeccion[] = [];
  for (const tasa of tasas.values()) {
    const promedioMensual = tasa.unidades / mesesEquivalentes;
    if (promedioMensual === 0) continue;
    out.push({
      sucursalId: tasa.sucursalId,
      codTienda: tasa.codTienda,
      promedioMensual,
    });
  }
  return out;
}

/**
 * Promedio diario de un mes: el promedio mensual repartido en cada día del calendario.
 * Pedido a Fábrica usa el mes en curso como referencia.
 */
export function promedioDiarioProyeccion(
  promedioMensual: number,
  anio: number,
  mes: number
): number {
  const diasMes = diasDelMesProyeccion(anio, mes);
  if (!(diasMes > 0) || !Number.isFinite(promedioMensual)) return 0;
  return promedioMensual / diasMes;
}

/**
 * Cada mes destino recibe el promedio mensual de la base.
 * El mes en curso entra solo por los días ya transcurridos.
 * Dentro del mes, ese promedio se reparte parejo en cada día.
 */
export function proyectarVentasEst(params: {
  ventas: readonly EstVtasVentaItem[];
  hoy: HoyProyeccion;
  destinos: readonly { mes: number; anio: number }[];
}): EstVtasVentaItem[] {
  if (params.destinos.length === 0) return [];
  const promedios = promediosMensualesProyeccion(params.ventas, params.hoy);
  if (promedios.length === 0) return [];

  const out: EstVtasVentaItem[] = [];
  for (const destino of params.destinos) {
    const diasMes = diasDelMesProyeccion(destino.anio, destino.mes);
    if (diasMes <= 0) continue;
    for (const tasa of promedios) {
      const porDia = promedioDiarioProyeccion(
        tasa.promedioMensual,
        destino.anio,
        destino.mes
      );
      if (porDia === 0) continue;
      for (let dia = 1; dia <= diasMes; dia += 1) {
        const dow = new Date(Date.UTC(destino.anio, destino.mes - 1, dia)).getUTCDay();
        out.push({
          sucursalId: tasa.sucursalId,
          codTienda: tasa.codTienda,
          anio: destino.anio,
          mes: destino.mes,
          dia,
          diaSemana: dow === 0 ? 7 : dow,
          vtasEnUn: porDia,
        });
      }
    }
  }
  return out;
}

export function aniosSimulablesProyeccion(anioActual: number): number[] {
  return Array.from({ length: ANIOS_PROYECCION_ADELANTE + 1 }, (_, i) => anioActual + i);
}

/**
 * Un mes del filtro entra si, con algún año elegido, ese año × mes no es anterior al mes calendario.
 * En diciembre de 2026, enero se puede elegir si también está 2027: se proyecta enero 2027.
 * Enero 2026 no se proyecta. Con solo el año actual, los meses previos no aparecen.
 */
export function mesSimulableProyeccion(
  mes: number,
  anios: readonly number[],
  hoy: { mes: number; anio: number }
): boolean {
  if (anios.length === 0) return mes >= hoy.mes;
  return anios.some((anio) => anio > hoy.anio || (anio === hoy.anio && mes >= hoy.mes));
}

export function mesesSimulablesProyeccion(
  meses: readonly number[],
  anios: readonly number[],
  hoy: { mes: number; anio: number }
): number[] {
  const validos = meses.filter((mes) => mesSimulableProyeccion(mes, anios, hoy));
  if (validos.length > 0) return validos;
  if (anios.some((anio) => anio > hoy.anio)) return [1];
  return [hoy.mes];
}
