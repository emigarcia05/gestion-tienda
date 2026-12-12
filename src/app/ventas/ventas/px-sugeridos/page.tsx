import { redirect } from "next/navigation";
import { APP_ROUTES } from "@/lib/appRoutes";

/** La función se eliminó. Los precios sugeridos se consultan desde Crear comprobante. */
export default function PxSugeridosPage() {
  redirect(APP_ROUTES.ventas.hub);
}
