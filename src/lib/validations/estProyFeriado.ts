import { z } from "zod";
import { fechaIsoIngresaSchema } from "@/lib/validations/balLibroIvaIibb";
import { prismaCuidSchema } from "@/lib/validations/common";

const fechaIsoSchema = fechaIsoIngresaSchema;

const nombreSchema = z
  .string()
  .trim()
  .min(1, "Ingresá el nombre del feriado.")
  .max(80, "El nombre es demasiado largo.");

export const aperturaFeriadoProyeccionSchema = z.enum(["medio_dia", "cerrado"], {
  message: "Elegí si el feriado es medio día o cerrado.",
});

export const crearEstProyFeriadoSchema = z.object({
  fechaIso: fechaIsoSchema,
  nombre: nombreSchema,
  apertura: aperturaFeriadoProyeccionSchema,
});

export const editarEstProyFeriadoSchema = z.object({
  id: prismaCuidSchema,
  fechaIso: fechaIsoSchema,
  nombre: nombreSchema,
  apertura: aperturaFeriadoProyeccionSchema,
});

export const eliminarEstProyFeriadoSchema = z.object({
  id: prismaCuidSchema,
});

export type CrearEstProyFeriadoInput = z.infer<typeof crearEstProyFeriadoSchema>;
export type EditarEstProyFeriadoInput = z.infer<typeof editarEstProyFeriadoSchema>;
