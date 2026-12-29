import { z } from "zod";
import { nombreIngresaMax200Schema, prismaCuidOrUuidSchema } from "@/lib/validations/common";

const nombreTesoreriaTitularSchema = nombreIngresaMax200Schema;

export const crearTesoreriaTitularSchema = z.object({
  nombre: nombreTesoreriaTitularSchema,
});

export const editarTesoreriaTitularSchema = z.object({
  id: prismaCuidOrUuidSchema,
  nombre: nombreTesoreriaTitularSchema,
});

export const eliminarTesoreriaTitularSchema = z.object({
  id: prismaCuidOrUuidSchema,
});
