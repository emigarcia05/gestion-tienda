import { revalidatePath } from "next/cache";
import { REVALIDATE_CX_COMPRA } from "@/lib/gestionProductosRoutes";

/** Cx Compra y Lista Productos. */
export function revalidateCxCompra(): void {
  for (const path of REVALIDATE_CX_COMPRA) {
    revalidatePath(path);
  }
}
