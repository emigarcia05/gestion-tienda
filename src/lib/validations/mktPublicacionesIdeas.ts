import { z } from "zod";
import { prismaCuidSchema } from "@/lib/validations/common";
import { nombreMktCatalogoSchema } from "@/lib/validations/mktPublicacionesCatalogo";

const ideaNombreSchema = nombreMktCatalogoSchema;

const ideaResumenSchema = z
  .string()
  .trim()
  .max(10000, "El resumen es demasiado largo.");

/** Detalle de idea: opcional (puede quedar vacío). */
const detalleTextoSchema = z
  .string()
  .trim()
  .max(10000, "El detalle es demasiado largo.");

const tituloIdeaSchema = z
  .string()
  .trim()
  .min(1, "Ingresá un título.")
  .max(200, "El título es demasiado largo.");

export const crearMktIdeaSeccionSchema = z.object({
  nombre: ideaNombreSchema,
  resumen: ideaResumenSchema,
});

export const editarMktIdeaSeccionSchema = z.object({
  id: prismaCuidSchema,
  nombre: ideaNombreSchema,
  resumen: ideaResumenSchema,
});

export const eliminarMktIdeaSeccionSchema = z.object({
  id: prismaCuidSchema,
});

/** Alta: sección + título (obligatorio) + detalle (opcional). */
export const crearMktIdeaDetalleSchema = z.object({
  seccionId: prismaCuidSchema,
  tituloIdea: tituloIdeaSchema,
  detalle: detalleTextoSchema.default(""),
});

export const editarMktIdeaDetalleSchema = z.object({
  id: prismaCuidSchema,
  tituloIdea: tituloIdeaSchema,
  detalle: detalleTextoSchema.default(""),
});

export const eliminarMktIdeaDetalleSchema = z.object({
  id: prismaCuidSchema,
});

export type CrearMktIdeaSeccionInput = z.infer<typeof crearMktIdeaSeccionSchema>;
export type EditarMktIdeaSeccionInput = z.infer<typeof editarMktIdeaSeccionSchema>;
export type CrearMktIdeaDetalleInput = z.infer<typeof crearMktIdeaDetalleSchema>;
export type EditarMktIdeaDetalleInput = z.infer<typeof editarMktIdeaDetalleSchema>;
