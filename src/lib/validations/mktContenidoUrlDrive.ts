import { z } from "zod";
import { prismaCuidSchema } from "@/lib/validations/common";
import {
  descripcionMktSchema,
  nombreMktCatalogoSchema,
} from "@/lib/validations/mktPublicacionesCatalogo";

const nombreSchema = nombreMktCatalogoSchema;

const descripcionSchema = descripcionMktSchema;

const urlSchema = z
  .string()
  .trim()
  .min(1, "Ingresá la URL.")
  .max(2048, "La URL es demasiado larga.")
  .refine((s) => /^https?:\/\//i.test(s), "Ingresá una URL válida (http/https).");

export const crearMktContenidoUrlDriveSchema = z.object({
  nombre: nombreSchema,
  descripcion: descripcionSchema,
  url: urlSchema,
  tipoId: prismaCuidSchema,
});

export const editarMktContenidoUrlDriveSchema = z.object({
  id: prismaCuidSchema,
  nombre: nombreSchema,
  descripcion: descripcionSchema,
  url: urlSchema,
  tipoId: prismaCuidSchema,
});

export const eliminarMktContenidoUrlDriveSchema = z.object({
  id: prismaCuidSchema,
});

export type CrearMktContenidoUrlDriveInput = z.infer<typeof crearMktContenidoUrlDriveSchema>;
export type EditarMktContenidoUrlDriveInput = z.infer<typeof editarMktContenidoUrlDriveSchema>;
