const MESES_TITULO: Record<number, string> = {
  1: "Enero",
  2: "Febrero",
  3: "Marzo",
  4: "Abril",
  5: "Mayo",
  6: "Junio",
  7: "Julio",
  8: "Agosto",
  9: "Septiembre",
  10: "Octubre",
  11: "Noviembre",
  12: "Diciembre",
};

/** Primer periodo de la grilla Carga de Datos (inclusive). */
export const EST_POR_PROD_CARGA_DESDE = { mes: 5, anio: 2026 } as const;

export type EstPorProdPeriodo = { mes: number; anio: number };

export function etiquetaMesEstPorProd(mes: number): string {
  return MESES_TITULO[mes] ?? String(mes);
}

/** Enero–diciembre en mayúsculas (`valor` 1–12). */
export const MESES_CALENDARIO_MAYUS: { valor: number; etiqueta: string }[] = Array.from(
  { length: 12 },
  (_, i) => {
    const valor = i + 1;
    return { valor, etiqueta: etiquetaMesEstPorProd(valor).toLocaleUpperCase("es-AR") };
  }
);

/** Opciones de Select MES (`value` = `"1"`…`"12"`). */
export const MESES_FILTRO_EST_POR_PROD: { value: string; label: string }[] = MESES_CALENDARIO_MAYUS.map(
  (mes) => ({ value: String(mes.valor), label: mes.etiqueta })
);

const MESES_CORTO: Record<number, string> = {
  1: "ENE",
  2: "FEB",
  3: "MAR",
  4: "ABR",
  5: "MAY",
  6: "JUN",
  7: "JUL",
  8: "AGO",
  9: "SEP",
  10: "OCT",
  11: "NOV",
  12: "DIC",
};

/** Ej.: `ENE` … `DIC` (eje X de gráficos temporales). */
export function etiquetaMesCortoEstPorProd(mes: number): string {
  return MESES_CORTO[mes] ?? String(mes);
}

/** Lunes → domingo. Eje DÍA SEM de los gráficos de Estadísticas. */
export const ETIQUETAS_DIA_SEM_EST = ["LUN", "MAR", "MIE", "JUE", "VIE", "SAB", "DOM"] as const;

/** Ej.: `Enero 2026` */
export function etiquetaPeriodoCortoEstPorProd(mes: number, anio: number): string {
  return `${etiquetaMesEstPorProd(mes)} ${anio}`;
}

/** Clave estable para selects de periodo (`2026-05`). */
export function clavePeriodoEstPorProd(mes: number, anio: number): string {
  return `${anio}-${String(mes).padStart(2, "0")}`;
}

/** Parsea `clavePeriodoEstPorProd`; null si inválida. */
export function parseClavePeriodoEstPorProd(
  clave: string
): EstPorProdPeriodo | null {
  const m = /^(\d{4})-(\d{2})$/.exec(clave.trim());
  if (!m) return null;
  const anio = Number(m[1]);
  const mes = Number(m[2]);
  if (!Number.isInteger(anio) || !Number.isInteger(mes) || mes < 1 || mes > 12) {
    return null;
  }
  return { mes, anio };
}

/**
 * Periodos de la grilla Carga de Datos: desde `hasta` (mes actual) hacia atrás
 * hasta Mayo 2026 inclusive. Primera fila = más actual.
 */
export function listarPeriodosCargaEstPorProd(
  hasta: EstPorProdPeriodo
): EstPorProdPeriodo[] {
  const out: EstPorProdPeriodo[] = [];
  let mes = hasta.mes;
  let anio = hasta.anio;
  const minMes = EST_POR_PROD_CARGA_DESDE.mes;
  const minAnio = EST_POR_PROD_CARGA_DESDE.anio;

  while (anio > minAnio || (anio === minAnio && mes >= minMes)) {
    out.push({ mes, anio });
    mes -= 1;
    if (mes < 1) {
      mes = 12;
      anio -= 1;
    }
  }
  return out;
}

/**
 * Clave del periodo más reciente presente en `ventas`; si no hay, usa `fallback`.
 * Evita abrir Estadísticas Vtas en el mes calendario sin datos cargados.
 */
export function clavePeriodoMasRecienteConVentas(
  ventas: ReadonlyArray<{ mes: number; anio: number }>,
  fallback: EstPorProdPeriodo
): string {
  let best: EstPorProdPeriodo | null = null;
  for (const v of ventas) {
    if (
      !best ||
      v.anio > best.anio ||
      (v.anio === best.anio && v.mes > best.mes)
    ) {
      best = { mes: v.mes, anio: v.anio };
    }
  }
  const p = best ?? fallback;
  return clavePeriodoEstPorProd(p.mes, p.anio);
}
