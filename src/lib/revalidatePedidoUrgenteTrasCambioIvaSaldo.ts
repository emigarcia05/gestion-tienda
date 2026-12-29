import { revalidatePedidosMercaderiaListados } from "@/lib/revalidatePedidosMercaderia";

/**
 * Invalida pantallas de pedido que resuelven proveedor por menor costo comparable (saldo Balance IVA).
 *
 * Llamar tras cualquier cambio que impacte débito/crédito de IVA.
 */
export function revalidatePedidoUrgenteTrasCambioIvaSaldo(): void {
  revalidatePedidosMercaderiaListados();
}
