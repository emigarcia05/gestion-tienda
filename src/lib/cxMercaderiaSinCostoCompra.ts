/**
 * Rubros sin costo de compra: Cx Mercadería = un % del **precio de lista** de la línea
 * (`vtas_comprobantes_items.px`), sin el descuento de la venta.
 * Px lista $200 → costo $100, se haya cobrado $200 o $150.
 */

/** Porcentaje del precio de lista que se toma como costo unitario. */
export const CX_MERCADERIA_PORC_PX_LISTA = 50;

const RUBROS_SIN_COSTO_COMPRA = ["FUERA DE LISTA", "TINTOMETRICO"] as const;

function claveRubro(nombre: string): string {
  return nombre
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/\s+/g, " ")
    .trim()
    .toLocaleUpperCase("es-AR");
}

/** `prod_rubros.nombre` de FUERA DE LISTA o TINTOMÉTRICO (sin distinguir mayúsculas ni tilde). */
export function rubroSinCostoCompra(nombre: string | null | undefined): boolean {
  if (!nombre) return false;
  const clave = claveRubro(nombre);
  return RUBROS_SIN_COSTO_COMPRA.some((r) => clave === r);
}

function redondear(n: number, decimales: number): number {
  const f = 10 ** decimales;
  return Math.round(n * f) / f;
}

/** Costo unitario sin IVA de la regla. `pxLista` ≤ 0 → 0. */
export function costoUnitarioDesdePxLista(pxLista: number): number {
  if (!Number.isFinite(pxLista) || pxLista <= 0) return 0;
  return redondear(pxLista * (CX_MERCADERIA_PORC_PX_LISTA / 100), 4);
}

/** `costo_total` de la fila: unitario × cantidad, 2 decimales. */
export function costoTotalDesdeUnitario(costoUnitario: number, cantidad: number): number {
  return redondear(costoUnitario * cantidad, 2);
}

export type LineaPxLista = {
  orden: number;
  codTienda: string;
  cantidad: number;
  px: number;
};

export type MovimientoPxLista = {
  id: string;
  codItem: string;
  cantidad: number;
};

/**
 * Empareja cada movimiento de stock de la venta con la línea que lo generó
 * (mismo código y cantidad, en el orden de `orden`). Devuelve `movimientoId` → px lista.
 */
export function emparejarPxListaPorMovimiento(
  lineas: readonly LineaPxLista[],
  movimientos: readonly MovimientoPxLista[]
): Map<string, number> {
  const pendientes = lineas
    .filter((l) => l.codTienda.trim().length > 0 && l.cantidad > 0)
    .slice()
    .sort((a, b) => a.orden - b.orden);
  const usados = new Set<number>();
  const out = new Map<string, number>();
  for (const m of movimientos) {
    const cod = m.codItem.trim();
    const idx = pendientes.findIndex(
      (l, i) => !usados.has(i) && l.codTienda.trim() === cod && l.cantidad === m.cantidad
    );
    if (idx < 0) continue;
    usados.add(idx);
    out.set(m.id, pendientes[idx]!.px);
  }
  return out;
}
