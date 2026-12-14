import { z } from "zod";
import {
  cantidadUnDecimalNoNegativaSchema,
  cantidadUnDecimalPositivaSchema,
  cantidadUnDecimalSchema,
} from "@/lib/cantidadUnDecimal";
import {
  listaPreciosCodTiendaSchema,
  prismaCuidSchema,
} from "@/lib/validations/common";
import {
  idPersonalSchema,
  sucursalPorDefectoSchema,
} from "@/lib/validations/globalPersonal";

const motivoSchema = z
  .string()
  .trim()
  .max(500, "El motivo es demasiado largo.")
  .optional()
  .transform((v) => (v ? v : undefined));

const comentarioSchema = z
  .string()
  .trim()
  .max(500, "El comentario es demasiado largo.")
  .optional()
  .transform((v) => (v ? v : undefined));

export const crearStockTransferenciaSchema = z
  .object({
    origenCodigo: sucursalPorDefectoSchema,
    destinoCodigo: sucursalPorDefectoSchema,
    personalId: idPersonalSchema,
    items: z
      .array(
        z.object({
          codItem: listaPreciosCodTiendaSchema,
          cantidad: cantidadUnDecimalPositivaSchema,
        })
      )
      .min(1, "No hay ítems para transferir.")
      .max(2000),
  })
  .superRefine((v, ctx) => {
    if (v.origenCodigo === v.destinoCodigo) {
      ctx.addIssue({
        code: "custom",
        message: "Origen y destino deben ser distintos.",
        path: ["destinoCodigo"],
      });
    }
    const codigos = new Set<string>();
    for (const item of v.items) {
      if (codigos.has(item.codItem)) {
        ctx.addIssue({
          code: "custom",
          message: `Ítem repetido: ${item.codItem}.`,
          path: ["items"],
        });
        return;
      }
      codigos.add(item.codItem);
    }
  });

export const aceptarStockTransferenciaSchema = z.object({
  personalId: idPersonalSchema,
  comentario: comentarioSchema,
  items: z
    .array(
      z.object({
        itemId: prismaCuidSchema.optional(),
        codItem: listaPreciosCodTiendaSchema,
        cantidadConfirmada: cantidadUnDecimalNoNegativaSchema,
      })
    )
    .min(1, "No hay ítems para aceptar.")
    .max(2000)
    .superRefine((items, ctx) => {
      const vistos = new Set<string>();
      for (const item of items) {
        if (vistos.has(item.codItem)) {
          ctx.addIssue({
            code: "custom",
            message: `Ítem repetido: ${item.codItem}.`,
            path: ["items"],
          });
          return;
        }
        vistos.add(item.codItem);
      }
    }),
});

export const resolverStockTransferenciaSchema = z.object({
  personalId: idPersonalSchema,
  motivo: motivoSchema,
});

export const notificacionesSucursalSchema = z.object({
  sucursalCodigo: sucursalPorDefectoSchema,
});

export const marcarNotificacionLeidaSchema = z.object({
  personalId: idPersonalSchema,
  /** true: cierra el aviso. false: solo saca el cartel de una importante. */
  resolver: z.boolean().optional(),
});

export const detalleConfirmacionStockQuerySchema = z.object({
  personalId: idPersonalSchema,
});

export const confirmarStockNotificacionSchema = z.object({
  personalId: idPersonalSchema,
  /** Un saldo por ítem del pedido. OK envía el stock mostrado; el cesto envía 0. */
  items: z
    .array(
      z.object({
        codTienda: z.string().trim().min(1),
        cantidad: cantidadUnDecimalSchema,
      })
    )
    .min(1)
    .max(100),
});

export const reservarStockNotificacionSchema = z.object({
  personalId: idPersonalSchema,
  /** Una cantidad por ítem. Solo se envían las filas con cantidad mayor a 0. */
  items: z
    .array(
      z.object({
        codTienda: z.string().trim().min(1),
        cantidad: cantidadUnDecimalPositivaSchema,
      })
    )
    .min(1)
    .max(100),
});

export type CrearStockTransferenciaInput = z.infer<typeof crearStockTransferenciaSchema>;
export type AceptarStockTransferenciaInput = z.infer<typeof aceptarStockTransferenciaSchema>;
export type ResolverStockTransferenciaInput = z.infer<typeof resolverStockTransferenciaSchema>;
