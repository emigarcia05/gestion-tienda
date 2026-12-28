import { revalidatePath } from "next/cache";
import { GP_ROUTES } from "@/lib/gestionProductosRoutes";

/** Pantalla del Asistente IA que lee catálogos, prompts y variables. */
export function revalidateAsistenteIa(): void {
  revalidatePath(GP_ROUTES.asistenteIa.buscarColorImagen);
}
