import { fmtPrecio } from "@/lib/format";

/** Categoría de monto de venta (`est_vtas_cat_montos`). */
export interface EstVtasMontoCatItem {
  id: string;
  nombre: string;
  /** Inclusive. */
  desde: number;
  /** Exclusivo: este peso entra en la categoría que empieza acá. */
  hasta: number;
}

export interface RangoMontoVenta {
  desde: number;
  hasta: number;
  /** Solo la última categoría del catálogo incluye el peso igual a `hasta`. */
  incluyeHasta?: boolean;
}

/**
 * `[desde, hasta)`. Si `incluyeHasta`, el peso igual a `hasta` también entra
 * (la última categoría del catálogo).
 */
export function montoVentaEnRango(montoVenta: number, rango: RangoMontoVenta): boolean {
  if (montoVenta < rango.desde) return false;
  return rango.incluyeHasta ? montoVenta <= rango.hasta : montoVenta < rango.hasta;
}

/** Dos rangos `[desde, hasta)` se pisan. Tocarse en el borde no es solape. */
export function rangosMontoSeSolapan(a: RangoMontoVenta, b: RangoMontoVenta): boolean {
  return a.desde < b.hasta && b.desde < a.hasta;
}

/** Id de las ventas que no caen en ninguna categoría. */
export const SIN_CAT_MONTO_ID = "sin_categoria";

/** Coeficiente con punto decimal y sin ceros de más (`2.5`, `10`). */
function coeficienteMonto(pesos: number, unidad: number): { texto: string; entero: boolean } {
  const valor = Math.round((pesos / unidad) * 1000) / 1000;
  if (Number.isInteger(valor)) return { texto: String(valor), entero: true };
  return { texto: valor.toFixed(3).replace(/0+$/, "").replace(/\.$/, ""), entero: false };
}

/**
 * Menos de un millón, en miles: 10.000 → `10Mil`, 250.000 → `250Mil`.
 * Un millón o más: 1.000.000 → `1Mill`, 2.500.000 → `2.5 Mill`. Cero queda `0`.
 */
export function abreviarMontoCat(pesos: number): string {
  if (pesos <= 0) return "0";
  if (pesos >= 1_000_000) {
    const mill = coeficienteMonto(pesos, 1_000_000);
    return mill.entero ? `${mill.texto}Mill` : `${mill.texto} Mill`;
  }
  const mil = coeficienteMonto(pesos, 1_000);
  return `${mil.texto}Mil`;
}

/** Nombre de la categoría: `10Mil - 250Mil`, `1Mill - 2.5 Mill`. */
export function nombreDesdeLimitesCatMonto(desde: number, hasta: number): string {
  return `${abreviarMontoCat(desde)} - ${abreviarMontoCat(hasta)}`;
}

/** Categoría del total del comprobante. Fuera de todos los rangos: SIN CATEGORÍA. */
export function categoriaDeMontoVenta(
  montoVenta: number,
  categorias: readonly EstVtasMontoCatItem[]
): { id: string; etiqueta: string } {
  const ordenadas = [...categorias].sort((a, b) => a.desde - b.desde || a.hasta - b.hasta);
  const ultimaId = ordenadas[ordenadas.length - 1]?.id;
  for (const cat of ordenadas) {
    if (
      montoVentaEnRango(montoVenta, {
        desde: cat.desde,
        hasta: cat.hasta,
        incluyeHasta: cat.id === ultimaId,
      })
    ) {
      return { id: cat.id, etiqueta: nombreDesdeLimitesCatMonto(cat.desde, cat.hasta) };
    }
  }
  return { id: SIN_CAT_MONTO_ID, etiqueta: "SIN CATEGORÍA" };
}

/** Tope del HASTA en pesos enteros. */
export const MONTO_VTA_CAT_MAX = 2_000_000_000;

/** Fila editable del modal, mismo encadenado que Gestionar Cat. M.C. */
export type BorradorCatMontoVta = {
  key: string;
  id?: string;
  nombre: string;
  desde: number;
  hasta: number;
};

export function borradoresDesdeCatMonto(items: readonly EstVtasMontoCatItem[]): BorradorCatMontoVta[] {
  if (items.length === 0) {
    return [{ key: "nuevo-0", nombre: "", desde: 0, hasta: 1 }];
  }
  return [...items]
    .sort((a, b) => a.desde - b.desde || a.hasta - b.hasta)
    .map((item) => ({
      key: item.id,
      id: item.id,
      nombre: item.nombre,
      desde: item.desde,
      hasta: item.hasta,
    }));
}

/** El DESDE de cada fila siguiente es el HASTA de la anterior. */
function encadenarCatMonto(
  filas: readonly BorradorCatMontoVta[],
  desdeIndice: number
): BorradorCatMontoVta[] {
  const next = filas.slice(0, desdeIndice).map((fila) => ({ ...fila }));
  for (let i = desdeIndice; i < filas.length; i++) {
    const fila = filas[i]!;
    const previa = i > 0 ? next[i - 1]! : null;
    const desde = previa ? previa.hasta : fila.desde;
    if (desde >= MONTO_VTA_CAT_MAX) break;
    const hasta = Math.min(MONTO_VTA_CAT_MAX, Math.max(fila.hasta, desde + 1));
    if (hasta <= desde) break;
    next.push({ ...fila, desde, hasta });
  }
  return next;
}

export function actualizarDesdePrimeraCatMonto(
  filas: readonly BorradorCatMontoVta[],
  desdeRaw: number
): BorradorCatMontoVta[] {
  if (filas.length === 0) return [...filas];
  const copia = filas.map((fila) => ({ ...fila }));
  const primera = copia[0]!;
  const tope = Math.max(0, primera.hasta - 1);
  const desde = Math.max(0, Math.min(tope, Math.trunc(desdeRaw)));
  copia[0] = { ...primera, desde };
  return encadenarCatMonto(copia, 0);
}

export function actualizarHastaCatMonto(
  filas: readonly BorradorCatMontoVta[],
  index: number,
  hastaRaw: number
): BorradorCatMontoVta[] {
  if (index < 0 || index >= filas.length) return [...filas];
  const copia = filas.map((fila) => ({ ...fila }));
  const fila = copia[index]!;
  const hasta = Math.max(fila.desde + 1, Math.min(MONTO_VTA_CAT_MAX, Math.trunc(hastaRaw)));
  copia[index] = { ...fila, hasta };
  return encadenarCatMonto(copia, index);
}

export function puedeAgregarCatMonto(filas: readonly BorradorCatMontoVta[]): boolean {
  if (filas.length === 0) return true;
  return filas[filas.length - 1]!.hasta < MONTO_VTA_CAT_MAX;
}

export function agregarCatMonto(filas: readonly BorradorCatMontoVta[]): BorradorCatMontoVta[] {
  if (!puedeAgregarCatMonto(filas)) return [...filas];
  const last = filas[filas.length - 1];
  const desde = last ? last.hasta : 0;
  return [
    ...filas,
    {
      key: `nuevo-${Date.now()}-${filas.length}`,
      nombre: "",
      desde,
      hasta: Math.min(MONTO_VTA_CAT_MAX, desde + 1),
    },
  ];
}

export function quitarUltimaCatMonto(filas: readonly BorradorCatMontoVta[]): BorradorCatMontoVta[] {
  if (filas.length <= 1) return [...filas];
  return filas.slice(0, -1);
}

/** Continuos, sin huecos ni solapes. No exige empezar en 0 ni un techo fijo. */
export function validarContinuidadCatMonto(
  rangos: readonly { desde: number; hasta: number }[]
): string | null {
  if (rangos.length === 0) return null;
  for (const rango of rangos) {
    if (!Number.isInteger(rango.desde) || !Number.isInteger(rango.hasta)) {
      return "Los montos tienen que ser enteros.";
    }
    if (rango.desde < 0 || rango.hasta > MONTO_VTA_CAT_MAX) {
      return "El monto está fuera del rango permitido.";
    }
    if (rango.desde >= rango.hasta) {
      return "DESDE tiene que ser menor que HASTA.";
    }
  }
  const sorted = [...rangos].sort((a, b) => a.desde - b.desde);
  for (let i = 1; i < sorted.length; i++) {
    const prev = sorted[i - 1]!;
    const curr = sorted[i]!;
    if (curr.desde !== prev.hasta) {
      return `El DESDE tiene que ser ${fmtPrecio(prev.hasta)}, igual al HASTA anterior.`;
    }
  }
  return null;
}
