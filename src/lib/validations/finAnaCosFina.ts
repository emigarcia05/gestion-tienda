import { z } from "zod";
import { prismaCuidSchema } from "@/lib/validations/common";
import { porcentajeListaPreciosSchema } from "@/lib/validations/listaPrecios";

const porcentajeFinAnaCosFinaSchema = porcentajeListaPreciosSchema;

export const actualizarFinAnaCosFinaCamposSchema = z
  .object({
    habilitado: z.boolean().optional(),
    impCheque: z.boolean().optional(),
    diasAcreditacion: z.number().int().min(0).max(999).nullable().optional(),
    arancel: porcentajeFinAnaCosFinaSchema.optional(),
    costoFinanciero: porcentajeFinAnaCosFinaSchema.optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, "Debe indicar al menos un campo a actualizar.");

export const actualizarFinAnaCosFinaSchema = z.object({
  id: prismaCuidSchema,
  campos: actualizarFinAnaCosFinaCamposSchema,
});

export type ActualizarFinAnaCosFinaInput = z.infer<typeof actualizarFinAnaCosFinaSchema>;
