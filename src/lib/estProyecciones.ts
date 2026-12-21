import {
  diaSemanaProyeccion,
  isoDiaProyeccion,
  mapaFeriadosProyeccion,
  pesosDiaSemanaDesdeHistoria,
  pesosDiasMesProyeccion,
  type FeriadoProyeccion,
} from "@/lib/estProyeccionCalendario";
import type { EstVtasVentaItem } from "@/lib/estVtasTypes";

/** Años que se pueden simular, desde el año calendario inclusive. */
export const ANIOS_PROYECCION_ADELANTE = 3;

/**
 * Primer mes con ventas usables para proyectar.
 * Octubre 2026 arranca el 26: ese mes no entra. Noviembre 2026 es el primero completo.
 */
export const MES_DATOS_VALIDOS_PROYECCION = { anio: 2026, mes: 11 } as const;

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
 * Base de la proyección: el mes en curso hasta el día de hoy
 * y los dos meses anteriores completos, solo si ese mes tiene datos válidos.
 * En diciembre 2026: diciembre (hasta hoy) y noviembre. Octubre no entra.
 * Desde enero 2027 vuelven a entrar los dos meses anteriores.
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
  ].filter((tramo) => mesDatoValidoProyeccion(tramo.anio, tramo.mes));
}

/**
 * Meses equivalentes de la base. Cada mes cerrado vale 1.
 * El mes en curso vale la fracción de días ya transcurridos.
 * Un mes anterior a noviembre 2026 no suma.
 */
export function mesesEquivalentesBaseProyeccion(hoy: HoyProyeccion): number {
  let equivalentes = 0;
  for (const tramo of tramosBaseProyeccion(hoy)) {
    const diasMes = diasDelMesProyeccion(tramo.anio, tramo.mes);
    if (!(diasMes > 0)) continue;
    equivalentes += tramo.diaHasta / diasMes;
  }
  return equivalentes;
}

function diaAnteriorProyeccion(hoy: HoyProyeccion): HoyProyeccion {
  if (hoy.dia > 1) return { anio: hoy.anio, mes: hoy.mes, dia: hoy.dia - 1 };
  const previo = retrocederMes(hoy.mes, hoy.anio, 1);
  return {
    anio: previo.anio,
    mes: previo.mes,
    dia: diasDelMesProyeccion(previo.anio, previo.mes),
  };
}

function compararFechaProyeccion(a: HoyProyeccion, b: HoyProyeccion): number {
  if (a.anio !== b.anio) return a.anio - b.anio;
  if (a.mes !== b.mes) return a.mes - b.mes;
  return a.dia - b.dia;
}

/**
 * Días abiertos desde noviembre 2026 hasta ayer.
 * Domingo, feriado cerrado y feriado a medio día no entran.
 * Un día abierto sin venta cuenta como 0.
 */
export function diasAbiertosHistoriaProyeccion(params: {
  ventas: readonly EstVtasVentaItem[];
  hoy: HoyProyeccion;
  feriados: ReadonlyMap<string, "medio_dia" | "cerrado">;
}): { diaSemana: number; unidades: number }[] {
  const hasta = diaAnteriorProyeccion(params.hoy);
  const inicio: HoyProyeccion = {
    anio: MES_DATOS_VALIDOS_PROYECCION.anio,
    mes: MES_DATOS_VALIDOS_PROYECCION.mes,
    dia: 1,
  };
  let cursor: HoyProyeccion = inicio;
  if (compararFechaProyeccion(hasta, inicio) < 0) return [];

  const unidadesPorDia = new Map<string, number>();
  for (const venta of params.ventas) {
    if (!mesDatoValidoProyeccion(venta.anio, venta.mes)) continue;
    const fecha = { anio: venta.anio, mes: venta.mes, dia: venta.dia };
    if (compararFechaProyeccion(fecha, hasta) > 0) continue;
    const iso = isoDiaProyeccion(venta.anio, venta.mes, venta.dia);
    unidadesPorDia.set(iso, (unidadesPorDia.get(iso) ?? 0) + venta.vtasEnUn);
  }

  const out: { diaSemana: number; unidades: number }[] = [];
  while (compararFechaProyeccion(cursor, hasta) <= 0) {
    const iso = isoDiaProyeccion(cursor.anio, cursor.mes, cursor.dia);
    const diaSemana = diaSemanaProyeccion(cursor.anio, cursor.mes, cursor.dia);
    const feriado = params.feriados.get(iso);
    if (diaSemana !== 7 && feriado == null) {
      out.push({
        diaSemana,
        unidades: unidadesPorDia.get(iso) ?? 0,
      });
    }
    const diasMes = diasDelMesProyeccion(cursor.anio, cursor.mes);
    if (cursor.dia < diasMes) {
      cursor = { ...cursor, dia: cursor.dia + 1 };
    } else {
      const siguiente = avanzarMes(cursor.mes, cursor.anio);
      cursor = { anio: siguiente.anio, mes: siguiente.mes, dia: 1 };
    }
  }
  return out;
}

function compararMesAnio(
  a: { mes: number; anio: number },
  b: { mes: number; anio: number }
): number {
  if (a.anio !== b.anio) return a.anio - b.anio;
  return a.mes - b.mes;
}

/** El mes entra en la base, en el año anterior y en el crecimiento solo desde noviembre 2026. */
export function mesDatoValidoProyeccion(anio: number, mes: number): boolean {
  return compararMesAnio({ anio, mes }, MES_DATOS_VALIDOS_PROYECCION) >= 0;
}

/**
 * Meses del gráfico de tiempo.
 * Arranca en enero del año en curso, o antes si la base de dos meses cae en el año anterior.
 * No arranca antes de noviembre 2026: los meses previos no tienen datos válidos.
 * Termina en el último mes elegido para proyectar.
 * Puede cruzar de un año al otro: no queda atado a enero–diciembre.
 */
export function mesesEjeProyeccion(
  hoy: HoyProyeccion,
  destinos: readonly { mes: number; anio: number }[]
): { mes: number; anio: number }[] {
  const baseDesde = retrocederMes(hoy.mes, hoy.anio, 2);
  const eneroCurso = { mes: 1, anio: hoy.anio };
  let inicio = compararMesAnio(baseDesde, eneroCurso) < 0 ? baseDesde : eneroCurso;
  if (compararMesAnio(inicio, MES_DATOS_VALIDOS_PROYECCION) < 0) {
    inicio = { mes: MES_DATOS_VALIDOS_PROYECCION.mes, anio: MES_DATOS_VALIDOS_PROYECCION.anio };
  }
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
 * Unidades de la base (mes en curso hasta hoy + meses anteriores válidos)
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
    if (!(promedioMensual > 0)) continue;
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

type UnidadesMesProyeccion = {
  sucursalId: string;
  codTienda: string;
  unidades: number;
};

function claveTasaProyeccion(sucursalId: string, codTienda: string): string {
  return `${sucursalId}|${codTienda}`;
}

function diaHastaMesProyeccion(
  anio: number,
  mes: number,
  hoy: HoyProyeccion
): number {
  const diasMes = diasDelMesProyeccion(anio, mes);
  if (anio === hoy.anio && mes === hoy.mes) {
    return Math.min(Math.max(Math.trunc(hoy.dia), 1), diasMes);
  }
  return diasMes;
}

function mesTieneVentasProyeccion(
  ventas: readonly EstVtasVentaItem[],
  anio: number,
  mes: number,
  diaHasta: number
): boolean {
  if (!mesDatoValidoProyeccion(anio, mes)) return false;
  return ventas.some(
    (venta) =>
      venta.anio === anio &&
      venta.mes === mes &&
      venta.dia >= 1 &&
      venta.dia <= diaHasta
  );
}

function sumarUnidadesMesProyeccion(
  ventas: readonly EstVtasVentaItem[],
  anio: number,
  mes: number,
  diaHasta: number
): Map<string, UnidadesMesProyeccion> {
  const out = new Map<string, UnidadesMesProyeccion>();
  if (!mesDatoValidoProyeccion(anio, mes)) return out;
  for (const venta of ventas) {
    if (venta.anio !== anio || venta.mes !== mes) continue;
    if (venta.dia < 1 || venta.dia > diaHasta) continue;
    const key = claveTasaProyeccion(venta.sucursalId, venta.codTienda);
    const prev = out.get(key);
    if (prev) prev.unidades += venta.vtasEnUn;
    else {
      out.set(key, {
        sucursalId: venta.sucursalId,
        codTienda: venta.codTienda,
        unidades: venta.vtasEnUn,
      });
    }
  }
  return out;
}

/**
 * Meses cuyo total hace falta para proyectar.
 * Incluye el mes en curso si está elegido, y todos los meses posteriores
 * hasta el último destino, aunque alguno no esté elegido: el mes siguiente
 * usa el crecimiento del mes anterior.
 */
function mesesCadenaProyeccion(
  hoy: HoyProyeccion,
  destinos: readonly { mes: number; anio: number }[]
): { mes: number; anio: number }[] {
  let fin = { mes: hoy.mes, anio: hoy.anio };
  for (const destino of destinos) {
    if (compararMesAnio(destino, fin) > 0) {
      fin = { mes: destino.mes, anio: destino.anio };
    }
  }
  const out: { mes: number; anio: number }[] = [];
  if (destinos.some((destino) => destino.mes === hoy.mes && destino.anio === hoy.anio)) {
    out.push({ mes: hoy.mes, anio: hoy.anio });
  }
  let cursor = avanzarMes(hoy.mes, hoy.anio);
  while (compararMesAnio(cursor, fin) <= 0) {
    out.push(cursor);
    cursor = avanzarMes(cursor.mes, cursor.anio);
  }
  return out;
}

/**
 * Unidades del mes anterior al destino, para medir el crecimiento.
 * Si ese mes es el actual, solo entran los días hasta hoy.
 * Si ese mes todavía no ocurrió, usa el total ya proyectado.
 */
function unidadesMesAnteriorProyeccion(params: {
  ventas: readonly EstVtasVentaItem[];
  hoy: HoyProyeccion;
  anterior: { mes: number; anio: number };
  proyectado: ReadonlyMap<string, number>;
}): { unidades: Map<string, number>; hayDato: boolean; diaHastaAnioPrevio: number } {
  const { ventas, hoy, anterior, proyectado } = params;
  const previo = compararMesAnio(anterior, hoy) < 0;
  const actual = anterior.anio === hoy.anio && anterior.mes === hoy.mes;
  if (previo || actual) {
    const diaHasta = diaHastaMesProyeccion(anterior.anio, anterior.mes, hoy);
    if (!mesDatoValidoProyeccion(anterior.anio, anterior.mes)) {
      return {
        unidades: new Map(),
        hayDato: false,
        diaHastaAnioPrevio: diaHasta,
      };
    }
    const sumas = sumarUnidadesMesProyeccion(ventas, anterior.anio, anterior.mes, diaHasta);
    const unidades = new Map<string, number>();
    for (const [key, fila] of sumas) unidades.set(key, fila.unidades);
    return {
      unidades,
      hayDato: mesTieneVentasProyeccion(ventas, anterior.anio, anterior.mes, diaHasta),
      diaHastaAnioPrevio: diaHasta,
    };
  }
  return {
    unidades: new Map(proyectado),
    hayDato: proyectado.size > 0,
    diaHastaAnioPrevio: diasDelMesProyeccion(anterior.anio - 1, anterior.mes),
  };
}

/**
 * Proyección de un producto en un mes.
 * Mismo mes del año anterior × (1 + crecimiento del mes previo).
 * El crecimiento solo entra si los dos meses previos son mayores que cero.
 * Si hay venta el mismo mes del año anterior y no se puede medir el crecimiento,
 * queda esa venta del año anterior. Si tampoco hay esa venta, queda el promedio.
 */
function unidadesProyectadasMes(params: {
  baseAnterior: number | undefined;
  hayBase: boolean;
  previoActual: number | undefined;
  previoAnterior: number | undefined;
  hayCrecimiento: boolean;
  promedio: number | undefined;
}): number | null {
  const promedio = params.promedio;
  const respaldo =
    promedio != null && Number.isFinite(promedio) && promedio > 0 ? promedio : null;
  const base = params.baseAnterior;
  const hayBaseProducto =
    params.hayBase && base != null && Number.isFinite(base) && base > 0;
  if (!hayBaseProducto) return respaldo;

  const previoAnterior = params.previoAnterior;
  const previoActual = params.previoActual;
  const puedeMedirCrecimiento =
    params.hayCrecimiento &&
    previoAnterior != null &&
    previoAnterior > 0 &&
    previoActual != null &&
    previoActual > 0;
  if (!puedeMedirCrecimiento) return base;

  const crecimiento = previoActual / previoAnterior - 1;
  const proyectado = base * (1 + crecimiento);
  if (!Number.isFinite(proyectado) || !(proyectado > 0)) return respaldo;
  return proyectado;
}

/**
 * Cada mes destino se proyecta con el mismo mes del año anterior
 * y el crecimiento del mes previo. Un mes anterior a noviembre 2026 no entra.
 * Si hay venta el año anterior y no se puede medir el crecimiento, queda esa venta.
 * Si falta el año anterior, recibe el promedio de la base.
 * Dentro del mes, el total se reparte por el peso histórico de cada día de semana.
 * Domingo y feriado cerrado pesan 0. Un feriado a medio día pesa la mitad.
 * Pedido a Fábrica no usa esta cuenta: sigue con `promediosMensualesProyeccion`.
 */
export function proyectarVentasEst(params: {
  ventas: readonly EstVtasVentaItem[];
  hoy: HoyProyeccion;
  destinos: readonly { mes: number; anio: number }[];
  feriados?: readonly Pick<FeriadoProyeccion, "fechaIso" | "apertura">[];
}): EstVtasVentaItem[] {
  if (params.destinos.length === 0) return [];
  const promedios = promediosMensualesProyeccion(params.ventas, params.hoy);
  const promedioPorClave = new Map(
    promedios.map((fila) => [
      claveTasaProyeccion(fila.sucursalId, fila.codTienda),
      fila,
    ])
  );

  const destinos = new Set(
    params.destinos.map((destino) => claveMesAnioProyeccion(destino.anio, destino.mes))
  );
  const feriados = mapaFeriadosProyeccion(params.feriados ?? []);
  const pesosPorDiaSemana = pesosDiaSemanaDesdeHistoria(
    diasAbiertosHistoriaProyeccion({
      ventas: params.ventas,
      hoy: params.hoy,
      feriados,
    })
  );
  const proyectadoPorMes = new Map<number, Map<string, number>>();
  const out: EstVtasVentaItem[] = [];

  for (const mesDestino of mesesCadenaProyeccion(params.hoy, params.destinos)) {
    const diasMes = diasDelMesProyeccion(mesDestino.anio, mesDestino.mes);
    if (diasMes <= 0) continue;
    const calendario = pesosDiasMesProyeccion({
      anio: mesDestino.anio,
      mes: mesDestino.mes,
      diasMes,
      feriados,
      pesosPorDiaSemana,
    });

    const mismoMesAnterior = { mes: mesDestino.mes, anio: mesDestino.anio - 1 };
    const diaHastaBase = diasDelMesProyeccion(mismoMesAnterior.anio, mismoMesAnterior.mes);
    const hayBase = mesTieneVentasProyeccion(
      params.ventas,
      mismoMesAnterior.anio,
      mismoMesAnterior.mes,
      diaHastaBase
    );
    const basePorClave = sumarUnidadesMesProyeccion(
      params.ventas,
      mismoMesAnterior.anio,
      mismoMesAnterior.mes,
      diaHastaBase
    );

    const anterior = retrocederMes(mesDestino.mes, mesDestino.anio, 1);
    const claveAnterior = claveMesAnioProyeccion(anterior.anio, anterior.mes);
    const previo = unidadesMesAnteriorProyeccion({
      ventas: params.ventas,
      hoy: params.hoy,
      anterior,
      proyectado: proyectadoPorMes.get(claveAnterior) ?? new Map(),
    });
    const previoAnteriorPorClave = sumarUnidadesMesProyeccion(
      params.ventas,
      anterior.anio - 1,
      anterior.mes,
      previo.diaHastaAnioPrevio
    );
    const hayCrecimiento =
      previo.hayDato &&
      mesTieneVentasProyeccion(
        params.ventas,
        anterior.anio - 1,
        anterior.mes,
        previo.diaHastaAnioPrevio
      );

    const claves = new Set<string>([
      ...promedioPorClave.keys(),
      ...basePorClave.keys(),
    ]);
    const totales = new Map<string, number>();
    for (const key of claves) {
      const base = basePorClave.get(key);
      const promedio = promedioPorClave.get(key);
      const unidades = unidadesProyectadasMes({
        baseAnterior: base?.unidades,
        hayBase,
        previoActual: previo.unidades.get(key),
        previoAnterior: previoAnteriorPorClave.get(key)?.unidades,
        hayCrecimiento,
        promedio: promedio?.promedioMensual,
      });
      if (unidades == null || unidades === 0) continue;
      totales.set(key, unidades);
    }
    proyectadoPorMes.set(claveMesAnioProyeccion(mesDestino.anio, mesDestino.mes), totales);

    if (!destinos.has(claveMesAnioProyeccion(mesDestino.anio, mesDestino.mes))) continue;

    for (const [key, unidades] of totales) {
      const base = basePorClave.get(key);
      const promedio = promedioPorClave.get(key);
      const sucursalId = base?.sucursalId ?? promedio?.sucursalId;
      const codTienda = base?.codTienda ?? promedio?.codTienda;
      if (!sucursalId || !codTienda) continue;
      if (!(calendario.suma > 0)) continue;
      for (const diaCal of calendario.dias) {
        if (!(diaCal.peso > 0)) continue;
        const vtasEnUn = (unidades * diaCal.peso) / calendario.suma;
        if (vtasEnUn === 0) continue;
        out.push({
          sucursalId,
          codTienda,
          anio: mesDestino.anio,
          mes: mesDestino.mes,
          dia: diaCal.dia,
          diaSemana: diaCal.diaSemana,
          vtasEnUn,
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
