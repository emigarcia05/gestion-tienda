import { redirect } from "next/navigation";
import FinBalBalanceIvaPageClient from "@/components/finanzas/FinBalBalanceIvaPageClient";
import { GP_ROUTES } from "@/lib/gestionProductosRoutes";
import { PERMISOS, puede } from "@/lib/permisos";
import { esEditor, getRol } from "@/lib/sesion";
import {
  leerRelacionObjetivoBalIva,
  listarBalanceIvaData,
  listarSaldosMensualesBalIva,
} from "@/services/balIva.service";

export const dynamic = "force-dynamic";

interface Props {
  searchParams: Promise<{ mes?: string; anio?: string }>;
}

export default async function FinBalBalanceIvaPage({ searchParams }: Props) {
  const rol = await getRol();
  if (!puede(rol, PERMISOS.finanzas.acceso)) {
    redirect(GP_ROUTES.ayudaVendedor.pxVenta.pxVtaSugerido);
  }

  const [data, saldosMensuales, relacionObjetivo, editor] = await Promise.all([
    listarBalanceIvaData(await searchParams),
    listarSaldosMensualesBalIva(),
    leerRelacionObjetivoBalIva(),
    esEditor(),
  ]);

  return (
    <FinBalBalanceIvaPageClient
      data={data}
      saldosMensuales={saldosMensuales}
      relacionObjetivo={relacionObjetivo}
      esEditor={editor}
    />
  );
}
