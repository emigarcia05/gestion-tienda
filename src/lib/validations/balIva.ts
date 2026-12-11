import { z } from "zod";
import { prismaCuidSchema } from "@/lib/validations/common";

/** Query params de Finanzas · Balance · Balance IVA. El mes es opcional; el año, si falta, es el año en curso. */
export const balIvaParamsSchema = z.object({
  mes: z.string().trim().optional(),
  anio: z.string().trim().optional(),
});

export type BalIvaParams = z.infer<typeof balIvaParamsSchema>;

export const COLUMNAS_AJUSTE_BAL_IVA = ["DEBITO", "CREDITO"] as const;
export type ColumnaAjusteBalIva = (typeof COLUMNAS_AJUSTE_BAL_IVA)[number];

/** Botón AJUSTE SALDO: fila AJUSTE en DÉBITO o CRÉDITO por un monto entero positivo. */
export const crearAjusteBalIvaSchema = z.object({
  fechaIso: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Ingresá la fecha."),
  columna: z.enum(COLUMNAS_AJUSTE_BAL_IVA, { message: "Elegí DÉBITO o CRÉDITO." }),
  monto: z
    .number({ message: "Ingresá el monto." })
    .int("El monto debe ser un número entero.")
    .positive("El monto debe ser mayor a 0.")
    .max(999_999_999_999, "Monto demasiado grande."),
});

export type CrearAjusteBalIvaInput = z.infer<typeof crearAjusteBalIvaSchema>;

export const eliminarAjusteBalIvaSchema = z.object({ id: prismaCuidSchema });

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
export const ajustarSaldoBalIvaSchema = z.object({
  mes: z.number().int().min(1).max(12),
  anio: z.number().int().min(2000).max(2100),
  saldoReal: z
    .number({ message: "Ingresá el saldo real." })
    .int("El saldo debe ser un número entero.")
    .min(-999_999_999_999, "Saldo demasiado chico.")
    .max(999_999_999_999, "Saldo demasiado grande."),
});

export type AjustarSaldoBalIvaInput = z.infer<typeof ajustarSaldoBalIvaSchema>;

/** PAGO IVA: egreso de tesorería y crédito del libro. */
export const registrarPagoIvaArcaSchema = z.object({
  fechaIso: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Ingresá la fecha."),
  cajaId: prismaCuidSchema,
  monto: z
    .number({ message: "Ingresá el monto." })
    .int("El monto debe ser un número entero.")
    .positive("El monto debe ser mayor a 0.")
    .max(2_000_000_000, "Monto demasiado grande."),
});

export type RegistrarPagoIvaArcaInput = z.infer<typeof registrarPagoIvaArcaSchema>;
