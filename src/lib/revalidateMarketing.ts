import { revalidatePath } from "next/cache";
import { MARKETING_ROUTES } from "@/lib/marketingRoutes";

/** Base Multimedia · contenido. */
export function revalidateBaseMultimedia(): void {
  revalidatePath(MARKETING_ROUTES.baseMultimedia.contenido);
}

/** Calendario e Ideas: `usada` de ideas cambia al programar o liberar. */
export function revalidatePublicacionesMarketing(): void {
  revalidatePath(MARKETING_ROUTES.publicaciones.calendario);
  revalidatePath(MARKETING_ROUTES.publicaciones.ideas);
}
