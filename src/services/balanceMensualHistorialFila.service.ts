import { resumenBalanceMensualDesdeFilas } from "@/lib/balanceMensual";
import {
  etiquetaMesCortoBalanceHistorial,
  montoFilaBalanceHistorial,
  ventanaMesesHastaFinAsc,
  type BalanceMensualFilaHistorialId,
} from "@/lib/balanceMensualHistorialFila";
import { listarFilasBalanceMensual } from "@/services/balanceMensualLibros.service";
import type { HistoricoMontoGastoFinalBalanceItem } from "@/services/finBalGastoMensualBalance.service";
import {
  listarSucursalesGeneraBalance,
  ventasPorSucursalNombreMes,
} from "@/services/ventasMensuales.service";

const BATCH_PERIODOS = 4;

export type ColumnaSerieHistorialFila =
  | { ambito: "global" }
  | { ambito: "sucursal"; nombre: string };

/**
 * Serie mensual del **total de la fila** (ventas, costos, resultados, margen %, punto de equilibrio)
 * para la misma columna que la grilla, recalculando `resumenBalanceMensualDesdeFilas` en cada mes.
 */
export async function listarSerieHistorialFilaBalanceMensual(params: {
  filaConceptoId: BalanceMensualFilaHistorialId;
  columna: ColumnaSerieHistorialFila;
  mesFin: number;
  anioFin: number;
  cantidadMeses: number;
}): Promise<HistoricoMontoGastoFinalBalanceItem[]> {
  const sucursales = await listarSucursalesGeneraBalance();
  const periodos = ventanaMesesHastaFinAsc(
    params.mesFin,
    params.anioFin,
    params.cantidadMeses,
  );
  const items: HistoricoMontoGastoFinalBalanceItem[] = [];

  for (let i = 0; i < periodos.length; i += BATCH_PERIODOS) {
    const slice = periodos.slice(i, i + BATCH_PERIODOS);
    const chunk = await Promise.all(
      slice.map(async ({ mes, anio }) => {
        const [filas, ventasPorSucursalNombre] = await Promise.all([
          listarFilasBalanceMensual(mes, anio),
          ventasPorSucursalNombreMes(mes, anio, sucursales),
        ]);
        const resumen = resumenBalanceMensualDesdeFilas(
          filas,
          ventasPorSucursalNombre,
          sucursales,
        );
        const col = params.columna;
        const bloque =
          col.ambito === "global"
            ? resumen.global
            : resumen.sucursales.find((s) => s.nombre === col.nombre)?.bloque;
        const monto = bloque
          ? montoFilaBalanceHistorial(params.filaConceptoId, bloque)
          : 0;
        return {
          mes,
          anio,
          monto,
          ventas: bloque?.ventas ?? 0,
          etiquetaMes: etiquetaMesCortoBalanceHistorial(mes, anio),
        } satisfies HistoricoMontoGastoFinalBalanceItem;
      }),
    );
    items.push(...chunk);
  }

  return items;
}
