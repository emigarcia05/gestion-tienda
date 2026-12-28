import { revalidatePath } from "next/cache";
import { APP_ROUTES } from "@/lib/appRoutes";
import { revalidatePedidoUrgenteTrasCambioIvaSaldo } from "@/lib/revalidatePedidoUrgenteTrasCambioIvaSaldo";

/** Hub de finanzas, Balance · Gastos y pedidos que comparan saldo de IVA. */
export function revalidateGastosBalance(): void {
  revalidatePath(APP_ROUTES.finanzas.hub);
  revalidatePath(APP_ROUTES.finanzas.balance.gastos);
  revalidatePedidoUrgenteTrasCambioIvaSaldo();
}
