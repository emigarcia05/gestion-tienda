import { z } from "zod";
import { prismaCuidOrUuidSchema } from "@/lib/validations/common";

const nombreCobrosMetodoSchema = z
  .string()
  .trim()
  .min(1, "Ingresá un nombre.")
  .max(120, "El nombre es demasiado largo.")
  .transform((value) => value.replace(/\s+/g, " ").toLocaleUpperCase("es-AR"));

export const crearCobrosMetodoSchema = z.object({
  nombre: nombreCobrosMetodoSchema,
  entidadId: prismaCuidOrUuidSchema,
});

export const editarCobrosMetodoSchema = z.object({
  id: prismaCuidOrUuidSchema,
  nombre: nombreCobrosMetodoSchema,
  entidadId: prismaCuidOrUuidSchema,
});

export const eliminarCobrosMetodoSchema = z.object({
  id: prismaCuidOrUuidSchema,
});

export type CrearCobrosMetodoInput = z.infer<typeof crearCobrosMetodoSchema>;
export type EditarCobrosMetodoInput = z.infer<typeof editarCobrosMetodoSchema>;
export type EliminarCobrosMetodoInput = z.infer<typeof eliminarCobrosMetodoSchema>;

const nombreFinAnaCosFinaPagoSchema = z
  .string()
  .trim()
  .min(1, "Ingresá un nombre.")
  .max(120, "El nombre es demasiado largo.");

const entidadIdsFormaPagoSchema = z
  .array(prismaCuidOrUuidSchema)
  .superRefine((ids, ctx) => {
    if (new Set(ids).size !== ids.length) {
      ctx.addIssue({
        code: "custom",
        message: "Hay entidades duplicadas.",
      });
    }
  });

function exigirEntidadSiAliasOCuotas(
  data: { alias: boolean; aceptaCuotas: boolean; entidadIds: string[] },
  ctx: z.RefinementCtx
): void {
  if ((data.alias || data.aceptaCuotas) && data.entidadIds.length === 0) {
    ctx.addIssue({
      code: "custom",
      message: "Si la forma tiene alias o acepta cuotas, elegí al menos una entidad.",
    });
  }
}

const parametrosFormaPagoSchema = {
  nombre: nombreFinAnaCosFinaPagoSchema,
  entidadIds: entidadIdsFormaPagoSchema,
  /** `cobros_forma_pago.alias`. */
  alias: z.boolean().default(false),
  /** `cobros_forma_pago.acepta_cuotas`. */
  aceptaCuotas: z.boolean().default(false),
};

export const crearFinAnaCosFinaPagoSchema = z
  .object(parametrosFormaPagoSchema)
  .superRefine(exigirEntidadSiAliasOCuotas);

export const editarFinAnaCosFinaPagoSchema = z
  .object({
    id: prismaCuidOrUuidSchema,
    ...parametrosFormaPagoSchema,
  })
  .superRefine(exigirEntidadSiAliasOCuotas);

export const eliminarFinAnaCosFinaPagoSchema = z.object({
  id: prismaCuidOrUuidSchema,
});

export type CrearFinAnaCosFinaPagoInput = z.infer<typeof crearFinAnaCosFinaPagoSchema>;
export type EditarFinAnaCosFinaPagoInput = z.infer<typeof editarFinAnaCosFinaPagoSchema>;
export type EliminarFinAnaCosFinaPagoInput = z.infer<typeof eliminarFinAnaCosFinaPagoSchema>;
