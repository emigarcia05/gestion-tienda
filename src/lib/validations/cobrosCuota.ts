import { z } from "zod";
import { prismaCuidOrUuidSchema } from "@/lib/validations/common";

/** Nombre de la cuota. Se guarda en `cobros_cuotas.cuotas`, MAYÚSCULAS es-AR. */
const nombreCuotaSchema = z
  .string()
  .trim()
  .min(1, "Ingresá un nombre.")
  .max(60, "El nombre es demasiado largo.")
  .transform((value) => value.replace(/\s+/g, " ").toLocaleUpperCase("es-AR"))
  .refine((value) => value.length > 0, "Ingresá un nombre.");

/** `cobros_cuotas.numero`. Entero >= 1. */
const cantCuotasSchema = z.coerce
  .number()
  .int("La cantidad tiene que ser un entero.")
  .min(1, "La cantidad tiene que ser 1 o más.");

export const crearCobrosCuotaSchema = z.object({
  nombre: nombreCuotaSchema,
  cantCuotas: cantCuotasSchema,
});

export const editarCobrosCuotaSchema = z.object({
  id: prismaCuidOrUuidSchema,
  nombre: nombreCuotaSchema,
  cantCuotas: cantCuotasSchema,
});

export const eliminarCobrosCuotaSchema = z.object({
  id: prismaCuidOrUuidSchema,
});

export type CrearCobrosCuotaInput = z.infer<typeof crearCobrosCuotaSchema>;
export type EditarCobrosCuotaInput = z.infer<typeof editarCobrosCuotaSchema>;
export type EliminarCobrosCuotaInput = z.infer<typeof eliminarCobrosCuotaSchema>;
