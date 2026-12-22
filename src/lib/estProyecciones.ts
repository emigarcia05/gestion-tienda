import {
  diaSemanaProyeccion,
  fechaComparacionSemanalProyeccion,
  isoDiaProyeccion,
  mapaFeriadosProyeccion,
  pesoDiaHabilProyeccion,
  sumaDiasHabilesMesProyeccion,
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

/** Meses hacia atrás del gráfico de tiempo, sin contar el mes actual. */
export const MESES_EJE_PROYECCION_ATRAS = 6;
/** Meses hacia adelante del gráfico de tiempo, sin contar el mes actual. */
export const MESES_EJE_PROYECCION_ADELANTE = 5;

/**
 * Meses del gráfico de tiempo: siempre 12.
 * El mes actual, 6 meses atrás y 5 meses adelante.
 * En diciembre 2026: junio 2026 a mayo 2027.
 * Puede cruzar de un año al otro. Un mes anterior a noviembre 2026 entra en el eje
 * aunque no tenga datos válidos para proyectar.
 */
export function mesesEjeProyeccion(
  hoy: HoyProyeccion
): { mes: number; anio: number }[] {
  const inicio = retrocederMes(hoy.mes, hoy.anio, MESES_EJE_PROYECCION_ATRAS);
  const out: { mes: number; anio: number }[] = [];
  let cursor = inicio;
  for (let i = 0; i < MESES_EJE_PROYECCION_ATRAS + 1 + MESES_EJE_PROYECCION_ADELANTE; i += 1) {
    out.push(cursor);
    cursor = avanzarMes(cursor.mes, cursor.anio);
  }
  return out;
}

/**
 * Meses que el gráfico de tiempo proyecta: el mes actual y los 5 siguientes.
 * No depende de los filtros MES y AÑO.
 */
export function destinosVentanaEjeProyeccion(
  hoy: HoyProyeccion
): { mes: number; anio: number }[] {
  const out: { mes: number; anio: number }[] = [{ mes: hoy.mes, anio: hoy.anio }];
  let cursor = { mes: hoy.mes, anio: hoy.anio };
  for (let i = 0; i < MESES_EJE_PROYECCION_ADELANTE; i += 1) {
    cursor = avanzarMes(cursor.mes, cursor.anio);
    out.push(cursor);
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
 * Promedio mensual de la base histórica.
 * Unidades de la base (mes en curso hasta hoy + meses anteriores válidos)
 * divididas por los meses equivalentes.
 * La proyección de unidades y Pedido a Fábrica ya no usan este promedio:
 * usan el ritmo por día hábil.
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
 * Queda para cuentas que todavía dividen por días civiles.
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
  const out: { mes: number; anio: number }[] = [{ mes: hoy.mes, anio: hoy.anio }];
  let cursor = avanzarMes(hoy.mes, hoy.anio);
  while (compararMesAnio(cursor, fin) <= 0) {
    out.push(cursor);
    cursor = avanzarMes(cursor.mes, cursor.anio);
  }
  return out;
}

function claveDiaProductoProyeccion(
  sucursalId: string,
  codTienda: string,
  anio: number,
  mes: number,
  dia: number
): string {
  return `${sucursalId}|${codTienda}|${anio}|${mes}|${dia}`;
}

function ultimoMesCompletoProyeccion(hoy: HoyProyeccion): { mes: number; anio: number } {
  return retrocederMes(hoy.mes, hoy.anio, 1);
}

type TotalesMesProyeccion = Map<string, number>;

function sumarTotalesMes(
  destino: TotalesMesProyeccion,
  clave: string,
  valor: number
): void {
  destino.set(clave, (destino.get(clave) ?? 0) + valor);
}

function totalTiendaMes(totales: TotalesMesProyeccion): number {
  let suma = 0;
  for (const valor of totales.values()) suma += valor;
  return suma;
}

/**
 * Crecimiento del ítem: último mes completo contra ese mes del año anterior.
 * Si el ítem no puede medirlo, usa el crecimiento del total de la tienda.
 * Si tampoco se puede medir, el factor es 1.
 */
function factorCrecimientoProyeccion(params: {
  actualItem: number | undefined;
  anteriorItem: number | undefined;
  actualTienda: number;
  anteriorTienda: number;
  hayCrecimiento: boolean;
}): number {
  if (!params.hayCrecimiento) return 1;
  const actualItem = params.actualItem;
  const anteriorItem = params.anteriorItem;
  if (
    actualItem != null &&
    actualItem > 0 &&
    anteriorItem != null &&
    anteriorItem > 0
  ) {
    return actualItem / anteriorItem;
  }
  if (params.actualTienda > 0 && params.anteriorTienda > 0) {
    return params.actualTienda / params.anteriorTienda;
  }
  return 1;
}

function diaHastaMesBaseProyeccion(
  mes: { mes: number; anio: number },
  hoy: HoyProyeccion
): number {
  const diasMes = diasDelMesProyeccion(mes.anio, mes.mes);
  if (mes.anio === hoy.anio && mes.mes === hoy.mes) {
    return Math.min(Math.max(Math.trunc(hoy.dia), 1), diasMes);
  }
  return diasMes;
}

function mesCerradoOHastaHoy(
  mes: { mes: number; anio: number },
  hoy: HoyProyeccion
): boolean {
  if (compararMesAnio(mes, { mes: hoy.mes, anio: hoy.anio }) < 0) return true;
  return mes.anio === hoy.anio && mes.mes === hoy.mes;
}

/**
 * Ritmo por día hábil de un ítem para Pedido a Fábrica.
 * Usa el mes en curso hasta hoy. Si el ítem no vendió, usa el mes anterior.
 * Si tampoco vendió, el ritmo es 0.
 */
export function ritmosDiariosHabilesProyeccion(params: {
  ventas: readonly EstVtasVentaItem[];
  hoy: HoyProyeccion;
  feriados?: readonly Pick<FeriadoProyeccion, "fechaIso" | "apertura">[];
}): { sucursalId: string; codTienda: string; ritmoDiario: number }[] {
  const feriados = mapaFeriadosProyeccion(params.feriados ?? []);
  const diasCurso = sumaDiasHabilesMesProyeccion({
    anio: params.hoy.anio,
    mes: params.hoy.mes,
    diaHasta: params.hoy.dia,
    feriados,
  });
  const actual = sumarUnidadesMesProyeccion(
    params.ventas,
    params.hoy.anio,
    params.hoy.mes,
    params.hoy.dia
  );
  const previo = retrocederMes(params.hoy.mes, params.hoy.anio, 1);
  const diasPrevio = diasDelMesProyeccion(previo.anio, previo.mes);
  const diasHabilesPrevio = sumaDiasHabilesMesProyeccion({
    anio: previo.anio,
    mes: previo.mes,
    diaHasta: diasPrevio,
    feriados,
  });
  const anterior = sumarUnidadesMesProyeccion(
    params.ventas,
    previo.anio,
    previo.mes,
    diasPrevio
  );
  const claves = new Set<string>([...actual.keys(), ...anterior.keys()]);
  const out: { sucursalId: string; codTienda: string; ritmoDiario: number }[] = [];
  for (const key of claves) {
    const fila = actual.get(key) ?? anterior.get(key);
    if (!fila) continue;
    const unidadesActual = actual.get(key)?.unidades ?? 0;
    let ritmo = 0;
    if (unidadesActual > 0 && diasCurso > 0) {
      ritmo = unidadesActual / diasCurso;
    } else {
      const unidadesPrevio = anterior.get(key)?.unidades ?? 0;
      if (unidadesPrevio > 0 && diasHabilesPrevio > 0) {
        ritmo = unidadesPrevio / diasHabilesPrevio;
      }
    }
    if (!(ritmo > 0) || !Number.isFinite(ritmo)) continue;
    out.push({
      sucursalId: fila.sucursalId,
      codTienda: fila.codTienda,
      ritmoDiario: ritmo,
    });
  }
  return out;
}

type BaseRitmoItem = {
  cantidad: number;
  diasHabiles: number;
  aplicarCrecimiento: boolean;
};

function baseRitmoItem(params: {
  cantidadAnioAnterior: number | undefined;
  hayAnioAnterior: boolean;
  diasHabilesAnioAnterior: number;
  cantidadMesPrevio: number | undefined;
  diasHabilesMesPrevio: number;
}): BaseRitmoItem | null {
  if (
    params.hayAnioAnterior &&
    params.cantidadAnioAnterior != null &&
    params.cantidadAnioAnterior > 0 &&
    params.diasHabilesAnioAnterior > 0
  ) {
    return {
      cantidad: params.cantidadAnioAnterior,
      diasHabiles: params.diasHabilesAnioAnterior,
      aplicarCrecimiento: true,
    };
  }
  if (
    params.cantidadMesPrevio != null &&
    params.cantidadMesPrevio > 0 &&
    params.diasHabilesMesPrevio > 0
  ) {
    return {
      cantidad: params.cantidadMesPrevio,
      diasHabiles: params.diasHabilesMesPrevio,
      aplicarCrecimiento: false,
    };
  }
  return null;
}

/**
 * Unidades y litros: cantidad del mes base dividida por sus días hábiles.
 * Si existe el mismo mes del año anterior, esa cantidad se ajusta con el
 * crecimiento del ítem en el último mes completo. Si no, la base es el mes
 * anterior. Si ese mes anterior no cerró, usa lo vendido hasta hoy.
 * Los días que faltan del mes en curso usan el ritmo de ese mes hasta hoy.
 * Si el ítem no vendió en ninguna base, proyecta 0.
 * Domingo y feriado cerrado pesan 0. Sábado y feriado a medio día pesan 0,5.
 */
export function proyectarVentasEst(params: {
  ventas: readonly EstVtasVentaItem[];
  hoy: HoyProyeccion;
  destinos: readonly { mes: number; anio: number }[];
  feriados?: readonly Pick<FeriadoProyeccion, "fechaIso" | "apertura">[];
}): EstVtasVentaItem[] {
  if (params.destinos.length === 0) return [];
  const destinos = new Set(
    params.destinos.map((destino) => claveMesAnioProyeccion(destino.anio, destino.mes))
  );
  const feriados = mapaFeriadosProyeccion(params.feriados ?? []);

  const clavesProducto = new Map<string, { sucursalId: string; codTienda: string }>();
  for (const venta of params.ventas) {
    if (!mesDatoValidoProyeccion(venta.anio, venta.mes)) continue;
    const key = claveTasaProyeccion(venta.sucursalId, venta.codTienda);
    clavesProducto.set(key, { sucursalId: venta.sucursalId, codTienda: venta.codTienda });
  }

  const ultimoCompleto = ultimoMesCompletoProyeccion(params.hoy);
  const diasUltimoCompleto = diasDelMesProyeccion(ultimoCompleto.anio, ultimoCompleto.mes);
  const hayCrecimiento =
    mesDatoValidoProyeccion(ultimoCompleto.anio, ultimoCompleto.mes) &&
    mesTieneVentasProyeccion(
      params.ventas,
      ultimoCompleto.anio,
      ultimoCompleto.mes,
      diasUltimoCompleto
    ) &&
    mesTieneVentasProyeccion(
      params.ventas,
      ultimoCompleto.anio - 1,
      ultimoCompleto.mes,
      diasDelMesProyeccion(ultimoCompleto.anio - 1, ultimoCompleto.mes)
    );
  const ultimoActual = sumarUnidadesMesProyeccion(
    params.ventas,
    ultimoCompleto.anio,
    ultimoCompleto.mes,
    diasUltimoCompleto
  );
  const ultimoAnterior = sumarUnidadesMesProyeccion(
    params.ventas,
    ultimoCompleto.anio - 1,
    ultimoCompleto.mes,
    diasDelMesProyeccion(ultimoCompleto.anio - 1, ultimoCompleto.mes)
  );
  const ultimoActualTienda = totalTiendaMes(
    new Map([...ultimoActual].map(([clave, fila]) => [clave, fila.unidades]))
  );
  const ultimoAnteriorTienda = totalTiendaMes(
    new Map([...ultimoAnterior].map(([clave, fila]) => [clave, fila.unidades]))
  );

  const proyectadoPorMes = new Map<number, TotalesMesProyeccion>();
  const out: EstVtasVentaItem[] = [];

  const totalesHistoricos = (
    anio: number,
    mes: number,
    diaHasta: number
  ): TotalesMesProyeccion => {
    const mapa = sumarUnidadesMesProyeccion(params.ventas, anio, mes, diaHasta);
    const outTotales: TotalesMesProyeccion = new Map();
    for (const [clave, fila] of mapa) outTotales.set(clave, fila.unidades);
    return outTotales;
  };

    const totalesMes = (anio: number, mes: number): TotalesMesProyeccion | null => {
    const clave = claveMesAnioProyeccion(anio, mes);
    if (anio === params.hoy.anio && mes === params.hoy.mes) {
      return totalesHistoricos(anio, mes, params.hoy.dia);
    }
    const proyectado = proyectadoPorMes.get(clave);
    if (proyectado) return proyectado;
    if (!mesCerradoOHastaHoy({ anio, mes }, params.hoy)) return null;
    if (!mesDatoValidoProyeccion(anio, mes)) return null;
    return totalesHistoricos(anio, mes, diaHastaMesBaseProyeccion({ anio, mes }, params.hoy));
  };

  for (const mesDestino of mesesCadenaProyeccion(params.hoy, params.destinos)) {
    const diasMes = diasDelMesProyeccion(mesDestino.anio, mesDestino.mes);
    if (diasMes <= 0) continue;
    const emitir = destinos.has(claveMesAnioProyeccion(mesDestino.anio, mesDestino.mes));
    const esMesCurso =
      mesDestino.anio === params.hoy.anio && mesDestino.mes === params.hoy.mes;
    const mismoAnioAnterior = { mes: mesDestino.mes, anio: mesDestino.anio - 1 };
    const hayAnioAnterior =
      !esMesCurso &&
      mesTieneVentasProyeccion(
        params.ventas,
        mismoAnioAnterior.anio,
        mismoAnioAnterior.mes,
        diasDelMesProyeccion(mismoAnioAnterior.anio, mismoAnioAnterior.mes)
      );
    const totalesAnioAnterior = hayAnioAnterior
      ? totalesHistoricos(
          mismoAnioAnterior.anio,
          mismoAnioAnterior.mes,
          diasDelMesProyeccion(mismoAnioAnterior.anio, mismoAnioAnterior.mes)
        )
      : new Map<string, number>();
    const diasHabilesAnioAnterior = hayAnioAnterior
      ? sumaDiasHabilesMesProyeccion({
          anio: mismoAnioAnterior.anio,
          mes: mismoAnioAnterior.mes,
          diaHasta: diasDelMesProyeccion(mismoAnioAnterior.anio, mismoAnioAnterior.mes),
          feriados,
        })
      : 0;

    const mesPrevio = retrocederMes(mesDestino.mes, mesDestino.anio, 1);
    const totalesPrevio = esMesCurso
      ? totalesHistoricos(params.hoy.anio, params.hoy.mes, params.hoy.dia)
      : (totalesMes(mesPrevio.anio, mesPrevio.mes) ?? new Map<string, number>());
    const diaHastaPrevio = esMesCurso
      ? params.hoy.dia
      : diaHastaMesBaseProyeccion(mesPrevio, params.hoy);
    const mesParaDiasPrevio = esMesCurso
      ? { anio: params.hoy.anio, mes: params.hoy.mes }
      : mesPrevio;
    const diasHabilesPrevio = sumaDiasHabilesMesProyeccion({
      anio: mesParaDiasPrevio.anio,
      mes: mesParaDiasPrevio.mes,
      diaHasta: diaHastaPrevio,
      feriados,
    });

    const claves = new Set<string>([
      ...clavesProducto.keys(),
      ...totalesAnioAnterior.keys(),
      ...totalesPrevio.keys(),
    ]);
    const ritmoPorClave = new Map<string, number>();
    for (const key of claves) {
      const base = baseRitmoItem({
        cantidadAnioAnterior: totalesAnioAnterior.get(key),
        hayAnioAnterior,
        diasHabilesAnioAnterior,
        cantidadMesPrevio: totalesPrevio.get(key),
        diasHabilesMesPrevio: diasHabilesPrevio,
      });
      if (base == null) continue;
      const factor = base.aplicarCrecimiento
        ? factorCrecimientoProyeccion({
            actualItem: ultimoActual.get(key)?.unidades,
            anteriorItem: ultimoAnterior.get(key)?.unidades,
            actualTienda: ultimoActualTienda,
            anteriorTienda: ultimoAnteriorTienda,
            hayCrecimiento,
          })
        : 1;
      const ritmo = (base.cantidad / base.diasHabiles) * factor;
      if (!Number.isFinite(ritmo) || !(ritmo > 0)) continue;
      ritmoPorClave.set(key, ritmo);
    }

    const totalesProyectados: TotalesMesProyeccion = new Map();
    for (let dia = 1; dia <= diasMes; dia += 1) {
      const fecha = { anio: mesDestino.anio, mes: mesDestino.mes, dia };
      const yaOcurrido = compararFechaProyeccion(fecha, params.hoy) <= 0;
      if (yaOcurrido) continue;
      const peso = pesoDiaHabilProyeccion({
        anio: mesDestino.anio,
        mes: mesDestino.mes,
        dia,
        feriados,
      });
      if (!(peso > 0)) continue;
      for (const [key, ritmo] of ritmoPorClave) {
        const producto = clavesProducto.get(key);
        if (!producto) continue;
        const vtasEnUn = ritmo * peso;
        if (!Number.isFinite(vtasEnUn) || !(vtasEnUn > 0)) continue;
        sumarTotalesMes(totalesProyectados, key, vtasEnUn);
        if (!emitir) continue;
        out.push({
          sucursalId: producto.sucursalId,
          codTienda: producto.codTienda,
          anio: mesDestino.anio,
          mes: mesDestino.mes,
          dia,
          diaSemana: diaSemanaProyeccion(mesDestino.anio, mesDestino.mes, dia),
          vtasEnUn,
        });
      }
    }
    proyectadoPorMes.set(
      claveMesAnioProyeccion(mesDestino.anio, mesDestino.mes),
      totalesProyectados
    );
  }
  return out;
}

/**
 * Pesos históricos de una venta: el importe registrado.
 * Si la fila no trae ese importe, usa la cantidad por el factor recibido.
 */
function pesosRegistradosProyeccion(
  venta: EstVtasVentaItem,
  factorPorCod: Readonly<Record<string, number>>
): number {
  if (venta.vtasEnPesos != null && Number.isFinite(venta.vtasEnPesos)) {
    return venta.vtasEnPesos;
  }
  return venta.vtasEnUn * (factorPorCod[venta.codTienda] ?? 0);
}

/**
 * Ingresos: compara el mismo día de semana y la misma semana
 * del mes anterior, con los pesos registrados de ese día.
 * Si ese día es feriado, busca dos meses atrás.
 * Si hay semana 5 y el mes comparable no la tiene, usa la semana 4.
 * Si el día comparable existe y el ítem no vendió, o el neto es negativo, proyecta 0.
 * El ritmo (pesos registrados del mes base / días hábiles) solo entra cuando no hay día comparable.
 * El crecimiento es del ítem en pesos registrados; si no se puede medir, usa el de la tienda.
 * Un feriado a medio día deja la mitad. El total del mes es la suma de los días.
 */
export function proyectarIngresosEst(params: {
  ventas: readonly EstVtasVentaItem[];
  hoy: HoyProyeccion;
  destinos: readonly { mes: number; anio: number }[];
  feriados?: readonly Pick<FeriadoProyeccion, "fechaIso" | "apertura">[];
  factorPorCod: Readonly<Record<string, number>>;
}): EstVtasVentaItem[] {
  if (params.destinos.length === 0) return [];
  const destinos = new Set(
    params.destinos.map((destino) => claveMesAnioProyeccion(destino.anio, destino.mes))
  );
  const feriados = mapaFeriadosProyeccion(params.feriados ?? []);

  const pesosPorDia = new Map<string, number>();
  const clavesProducto = new Map<string, { sucursalId: string; codTienda: string }>();
  const pesosHistoricosMes = (
    anio: number,
    mes: number,
    diaHasta: number
  ): TotalesMesProyeccion => {
    const outTotales: TotalesMesProyeccion = new Map();
    if (!mesDatoValidoProyeccion(anio, mes)) return outTotales;
    for (const venta of params.ventas) {
      if (venta.anio !== anio || venta.mes !== mes) continue;
      if (venta.dia < 1 || venta.dia > diaHasta) continue;
      const pesos = pesosRegistradosProyeccion(venta, params.factorPorCod);
      if (!Number.isFinite(pesos) || pesos === 0) continue;
      const key = claveTasaProyeccion(venta.sucursalId, venta.codTienda);
      sumarTotalesMes(outTotales, key, pesos);
    }
    return outTotales;
  };

  for (const venta of params.ventas) {
    if (!mesDatoValidoProyeccion(venta.anio, venta.mes)) continue;
    const pesos = pesosRegistradosProyeccion(venta, params.factorPorCod);
    const key = claveTasaProyeccion(venta.sucursalId, venta.codTienda);
    clavesProducto.set(key, { sucursalId: venta.sucursalId, codTienda: venta.codTienda });
    const claveDia = claveDiaProductoProyeccion(
      venta.sucursalId,
      venta.codTienda,
      venta.anio,
      venta.mes,
      venta.dia
    );
    pesosPorDia.set(claveDia, (pesosPorDia.get(claveDia) ?? 0) + pesos);
  }

  const ultimoCompleto = ultimoMesCompletoProyeccion(params.hoy);
  const diasUltimoCompleto = diasDelMesProyeccion(ultimoCompleto.anio, ultimoCompleto.mes);
  const ultimoActual = pesosHistoricosMes(
    ultimoCompleto.anio,
    ultimoCompleto.mes,
    diasUltimoCompleto
  );
  const ultimoAnterior = pesosHistoricosMes(
    ultimoCompleto.anio - 1,
    ultimoCompleto.mes,
    diasDelMesProyeccion(ultimoCompleto.anio - 1, ultimoCompleto.mes)
  );
  const hayCrecimiento =
    mesDatoValidoProyeccion(ultimoCompleto.anio, ultimoCompleto.mes) &&
    mesTieneVentasProyeccion(
      params.ventas,
      ultimoCompleto.anio,
      ultimoCompleto.mes,
      diasUltimoCompleto
    ) &&
    mesTieneVentasProyeccion(
      params.ventas,
      ultimoCompleto.anio - 1,
      ultimoCompleto.mes,
      diasDelMesProyeccion(ultimoCompleto.anio - 1, ultimoCompleto.mes)
    );
  const ultimoActualTienda = totalTiendaMes(ultimoActual);
  const ultimoAnteriorTienda = totalTiendaMes(ultimoAnterior);

  const proyectadoPorDia = new Map<string, number>();
  const proyectadoPorMes = new Map<number, TotalesMesProyeccion>();
  const mesesProyectados = new Set<number>();
  const out: EstVtasVentaItem[] = [];

  const pesosEnFecha = (
    sucursalId: string,
    codTienda: string,
    fecha: { anio: number; mes: number; dia: number }
  ): number | null => {
    const claveDia = claveDiaProductoProyeccion(
      sucursalId,
      codTienda,
      fecha.anio,
      fecha.mes,
      fecha.dia
    );
    const ocurrida = compararFechaProyeccion(fecha, params.hoy) <= 0;
    if (ocurrida) return pesosPorDia.get(claveDia) ?? 0;
    if (
      !proyectadoPorDia.has(claveDia) &&
      !mesesProyectados.has(claveMesAnioProyeccion(fecha.anio, fecha.mes))
    ) {
      return null;
    }
    return proyectadoPorDia.get(claveDia) ?? 0;
  };

  const totalesMesPesos = (anio: number, mes: number): TotalesMesProyeccion | null => {
    const clave = claveMesAnioProyeccion(anio, mes);
    if (anio === params.hoy.anio && mes === params.hoy.mes) {
      return pesosHistoricosMes(anio, mes, params.hoy.dia);
    }
    const proyectado = proyectadoPorMes.get(clave);
    if (proyectado) return proyectado;
    if (!mesCerradoOHastaHoy({ anio, mes }, params.hoy)) return null;
    if (!mesDatoValidoProyeccion(anio, mes)) return null;
    return pesosHistoricosMes(anio, mes, diaHastaMesBaseProyeccion({ anio, mes }, params.hoy));
  };

  for (const mesDestino of mesesCadenaProyeccion(params.hoy, params.destinos)) {
    const diasMes = diasDelMesProyeccion(mesDestino.anio, mesDestino.mes);
    if (diasMes <= 0) continue;
    const emitir = destinos.has(claveMesAnioProyeccion(mesDestino.anio, mesDestino.mes));
    const esMesCurso =
      mesDestino.anio === params.hoy.anio && mesDestino.mes === params.hoy.mes;
    const mismoAnioAnterior = { mes: mesDestino.mes, anio: mesDestino.anio - 1 };
    const hayAnioAnterior =
      !esMesCurso &&
      mesTieneVentasProyeccion(
        params.ventas,
        mismoAnioAnterior.anio,
        mismoAnioAnterior.mes,
        diasDelMesProyeccion(mismoAnioAnterior.anio, mismoAnioAnterior.mes)
      );
    const pesosAnioAnterior = hayAnioAnterior
      ? pesosHistoricosMes(
          mismoAnioAnterior.anio,
          mismoAnioAnterior.mes,
          diasDelMesProyeccion(mismoAnioAnterior.anio, mismoAnioAnterior.mes)
        )
      : new Map<string, number>();
    const diasHabilesAnioAnterior = hayAnioAnterior
      ? sumaDiasHabilesMesProyeccion({
          anio: mismoAnioAnterior.anio,
          mes: mismoAnioAnterior.mes,
          diaHasta: diasDelMesProyeccion(mismoAnioAnterior.anio, mismoAnioAnterior.mes),
          feriados,
        })
      : 0;
    const mesPrevio = retrocederMes(mesDestino.mes, mesDestino.anio, 1);
    const pesosPrevio = esMesCurso
      ? pesosHistoricosMes(params.hoy.anio, params.hoy.mes, params.hoy.dia)
      : (totalesMesPesos(mesPrevio.anio, mesPrevio.mes) ?? new Map<string, number>());
    const diaHastaPrevio = esMesCurso
      ? params.hoy.dia
      : diaHastaMesBaseProyeccion(mesPrevio, params.hoy);
    const mesParaDiasPrevio = esMesCurso
      ? { anio: params.hoy.anio, mes: params.hoy.mes }
      : mesPrevio;
    const diasHabilesPrevio = sumaDiasHabilesMesProyeccion({
      anio: mesParaDiasPrevio.anio,
      mes: mesParaDiasPrevio.mes,
      diaHasta: diaHastaPrevio,
      feriados,
    });

    const claves = new Set<string>([
      ...clavesProducto.keys(),
      ...pesosAnioAnterior.keys(),
      ...pesosPrevio.keys(),
    ]);
    const ritmoPorClave = new Map<string, number>();
    for (const key of claves) {
      const base = baseRitmoItem({
        cantidadAnioAnterior: pesosAnioAnterior.get(key),
        hayAnioAnterior,
        diasHabilesAnioAnterior,
        cantidadMesPrevio: pesosPrevio.get(key),
        diasHabilesMesPrevio: diasHabilesPrevio,
      });
      if (base == null) continue;
      const factor = base.aplicarCrecimiento
        ? factorCrecimientoProyeccion({
            actualItem: ultimoActual.get(key),
            anteriorItem: ultimoAnterior.get(key),
            actualTienda: ultimoActualTienda,
            anteriorTienda: ultimoAnteriorTienda,
            hayCrecimiento,
          })
        : 1;
      const ritmo = (base.cantidad / base.diasHabiles) * factor;
      if (!Number.isFinite(ritmo) || !(ritmo > 0)) continue;
      ritmoPorClave.set(key, ritmo);
    }

    const totalesProyectados: TotalesMesProyeccion = new Map();
    for (let dia = 1; dia <= diasMes; dia += 1) {
      const fecha = { anio: mesDestino.anio, mes: mesDestino.mes, dia };
      const yaOcurrido = compararFechaProyeccion(fecha, params.hoy) <= 0;
      if (yaOcurrido) continue;
      const peso = pesoDiaHabilProyeccion({
        anio: mesDestino.anio,
        mes: mesDestino.mes,
        dia,
        feriados,
      });
      if (!(peso > 0)) continue;

      const comparacion = fechaComparacionSemanalProyeccion({
        anio: mesDestino.anio,
        mes: mesDestino.mes,
        dia,
        feriados,
        mesValido: mesDatoValidoProyeccion,
      });
      const comparacionLista =
        comparacion != null &&
        (compararFechaProyeccion(comparacion, params.hoy) <= 0
          ? mesDatoValidoProyeccion(comparacion.anio, comparacion.mes)
          : mesesProyectados.has(
              claveMesAnioProyeccion(comparacion.anio, comparacion.mes)
            ));

      for (const key of claves) {
        const producto = clavesProducto.get(key);
        if (!producto) continue;
        const factorCrecimiento = factorCrecimientoProyeccion({
          actualItem: ultimoActual.get(key),
          anteriorItem: ultimoAnterior.get(key),
          actualTienda: ultimoActualTienda,
          anteriorTienda: ultimoAnteriorTienda,
          hayCrecimiento,
        });
        let pesosDia: number | null = null;
        if (comparacionLista && comparacion != null) {
          const baseDia = pesosEnFecha(
            producto.sucursalId,
            producto.codTienda,
            comparacion
          );
          if (baseDia != null) {
            if (baseDia > 0) {
              pesosDia = baseDia * factorCrecimiento;
              const feriadoDestino = feriados.get(
                isoDiaProyeccion(mesDestino.anio, mesDestino.mes, dia)
              );
              if (feriadoDestino === "medio_dia") pesosDia *= 0.5;
            } else {
              pesosDia = 0;
            }
          }
        }
        if (pesosDia == null) {
          const ritmo = ritmoPorClave.get(key);
          if (ritmo == null) continue;
          pesosDia = ritmo * peso;
        }
        if (!Number.isFinite(pesosDia) || !(pesosDia > 0)) continue;
        const claveDia = claveDiaProductoProyeccion(
          producto.sucursalId,
          producto.codTienda,
          mesDestino.anio,
          mesDestino.mes,
          dia
        );
        proyectadoPorDia.set(claveDia, pesosDia);
        sumarTotalesMes(totalesProyectados, key, pesosDia);
        if (!emitir) continue;
        out.push({
          sucursalId: producto.sucursalId,
          codTienda: producto.codTienda,
          anio: mesDestino.anio,
          mes: mesDestino.mes,
          dia,
          diaSemana: diaSemanaProyeccion(mesDestino.anio, mesDestino.mes, dia),
          vtasEnUn: pesosDia,
        });
      }
    }

    proyectadoPorMes.set(
      claveMesAnioProyeccion(mesDestino.anio, mesDestino.mes),
      totalesProyectados
    );
    mesesProyectados.add(claveMesAnioProyeccion(mesDestino.anio, mesDestino.mes));
  }
  return out;
}

export function aniosSimulablesProyeccion(anioActual: number): number[] {
  return Array.from({ length: ANIOS_PROYECCION_ADELANTE + 1 }, (_, i) => anioActual + i);
}

/**
 * El filtro MES lista los 12 meses, incluidos los anteriores al actual.
 * Un mes anterior no se proyecta: los gráficos lo muestran como histórico.
 */
export function mesSimulableProyeccion(
  mes: number,
  _anios: readonly number[],
  _hoy: { mes: number; anio: number }
): boolean {
  return mes >= 1 && mes <= 12;
}

export function mesesSimulablesProyeccion(
  meses: readonly number[],
  anios: readonly number[],
  hoy: { mes: number; anio: number }
): number[] {
  const validos = meses.filter((mes) => mesSimulableProyeccion(mes, anios, hoy));
  if (validos.length > 0) return validos;
  return [hoy.mes];
}

/**
 * Pares año × mes elegidos que ya empezaron: anteriores al mes calendario, o el mes en curso.
 * El mes en curso aporta solo lo registrado hasta hoy.
 */
export function paresHistoricosProyeccion(
  anios: readonly number[],
  meses: readonly number[],
  hoy: { mes: number; anio: number }
): { mes: number; anio: number }[] {
  const out: { mes: number; anio: number }[] = [];
  for (const anio of anios) {
    for (const mes of meses) {
      if (anio < hoy.anio || (anio === hoy.anio && mes <= hoy.mes)) {
        out.push({ mes, anio });
      }
    }
  }
  return out;
}

/** Ventas históricas de esos pares, hasta hoy. Un mes futuro no entra. */
export function ventasHistoricasParesProyeccion(
  ventas: readonly EstVtasVentaItem[],
  pares: readonly { mes: number; anio: number }[],
  hoy: HoyProyeccion
): EstVtasVentaItem[] {
  if (pares.length === 0) return [];
  const claves = new Set(pares.map((par) => claveMesAnioProyeccion(par.anio, par.mes)));
  return ventas.filter(
    (venta) =>
      claves.has(claveMesAnioProyeccion(venta.anio, venta.mes)) &&
      ventaHastaHoyProyeccion(venta, hoy)
  );
}
