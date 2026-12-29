import { z } from "zod";
import { nombreIngresaMax200Schema, prismaCuidSchema } from "@/lib/validations/common";

export const nombreMktCatalogoSchema = nombreIngresaMax200Schema;

export const descripcionMktSchema = z
  .string()
  .trim()
  .max(10000, "La descripción es demasiado larga.");

export const crearMktCatalogoNombreSchema = z.object({
  nombre: nombreMktCatalogoSchema,
});

export const editarMktCatalogoNombreSchema = z.object({
  id: prismaCuidSchema,
  nombre: nombreMktCatalogoSchema,
});

export const eliminarMktCatalogoNombreSchema = z.object({
  id: prismaCuidSchema,
});

export type CrearMktCatalogoNombreInput = z.infer<typeof crearMktCatalogoNombreSchema>;
export type EditarMktCatalogoNombreInput = z.infer<typeof editarMktCatalogoNombreSchema>;
