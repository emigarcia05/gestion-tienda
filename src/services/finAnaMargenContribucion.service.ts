import {
  mapCxFinancieroPorFormaPago,
  type CxFinancieroPorFormaPago,
} from "@/lib/finAnaMargenContribucion";
import {
  ensureFinAnaCosFinaSeed,
  listarFinAnaCosFina,
  type FinAnaCosFinaItem,
} from "@/services/finAnaCosFina.service";
import { listarFinAnaCosFinaPagos } from "@/services/finAnaCosFinaPago.service";
import type { FinAnaCosFinaPagoItem } from "@/lib/finAnaCosFinaPagos";
import {
  listarAjustesMargenContribucion,
  type DescuentosMargenContribucionMap,
  type ParticipacionMargenContribucionMap,
} from "@/services/margenContribucionDesc.service";
import { listarFormulasMargenContribucion } from "@/services/finAnaMcFormulas.service";
import type { FinAnaMcFormulaItem } from "@/lib/finAnaMcFormulas";
import { listarFinAnaMcCategorias } from "@/services/finAnaMcCategorias.service";
import type { FinAnaMcCategoriaItem } from "@/lib/finAnaMcCategorias";
import { leerParticipacionConIvaPct } from "@/services/mcPondPromedio.service";

export type { CxFinancieroPorFormaPago };

export type DatosPaginaMargenContribucion = {
  filasCostosFinancieros: FinAnaCosFinaItem[];
  pagos: FinAnaCosFinaPagoItem[];
  cxFinancieroPorFormaPago: CxFinancieroPorFormaPago;
  descuentosPorColumna: DescuentosMargenContribucionMap;
  participacionPctPorColumna: ParticipacionMargenContribucionMap;
  formulas: FinAnaMcFormulaItem[];
  categoriasMc: FinAnaMcCategoriaItem[];
  /** % de venta con IVA guardado. Sin IVA es el complemento. */
  participacionConIvaPct: number;
};

export async function getDatosPaginaMargenContribucion(): Promise<DatosPaginaMargenContribucion> {
  await ensureFinAnaCosFinaSeed();
  const [
    filasCostosFinancieros,
    pagos,
    ajustes,
    formulas,
    categoriasMc,
    participacionConIvaPct,
  ] = await Promise.all([
    listarFinAnaCosFina(),
    listarFinAnaCosFinaPagos(),
    listarAjustesMargenContribucion(),
    listarFormulasMargenContribucion(),
    listarFinAnaMcCategorias(),
    leerParticipacionConIvaPct(),
  ]);

  return {
    filasCostosFinancieros,
    pagos,
    cxFinancieroPorFormaPago: mapCxFinancieroPorFormaPago(filasCostosFinancieros, pagos),
    descuentosPorColumna: ajustes.descuentos,
    participacionPctPorColumna: ajustes.participaciones,
    formulas,
    categoriasMc,
    participacionConIvaPct,
  };
}
