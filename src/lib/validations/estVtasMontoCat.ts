import { z } from "zod";
import { prismaCuidSchema } from "@/lib/validations/common";

const nombreSchema = z
  .string()
  .trim()
  .min(1, "Ingresá un nombre de categoría.")
  .max(80, "El nombre es demasiado largo.");

const pesosSchema = z
  .number()
  .int("El monto tiene que ser un entero.")
  .min(0, "El monto no puede ser negativo.")
  .max(2_000_000_000, "El monto es demasiado grande.");

function exigirHastaMayor(
  rango: { desde: number; hasta: number },
  ctx: z.RefinementCtx
): void {
  if (rango.hasta <= rango.desde) {
    ctx.addIssue({
      code: "custom",
      message: "HASTA tiene que ser mayor que DESDE.",
      path: ["hasta"],
    });
  }
}

export const crearEstVtasMontoCatSchema = z
  .object({
    nombre: nombreSchema,
    desde: pesosSchema,
    hasta: pesosSchema,
  })
  .superRefine(exigirHastaMayor);

export const editarEstVtasMontoCatSchema = z
  .object({
    id: prismaCuidSchema,
    nombre: nombreSchema,
    desde: pesosSchema,
    hasta: pesosSchema,
  })
  .superRefine(exigirHastaMayor);

export const eliminarEstVtasMontoCatSchema = z.object({
  id: prismaCuidSchema,
});

export const reemplazarEstVtasMontoCatSchema = z.object({
  categorias: z
    .array(
      z
        .object({
          id: prismaCuidSchema.optional(),
          nombre: nombreSchema,
          desde: pesosSchema,
          hasta: pesosSchema,
        })
        .superRefine(exigirHastaMayor)
    )
    .min(1, "Ingresá al menos una categoría."),
});

export type ReemplazarEstVtasMontoCatInput = z.infer<typeof reemplazarEstVtasMontoCatSchema>;

export type CrearEstVtasMontoCatInput = z.infer<typeof crearEstVtasMontoCatSchema>;
export type EditarEstVtasMontoCatInput = z.infer<typeof editarEstVtasMontoCatSchema>;
