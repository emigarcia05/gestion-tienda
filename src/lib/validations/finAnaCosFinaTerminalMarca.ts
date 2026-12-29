import { z } from "zod";
import { nombreIngresaMax200Schema, prismaCuidOrUuidSchema } from "@/lib/validations/common";

const nombreMarcaSchema = nombreIngresaMax200Schema;

export const crearFinAnaCosFinaTerminalMarcaSchema = z.object({
  nombre: nombreMarcaSchema,
  habilitada: z.boolean().default(true),
});

export const editarFinAnaCosFinaTerminalMarcaSchema = z.object({
  id: prismaCuidOrUuidSchema,
  nombre: nombreMarcaSchema,
  habilitada: z.boolean(),
});

export const eliminarFinAnaCosFinaTerminalMarcaSchema = z.object({
  id: prismaCuidOrUuidSchema,
});

export type CrearFinAnaCosFinaTerminalMarcaInput = z.infer<
  typeof crearFinAnaCosFinaTerminalMarcaSchema
>;
export type EditarFinAnaCosFinaTerminalMarcaInput = z.infer<
  typeof editarFinAnaCosFinaTerminalMarcaSchema
>;
