import { z } from "zod";
import { prismaCuidSchema } from "@/lib/validations/common";

/** Fecha `YYYY-MM-DD` con el mensaje de carga. */
export const fechaIsoIngresaSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Ingresá la fecha.");

/** Query params de Balance IVA y Balance IIBB. */
export const balLibroParamsSchema = z.object({
  mes: z.string().trim().optional(),
  anio: z.string().trim().optional(),
});

export const eliminarAjusteBalLibroSchema = z.object({ id: prismaCuidSchema });

/** AJUSTAR SALDO: el saldo real al cierre del mes. La fecha del movimiento es el último día. */
export const ajustarSaldoBalLibroSchema = z.object({
  mes: z.number().int().min(1).max(12),
  anio: z.number().int().min(2000).max(2100),
  saldoReal: z
    .number({ message: "Ingresá el saldo real." })
    .int("El saldo debe ser un número entero.")
    .min(-999_999_999_999, "Saldo demasiado chico.")
    .max(999_999_999_999, "Saldo demasiado grande."),
});

/** PAGO IVA / PAGO IIBB: egreso de tesorería. */
export const registrarPagoBalLibroArcaSchema = z.object({
  fechaIso: fechaIsoIngresaSchema,
  cajaId: prismaCuidSchema,
  monto: z
    .number({ message: "Ingresá el monto." })
    .int("El monto debe ser un número entero.")
    .positive("El monto debe ser mayor a 0.")
    .max(2_000_000_000, "Monto demasiado grande."),
});
