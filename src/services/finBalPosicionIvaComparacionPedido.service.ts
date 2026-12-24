/**
 * Saldo IVA usado al comparar proveedores en pedidos (urgente / reposición): saldo acumulado de
 * Balance IVA (`bal_iva`), ajustes manuales (AJUSTE SALDO) incluidos. Sin valor manual aparte.
 */

import { calcularSaldoAcumuladoBalIva } from "@/services/balIva.service";

/** Saldo para ranking de proveedores en pedidos (>0 compara sin IVA; ≤0 con IVA). */
export async function sumarIvaSaldoAcumuladoParaComparacionProveedoresPedido(): Promise<number> {
  return calcularSaldoAcumuladoBalIva();
}
