import { z } from "zod";
import { cantidadUnDecimalPositivaSchema } from "@/lib/cantidadUnDecimal";
import { listaPreciosCodTiendaSchema } from "@/lib/validations/common";
import {
  idPersonalSchema,
  sucursalPorDefectoSchema,
} from "@/lib/validations/globalPersonal";

export const stockMovimientoTipoSchema = z.enum(["INGRESO", "EGRESO"]);

export const lineaAjusteControlStockSchema = z.object({
  codItem: listaPreciosCodTiendaSchema,
  cantidad: cantidadUnDecimalPositivaSchema,
  tipoMovimiento: stockMovimientoTipoSchema,
});

export const confirmarAjusteControlStockSchema = z.object({
  sucursalCodigo: sucursalPorDefectoSchema,
  personalId: idPersonalSchema,
  lineas: z.array(lineaAjusteControlStockSchema).min(1).max(2000),
});
