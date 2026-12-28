import { revalidatePath } from "next/cache";
import { REVALIDATE_LISTA_PRECIOS } from "@/lib/gestionProductosRoutes";

/** Invalida Lista Prod. Prov. y la ruta de reglas de descuentos. */
export function revalidateListaPrecios(): void {
  for (const path of REVALIDATE_LISTA_PRECIOS) {
    revalidatePath(path);
  }
}
