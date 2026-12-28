import { revalidatePath } from "next/cache";
import { ESTADISTICAS_PRODUCTOS_ROUTES } from "@/lib/estadisticasProductosRoutes";

/** Hub viejo de estadísticas (redirige a Vtas por Prod.) y Vtas por Prod. */
export function revalidateCategorizacionEstadisticas(): void {
  revalidatePath("/administrador/estadisticas");
  revalidatePath(ESTADISTICAS_PRODUCTOS_ROUTES.estadisticasVtas);
}
