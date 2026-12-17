import { z } from "zod";
import {
  FIN_ANA_MC_DESCUENTO_MAX,
  FIN_ANA_MC_DESCUENTO_MIN,
} from "@/lib/finAnaMargenContribucion";
import { prismaCuidOrUuidSchema } from "@/lib/validations/common";

export const guardarDescuentoMargenContribucionSchema = z.object({
  /** `cobros_cx_fin.id` = columna forma × entidad × cuota. */
  cxFinId: prismaCuidOrUuidSchema,
  descuentoPct: z
    .number()
    .int()
    .min(FIN_ANA_MC_DESCUENTO_MIN)
    .max(FIN_ANA_MC_DESCUENTO_MAX),
});

export type GuardarDescuentoMargenContribucionInput = z.infer<
  typeof guardarDescuentoMargenContribucionSchema
>;

export const guardarParticipacionMargenContribucionSchema = z.object({
  /** `cobros_cx_fin.id` = columna forma × entidad × cuota. */
  cxFinId: prismaCuidOrUuidSchema,
  participacionPct: z.number().int().min(0).max(100),
});

export type GuardarParticipacionMargenContribucionInput = z.infer<
  typeof guardarParticipacionMargenContribucionSchema
>;

export const guardarParticipacionConIvaSchema = z.object({
  /** Parte de las ventas con IVA. Sin IVA es 100 − este valor. */
  participacionConIvaPct: z.number().int().min(0).max(100),
});

export type GuardarParticipacionConIvaInput = z.infer<typeof guardarParticipacionConIvaSchema>;

export const simularMcPondPromedioSchema = z.object({
  /** Parte de las ventas con IVA. Sin IVA es 100 − este valor. */
  participacionConIvaPct: z.number().int().min(0).max(100),
  /** Peso de cada forma × entidad × cuota, el de la grilla al actualizar. */
  participaciones: z.array(
    z.object({
      cxFinId: prismaCuidOrUuidSchema,
      participacionPct: z.number().int().min(0).max(100),
    })
  ),
});

export type SimularMcPondPromedioInput = z.infer<typeof simularMcPondPromedioSchema>;
