/**
 * Categoría guardada como rango de PORC. UTILIDAD (marcación) de la lista 1 - GENERAL
 * (`fin_ana_mc_cat`). En Gestionar Cat. M.C. el usuario edita el M.C BRUTO C/ IVA
 * equivalente; al guardar se traduce de nuevo a marcación.
 */
import { normalizarTextoMayusculasEsAr } from "@/lib/textoMayusculas";

export type FinAnaMcCategoriaItem = {
  id: string;
  categoria: string;
  /** Límite inferior inclusivo. En la fila siguiente es el máximo de la anterior. */
  desdePct: number;
  /** Límite superior exclusivo, salvo la última categoría, que lo incluye. */
  hastaPct: number;
  orden: number;
};

export const FIN_ANA_MC_CATEGORIA_PCT_MIN = 0;
/** Tope del MÁX. Alineado a la escala de PORC. UTILIDAD del gráfico (0…300). */
export const FIN_ANA_MC_CATEGORIA_PCT_MAX = 300;

export type RangoMcCategoriaInput = {
  id?: string;
  categoria?: string;
  desdePct: number;
  hastaPct: number;
};

/**
 * Valida rangos continuos sin huecos ni solapes.
 * No exige empezar en 0 ni terminar en un tope fijo.
 * Ordenados por `desdePct`: cada `desde` debe ser igual al `hasta` anterior.
 */
export function validarContinuidadRangosMcCategorias(
  rangos: RangoMcCategoriaInput[]
): string | null {
  if (rangos.length === 0) return null;

  for (const rango of rangos) {
    if (
      !Number.isInteger(rango.desdePct) ||
      !Number.isInteger(rango.hastaPct)
    ) {
      return "Los límites del rango deben ser enteros.";
    }
    if (
      rango.desdePct < FIN_ANA_MC_CATEGORIA_PCT_MIN ||
      rango.hastaPct > FIN_ANA_MC_CATEGORIA_PCT_MAX ||
      rango.desdePct > FIN_ANA_MC_CATEGORIA_PCT_MAX
    ) {
      return `Los rangos deben estar entre ${FIN_ANA_MC_CATEGORIA_PCT_MIN} y ${FIN_ANA_MC_CATEGORIA_PCT_MAX}.`;
    }
    if (rango.desdePct >= rango.hastaPct) {
      return "El límite inferior debe ser menor que el superior.";
    }
  }

  const sorted = [...rangos].sort((a, b) => a.desdePct - b.desdePct);

  for (let i = 1; i < sorted.length; i++) {
    const prev = sorted[i - 1]!;
    const curr = sorted[i]!;
    if (curr.desdePct < prev.hastaPct) {
      return `El rango se solapa con el que termina en ${prev.hastaPct}. El inferior debe ser ${prev.hastaPct} (no ${curr.desdePct}).`;
    }
    if (curr.desdePct > prev.hastaPct) {
      return `Hay un hueco entre ${prev.hastaPct} y ${curr.desdePct}. El inferior debe ser ${prev.hastaPct} para mantener continuidad.`;
    }
  }

  return null;
}

/**
 * Resuelve la categoría para un PORC. UTILIDAD de la lista 1 - GENERAL.
 * Regla: `[desde, hasta)` y la última categoría incluye su máximo.
 * El valor igual al máximo de una categoría pertenece a la siguiente.
 */
export function resolverCategoriaMcPorPct(
  porcUtilidad: number,
  categorias: FinAnaMcCategoriaItem[]
): FinAnaMcCategoriaItem | null {
  if (!Number.isFinite(porcUtilidad) || categorias.length === 0) return null;
  const sorted = [...categorias].sort((a, b) => a.desdePct - b.desdePct);
  for (let i = 0; i < sorted.length; i++) {
    const cat = sorted[i]!;
    const esUltima = i === sorted.length - 1;
    const dentro =
      porcUtilidad >= cat.desdePct &&
      (esUltima ? porcUtilidad <= cat.hastaPct : porcUtilidad < cat.hastaPct);
    if (dentro) return cat;
  }
  return null;
}

export function normalizarNombreCategoriaMc(nombre: string): string {
  return normalizarTextoMayusculasEsAr(nombre);
}

/** Fila editable en el modal Gestionar Cat. M.C. */
export type BorradorCategoriaMc = {
  key: string;
  id?: string;
  categoria: string;
  /** Marcación guardada (PORC. UTILIDAD). */
  desdePct: number;
  hastaPct: number;
  /** M.C BRUTO C/ IVA entero que el usuario edita. */
  mcDesde: number;
  mcHasta: number;
};

/** Traducción entre el M.C BRUTO C/ IVA editable y la marcación que se persiste. */
export type EscalaCategoriaMc = {
  min: number;
  max: number;
  mcDeMarcacion: (marcacion: number) => number;
  marcacionDeMc: (mc: number) => number;
};

function mcRedondeado(
  marcacion: number,
  escala: EscalaCategoriaMc,
  respaldo: number
): number {
  const mc = escala.mcDeMarcacion(marcacion);
  if (!Number.isFinite(mc)) return respaldo;
  return Math.min(escala.max, Math.max(escala.min, Math.round(mc)));
}

/**
 * Marcación del M.C. Si el entero no cambió, se conserva la marcación ya guardada
 * para no correr el rango al reabrir el modal.
 */
function marcacionConservada(
  mc: number,
  mcPrevio: number,
  marcacionPrevia: number,
  escala: EscalaCategoriaMc
): number {
  if (mc === mcPrevio) {
    return Math.min(
      FIN_ANA_MC_CATEGORIA_PCT_MAX,
      Math.max(FIN_ANA_MC_CATEGORIA_PCT_MIN, Math.trunc(marcacionPrevia))
    );
  }
  const marcacion = escala.marcacionDeMc(mc);
  if (!Number.isFinite(marcacion)) return marcacionPrevia;
  return Math.min(
    FIN_ANA_MC_CATEGORIA_PCT_MAX,
    Math.max(FIN_ANA_MC_CATEGORIA_PCT_MIN, Math.trunc(marcacion))
  );
}

/** Sube el M.C. hasta que la marcación quede estrictamente arriba de `desdePct`. */
function cerrarHasta(
  mc: number,
  desdePct: number,
  escala: EscalaCategoriaMc,
  conservar?: { mc: number; marcacion: number }
): { mcHasta: number; hastaPct: number } | null {
  let actual = Math.max(escala.min + 1, mc);
  while (actual <= escala.max) {
    const hastaPct =
      conservar && actual === conservar.mc
        ? marcacionConservada(actual, conservar.mc, conservar.marcacion, escala)
        : marcacionConservada(actual, Number.NaN, FIN_ANA_MC_CATEGORIA_PCT_MIN, escala);
    if (hastaPct > desdePct) return { mcHasta: actual, hastaPct };
    actual += 1;
  }
  return null;
}

function marcacionEntera(mc: number, escala: EscalaCategoriaMc): number {
  const marcacion = escala.marcacionDeMc(mc);
  if (!Number.isFinite(marcacion)) return Number.NaN;
  return Math.min(
    FIN_ANA_MC_CATEGORIA_PCT_MAX,
    Math.max(FIN_ANA_MC_CATEGORIA_PCT_MIN, Math.trunc(marcacion))
  );
}

/**
 * Vuelve a traducir cada M.C BRUTO C/ IVA guardado a marcación, sin conservar
 * la marcación anterior. El mínimo de cada categoría siguiente es el máximo anterior.
 */
export function forzarMarcacionCategoriasMc(
  items: FinAnaMcCategoriaItem[],
  escala: EscalaCategoriaMc
): { categoria: string; desdePct: number; hastaPct: number }[] | null {
  if (items.length === 0) return [];
  const filas = borradoresDesdeCategoriasMc(items, escala);
  const resultado: { categoria: string; desdePct: number; hastaPct: number }[] = [];
  let desdePct = marcacionEntera(filas[0]!.mcDesde, escala);
  if (!Number.isFinite(desdePct)) return null;

  for (const fila of filas) {
    let hastaPct = marcacionEntera(fila.mcHasta, escala);
    if (!Number.isFinite(hastaPct) || hastaPct <= desdePct) {
      const cerrado = cerrarHasta(fila.mcHasta, desdePct, escala);
      if (!cerrado) return null;
      hastaPct = cerrado.hastaPct;
    }
    resultado.push({ categoria: fila.categoria, desdePct, hastaPct });
    desdePct = hastaPct;
  }
  return resultado;
}

export function borradoresDesdeCategoriasMc(
  items: FinAnaMcCategoriaItem[],
  escala: EscalaCategoriaMc
): BorradorCategoriaMc[] {
  if (items.length === 0) {
    const desdePct = FIN_ANA_MC_CATEGORIA_PCT_MIN;
    const hastaPct = FIN_ANA_MC_CATEGORIA_PCT_MAX;
    return [
      {
        key: "nuevo-0",
        categoria: "",
        desdePct,
        hastaPct,
        mcDesde: mcRedondeado(desdePct, escala, escala.min),
        mcHasta: mcRedondeado(hastaPct, escala, escala.max),
      },
    ];
  }
  return [...items]
    .sort((a, b) => a.desdePct - b.desdePct)
    .map((item, index) => ({
      key: item.id || `row-${index}`,
      id: item.id,
      categoria: item.categoria,
      desdePct: item.desdePct,
      hastaPct: item.hastaPct,
      mcDesde: mcRedondeado(item.desdePct, escala, escala.min),
      mcHasta: mcRedondeado(item.hastaPct, escala, escala.max),
    }));
}

/**
 * Recalcula desde la fila `desdeIndice`: cada mínimo de M.C. es el máximo anterior
 * y la marcación guardada acompaña ese M.C.
 */
export function sincronizarMinimosCategoriasMc(
  filas: BorradorCategoriaMc[],
  escala: EscalaCategoriaMc,
  desdeIndice = 0
): BorradorCategoriaMc[] {
  if (filas.length === 0) return filas;
  const next = filas.slice(0, desdeIndice).map((fila) => ({ ...fila }));
  for (let i = desdeIndice; i < filas.length; i++) {
    const fila = filas[i]!;
    const previa = i > 0 ? next[i - 1]! : null;
    const mcDesde = previa ? previa.mcHasta : fila.mcDesde;
    const desdePct = previa ? previa.hastaPct : fila.desdePct;
    if (desdePct >= FIN_ANA_MC_CATEGORIA_PCT_MAX || mcDesde >= escala.max) break;
    const cerrado = cerrarHasta(
      Math.max(fila.mcHasta, mcDesde + 1),
      desdePct,
      escala,
      { mc: fila.mcHasta, marcacion: fila.hastaPct }
    );
    if (!cerrado) break;
    next.push({
      ...fila,
      mcDesde,
      desdePct,
      mcHasta: cerrado.mcHasta,
      hastaPct: cerrado.hastaPct,
    });
  }
  return next;
}

/** Cambia el M.C BRUTO C/ IVA mínimo de la primera categoría. */
export function actualizarMinPrimeraCategoriaMc(
  filas: BorradorCategoriaMc[],
  mcDesdeRaw: number,
  escala: EscalaCategoriaMc
): BorradorCategoriaMc[] {
  if (filas.length === 0) return filas;
  const copia = filas.map((fila) => ({ ...fila }));
  const primera = copia[0]!;
  const tope = Math.max(escala.min, primera.mcHasta - 1);
  const mcDesde = Math.max(escala.min, Math.min(tope, Math.trunc(mcDesdeRaw)));
  const desdePct = marcacionConservada(
    mcDesde,
    primera.mcDesde,
    primera.desdePct,
    escala
  );
  copia[0] = { ...primera, mcDesde, desdePct };
  return sincronizarMinimosCategoriasMc(copia, escala, 0);
}

/**
 * Actualiza el M.C BRUTO C/ IVA máximo de una fila.
 * El máximo queda al menos un punto arriba del mínimo.
 */
export function actualizarMaxCategoriaMc(
  filas: BorradorCategoriaMc[],
  index: number,
  mcHastaRaw: number,
  escala: EscalaCategoriaMc
): BorradorCategoriaMc[] {
  if (index < 0 || index >= filas.length) return filas;
  const copia = filas.map((fila) => ({ ...fila }));
  const fila = copia[index]!;
  const mcHasta = Math.max(
    fila.mcDesde + 1,
    Math.min(escala.max, Math.trunc(mcHastaRaw))
  );
  const hastaPct = marcacionConservada(mcHasta, fila.mcHasta, fila.hastaPct, escala);
  copia[index] = { ...fila, mcHasta, hastaPct };
  return sincronizarMinimosCategoriasMc(copia, escala, index);
}

export function puedeAgregarCategoriaMc(
  filas: BorradorCategoriaMc[],
  escala: EscalaCategoriaMc
): boolean {
  if (filas.length === 0) return true;
  const last = filas[filas.length - 1]!;
  return last.mcHasta < escala.max && last.hastaPct < FIN_ANA_MC_CATEGORIA_PCT_MAX;
}

export function agregarCategoriaMc(
  filas: BorradorCategoriaMc[],
  escala: EscalaCategoriaMc
): BorradorCategoriaMc[] {
  if (!puedeAgregarCategoriaMc(filas, escala)) return filas;
  const last = filas[filas.length - 1];
  const mcDesde = last ? last.mcHasta : escala.min;
  const desdePct = last ? last.hastaPct : FIN_ANA_MC_CATEGORIA_PCT_MIN;
  const cerrado = cerrarHasta(mcDesde + 1, desdePct, escala);
  if (!cerrado) return filas;
  return [
    ...filas,
    {
      key: `nuevo-${Date.now()}-${filas.length}`,
      categoria: "",
      mcDesde,
      desdePct,
      mcHasta: cerrado.mcHasta,
      hastaPct: cerrado.hastaPct,
    },
  ];
}

export function quitarUltimaCategoriaMc(
  filas: BorradorCategoriaMc[]
): BorradorCategoriaMc[] {
  if (filas.length <= 1) return filas;
  return filas.slice(0, -1);
}
