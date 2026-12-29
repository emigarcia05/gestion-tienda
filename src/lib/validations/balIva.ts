import { z } from "zod";
import {
  ajustarSaldoBalLibroSchema,
  balLibroParamsSchema,
  eliminarAjusteBalLibroSchema,
  registrarPagoBalLibroArcaSchema,
} from "@/lib/validations/balLibroIvaIibb";

/** Query params de Finanzas · Balance · Balance IVA. El mes es opcional; el año, si falta, es el año en curso. */
export const balIvaParamsSchema = balLibroParamsSchema;

export const eliminarAjusteBalIvaSchema = eliminarAjusteBalLibroSchema;

const pctRelacionObjetivoBalIva = z
  .number({ message: "Ingresá el porcentaje." })
  .int("El porcentaje debe ser un número entero.")
  .min(-100, "El porcentaje no puede ser menor a -100.")
  .max(100, "El porcentaje no puede ser mayor a 100.");

/** RELACIÓN OBJETIVO: mínimo y máximo, enteros de −100 a 100. */
export const guardarRelacionObjetivoBalIvaSchema = z
  .object({
    minimoPct: pctRelacionObjetivoBalIva,
    maximoPct: pctRelacionObjetivoBalIva,
  })
  .refine((valor) => valor.minimoPct <= valor.maximoPct, {
    message: "El mínimo no puede ser mayor que el máximo.",
  });

export type GuardarRelacionObjetivoBalIvaInput = z.infer<typeof guardarRelacionObjetivoBalIvaSchema>;

/** AJUSTAR SALDO: el saldo real al cierre del mes. La fecha del movimiento es el último día. */
export const ajustarSaldoBalIvaSchema = ajustarSaldoBalLibroSchema;

export type AjustarSaldoBalIvaInput = z.infer<typeof ajustarSaldoBalIvaSchema>;

/** PAGO IVA: egreso de tesorería y crédito del libro. */
export const registrarPagoIvaArcaSchema = registrarPagoBalLibroArcaSchema;

export type RegistrarPagoIvaArcaInput = z.infer<typeof registrarPagoIvaArcaSchema>;
