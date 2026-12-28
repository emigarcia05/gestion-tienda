import { redirect } from "next/navigation";
import { GP_ROUTES } from "@/lib/gestionProductosRoutes";
import FinanzasBalanceMensualPageClient from "@/components/finanzas/FinanzasBalanceMensualPageClient";
import { resumenBalanceMensualDesdeFilas } from "@/lib/balanceMensual";
import { clampAnioBalance, primerSearchParam } from "@/lib/balancePeriodo";
import { mesAnioQuerySchema } from "@/lib/validations/finBalGastoMensualBalance";
import { PERMISOS, puede } from "@/lib/permisos";
import { getRol } from "@/lib/sesion";
import {
  composicionImpuestosBalanceMensual,
  listarFilasBalanceMensual,
} from "@/services/balanceMensualLibros.service";
import { mesAnioCalendarioArgentina } from "@/services/finBalGastoMensualBalance.service";
import {
  listarSucursalesGeneraBalance,
  ventasPorSucursalNombreMes,
} from "@/services/ventasMensuales.service";

export const dynamic = "force-dynamic";

interface Props {
  searchParams: Promise<{ mes?: string | string[]; anio?: string | string[] }>;
}

export default async function BalanceMensualPage({ searchParams }: Props) {
  const rol = await getRol();
  if (!puede(rol, PERMISOS.finanzas.acceso)) {
    redirect(GP_ROUTES.ayudaVendedor.pxVenta.pxVtaSugerido);
  }

  const sp = await searchParams;
  const defRaw = mesAnioCalendarioArgentina();
  const def = { mes: defRaw.mes, anio: clampAnioBalance(defRaw.anio) };

  const mesStr = primerSearchParam(sp.mes);
  const anioStr = primerSearchParam(sp.anio);

  if (mesStr === undefined && anioStr === undefined) {
    redirect(`/finanzas/balance/balance-mensual?mes=${def.mes}&anio=${def.anio}`);
  }

  const parsed = mesAnioQuerySchema.safeParse({
    mes: mesStr ?? def.mes,
    anio: anioStr ?? def.anio,
  });
  if (!parsed.success) {
    redirect(`/finanzas/balance/balance-mensual?mes=${def.mes}&anio=${def.anio}`);
  }

  const { mes, anio } = parsed.data;
  const [filas, sucursalesBalance, composicionImpuestos] = await Promise.all([
    listarFilasBalanceMensual(mes, anio),
    listarSucursalesGeneraBalance(),
    composicionImpuestosBalanceMensual(mes, anio),
  ]);
  const ventasPorSucursalNombre = await ventasPorSucursalNombreMes(mes, anio, sucursalesBalance);
  const resumen = resumenBalanceMensualDesdeFilas(filas, ventasPorSucursalNombre, sucursalesBalance);

  return (
    <FinanzasBalanceMensualPageClient
      mes={mes}
      anio={anio}
      resumen={resumen}
      filas={filas}
      sucursalesGeneranBalance={sucursalesBalance}
      ventasPorSucursalNombre={ventasPorSucursalNombre}
      composicionImpuestos={composicionImpuestos}
    />
  );
}
