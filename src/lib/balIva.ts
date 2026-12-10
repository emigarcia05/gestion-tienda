/** IVA crédito / IVA débito, en porcentaje entero. `null` si el débito es 0. */
export function relacionIvaCreditoSobreDebitoPct(credito: number, debito: number): number | null {
  if (debito === 0) return null;
  return Math.round((credito / debito) * 100);
}
