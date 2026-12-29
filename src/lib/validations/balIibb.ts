import { z } from "zod";
import {
  ajustarSaldoBalLibroSchema,
  balLibroParamsSchema,
  eliminarAjusteBalLibroSchema,
  registrarPagoBalLibroArcaSchema,
} from "@/lib/validations/balLibroIvaIibb";

/** Query params de Finanzas · Balance · Balance IIBB. Mes y año son opcionales. */
export const balIibbParamsSchema = balLibroParamsSchema;

export const eliminarAjusteBalIibbSchema = eliminarAjusteBalLibroSchema;

/** AJUSTAR SALDO: el saldo real al cierre del mes. La fecha del movimiento es el último día. */
export const ajustarSaldoBalIibbSchema = ajustarSaldoBalLibroSchema;

export type AjustarSaldoBalIibbInput = z.infer<typeof ajustarSaldoBalIibbSchema>;

/** PAGO IIBB: egreso de tesorería y débito negativo del libro. */
export const registrarPagoIibbArcaSchema = registrarPagoBalLibroArcaSchema;

export type RegistrarPagoIibbArcaInput = z.infer<typeof registrarPagoIibbArcaSchema>;
