import { z } from "zod";

/** Medios que acepta una order Point en modo PDV. `qr` no lleva cuotas. */
export const medioPointSchema = z.enum(["debit_card", "credit_card", "qr"]);

const terminalIdSchema = z
  .string()
  .trim()
  .regex(/^[A-Za-z0-9_]{8,80}$/, "La terminal no es válida.");

const referenciaExternaSchema = z
  .string()
  .trim()
  .regex(
    /^[A-Za-z0-9_-]{1,64}$/,
    "La referencia externa admite hasta 64 letras, números, guion y guion bajo."
  );

const orderIdSchema = z
  .string()
  .trim()
  .regex(/^[A-Za-z0-9]{8,64}$/, "La orden no es válida.");

export const crearOrdenPointSchema = z
  .object({
    terminalId: terminalIdSchema,
    referenciaExterna: referenciaExternaSchema,
    montoPesos: z
      .number()
      .int("El monto tiene que ser un entero en pesos.")
      .min(15, "Mercado Pago pide un monto de al menos 15 pesos.")
      .max(99_999_999, "El monto supera el tope de la prueba."),
    medio: medioPointSchema,
    cuotas: z.number().int().min(1).max(99).nullable(),
    costoCuotas: z.enum(["seller", "buyer"]).nullable(),
  })
  .superRefine((value, ctx) => {
    if (value.medio !== "credit_card") {
      if (value.cuotas != null || value.costoCuotas != null) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Las cuotas solo se envían con tarjeta de crédito.",
          path: ["cuotas"],
        });
      }
      return;
    }
    if (value.cuotas == null) {
      if (value.costoCuotas != null) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Sin una cantidad de cuotas no se indica quién paga el costo.",
          path: ["costoCuotas"],
        });
      }
      return;
    }
    if (value.cuotas === 1) {
      if (value.costoCuotas != null) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Una sola cuota no lleva costo de financiación.",
          path: ["costoCuotas"],
        });
      }
      return;
    }
    if (value.costoCuotas == null) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Indicá si el costo de las cuotas lo asume el vendedor o el cliente.",
        path: ["costoCuotas"],
      });
    }
  });

export const consultarOrdenPointSchema = z.object({
  orderId: orderIdSchema,
});

export type CrearOrdenPointInput = z.infer<typeof crearOrdenPointSchema>;
export type ConsultarOrdenPointInput = z.infer<typeof consultarOrdenPointSchema>;
