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
});

export const editarCobrosMetodoSchema = z.object({
  id: prismaCuidOrUuidSchema,
  nombre: nombreCobrosMetodoSchema,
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

const cuotaFormaPagoSchema = z.object({
  numero: z.number().int().min(0).max(99),
  metodoIds: z.array(prismaCuidOrUuidSchema).min(1, "Elegí al menos un método en la cuota."),
});

function exigirEntidadYCuotas(
  data: {
    alias: boolean;
    aceptaCuotas: boolean;
    entidadIds: string[];
    cuotas: { numero: number; metodoIds: string[] }[];
  },
  ctx: z.RefinementCtx
): void {
  if ((data.alias || data.aceptaCuotas) && data.entidadIds.length === 0) {
    ctx.addIssue({
      code: "custom",
      message: "Si la forma tiene alias o acepta cuotas, elegí al menos una entidad.",
    });
  }
  if (!data.aceptaCuotas) return;
  if (data.cuotas.length === 0) {
    ctx.addIssue({
      code: "custom",
      message: "Si acepta cuotas, configurá al menos una.",
      path: ["cuotas"],
    });
    return;
  }
  const cantidades = new Set<number>();
  data.cuotas.forEach((cuota, index) => {
    if (cantidades.has(cuota.numero)) {
      ctx.addIssue({
        code: "custom",
        message: "Hay dos cuotas con la misma cantidad.",
        path: ["cuotas", index, "numero"],
      });
    }
    cantidades.add(cuota.numero);
    if (new Set(cuota.metodoIds).size !== cuota.metodoIds.length) {
      ctx.addIssue({
        code: "custom",
        message: "Hay métodos duplicados en la cuota.",
        path: ["cuotas", index, "metodoIds"],
      });
    }
  });
}

const parametrosFormaPagoSchema = {
  nombre: nombreFinAnaCosFinaPagoSchema,
  entidadIds: entidadIdsFormaPagoSchema,
  /** `cobros_forma_pago.alias`. */
  alias: z.boolean().default(false),
  /** `cobros_forma_pago.acepta_cuotas`. */
  aceptaCuotas: z.boolean().default(false),
  /** Vacío si `aceptaCuotas` es false. */
  cuotas: z.array(cuotaFormaPagoSchema).max(24).default([]),
};

export const crearFinAnaCosFinaPagoSchema = z
  .object(parametrosFormaPagoSchema)
  .superRefine(exigirEntidadYCuotas);

export const editarFinAnaCosFinaPagoSchema = z
  .object({
    id: prismaCuidOrUuidSchema,
    ...parametrosFormaPagoSchema,
  })
  .superRefine(exigirEntidadYCuotas);

export const eliminarFinAnaCosFinaPagoSchema = z.object({
  id: prismaCuidOrUuidSchema,
});

export type CrearFinAnaCosFinaPagoInput = z.infer<typeof crearFinAnaCosFinaPagoSchema>;
export type EditarFinAnaCosFinaPagoInput = z.infer<typeof editarFinAnaCosFinaPagoSchema>;
export type EliminarFinAnaCosFinaPagoInput = z.infer<typeof eliminarFinAnaCosFinaPagoSchema>;
