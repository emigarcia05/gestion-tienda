import { z } from "zod";
import { parseIsoYmdParts } from "@/lib/fechaArgentina";
import { fechaIsoYmdSchema, prismaCuidSchema, urlHttpOpcionalSchema } from "@/lib/validations/common";

const isoYmdSchema = fechaIsoYmdSchema.refine(
  (s) => parseIsoYmdParts(s) != null,
  "Fecha de calendario inválida."
);

/** Vacío = sin contenido; si hay texto, debe ser URL http(s). */
const contenidoUrlSchema = urlHttpOpcionalSchema;

const redIdsSchema = z
  .array(prismaCuidSchema)
  .min(1, "Seleccioná al menos una red.");

export const crearMktPublicacionSchema = z.object({
  fechaIso: isoYmdSchema,
  contenidoUrl: contenidoUrlSchema,
  redIds: redIdsSchema,
  tipoContenidoId: prismaCuidSchema,
  ideaDetalleId: prismaCuidSchema,
});

export const editarMktPublicacionSchema = z.object({
  id: prismaCuidSchema,
  fechaIso: isoYmdSchema,
  contenidoUrl: contenidoUrlSchema,
  redIds: redIdsSchema,
  tipoContenidoId: prismaCuidSchema,
  ideaDetalleId: prismaCuidSchema,
});

export const eliminarMktPublicacionSchema = z.object({
  id: prismaCuidSchema,
});

export type CrearMktPublicacionInput = z.infer<typeof crearMktPublicacionSchema>;
export type EditarMktPublicacionInput = z.infer<typeof editarMktPublicacionSchema>;
