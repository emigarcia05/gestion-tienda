import { z } from "zod";
import { prismaCuidSchema } from "@/lib/validations/common";

/** Id de `prod_calidad` (semilla fija, no es un cuid de Prisma). */
const calidadIdSchema = z.string().trim().min(1).max(40);

export const subrubrosAnalisisCatSchema = z.object({
  rubroId: prismaCuidSchema,
});

export const familiasDisponiblesAnalisisCatSchema = z.object({
  rubroId: prismaCuidSchema,
  subrubroId: prismaCuidSchema,
});

export const familiasPrioridadAnalisisCatSchema = familiasDisponiblesAnalisisCatSchema.extend({
  calidadId: calidadIdSchema,
});

export const asignarFamiliaCalidadSchema = familiasPrioridadAnalisisCatSchema.extend({
  familiaId: prismaCuidSchema,
});

export const quitarFamiliaCalidadSchema = z.object({
  familiaId: prismaCuidSchema,
});

export const moverFamiliaCalidadSchema = z.object({
  familiaId: prismaCuidSchema,
  direccion: z.enum(["subir", "bajar"]),
});

export const presentacionesFamiliaSchema = z.object({
  familiaId: prismaCuidSchema,
});

export const itemsFamiliaPresentacionSchema = z.object({
  familiaId: prismaCuidSchema,
  presentacionId: prismaCuidSchema,
});

export const crearCombinacionAnalisisCatSchema = z.object({
  rubroId: prismaCuidSchema,
  subrubroId: prismaCuidSchema,
  calidadId: calidadIdSchema,
});

export const quitarCombinacionAnalisisCatSchema = z.object({
  id: prismaCuidSchema,
});
