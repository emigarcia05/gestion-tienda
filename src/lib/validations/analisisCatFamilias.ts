import { z } from "zod";
import { TERMINACIONES_PROD_LISTA } from "@/lib/prodListaTerminacion";
import { listaPreciosCodTiendaSchema, prismaCuidSchema, prismaIdSchema } from "@/lib/validations/common";

/**
 * Rubro, subrubro, familia y presentación: CUID de Prisma o UUID del backfill SQL.
 * `prod_calidad` es semilla fija y no entra en este esquema.
 */
const catalogoIdSchema = prismaIdSchema;

/** Id de `prod_calidad` (semilla fija, no es un cuid de Prisma). */
const calidadIdSchema = z.string().trim().min(1).max(40);

export const subrubrosAnalisisCatSchema = z.object({
  rubroId: catalogoIdSchema,
});

export const familiasDisponiblesAnalisisCatSchema = z.object({
  rubroId: catalogoIdSchema,
  subrubroId: catalogoIdSchema,
});

export const familiasPrioridadAnalisisCatSchema = familiasDisponiblesAnalisisCatSchema.extend({
  calidadId: calidadIdSchema,
});

export const asignarFamiliaCalidadSchema = familiasPrioridadAnalisisCatSchema.extend({
  familiaId: catalogoIdSchema,
});

export const quitarFamiliaCalidadSchema = z.object({
  familiaId: catalogoIdSchema,
});

const codExtProveedorSchema = z.string().trim().min(1).max(160);

export const buscarItemsCompraAnalisisCatSchema = z.object({
  combinacionId: catalogoIdSchema,
  q: z.string().trim().max(80).default(""),
  proveedorId: catalogoIdSchema.optional(),
  marca: z.string().trim().min(1).max(240).optional(),
});

export const filtrosItemCompraAnalisisCatSchema = z.object({
  proveedorId: catalogoIdSchema.optional(),
});

export const listarItemsCompraAnalisisCatSchema = z.object({
  combinacionId: catalogoIdSchema,
});

export const asignarItemCompraAnalisisCatSchema = z.object({
  combinacionId: catalogoIdSchema,
  codExt: codExtProveedorSchema,
  presentacionId: catalogoIdSchema,
});

export const quitarItemCompraAnalisisCatSchema = z.object({
  combinacionId: catalogoIdSchema,
  codExt: codExtProveedorSchema,
});

export const guardarPxRefCompraAnalisisCatSchema = z.object({
  combinacionId: catalogoIdSchema,
  codTienda: listaPreciosCodTiendaSchema,
  competenciaId: prismaCuidSchema,
});

export const fijarPrioridadEstrategicaSchema = z.object({
  familiaId: catalogoIdSchema,
  prioridad: z.number().int().min(1).max(999).nullable(),
});

export const presentacionesFamiliaSchema = z.object({
  familiaId: catalogoIdSchema,
});

export const itemsFamiliaPresentacionSchema = z.object({
  familiaId: catalogoIdSchema,
  presentacionId: catalogoIdSchema,
});

const atributoOpcionalSchema = catalogoIdSchema.nullable().optional();

export const crearCombinacionAnalisisCatSchema = z.object({
  rubroId: catalogoIdSchema,
  subrubroId: atributoOpcionalSchema,
  colorId: atributoOpcionalSchema,
  terminacion: z.enum(TERMINACIONES_PROD_LISTA).nullable().optional(),
  calidadId: calidadIdSchema.nullable().optional(),
});

export const quitarCombinacionAnalisisCatSchema = z.object({
  id: catalogoIdSchema,
});

export const editarCombinacionAnalisisCatSchema = crearCombinacionAnalisisCatSchema.extend({
  id: catalogoIdSchema,
  /** Solo Comp. Para Compra. Ausente en Comp. Para Vta.: no toca las presentaciones. */
  presentacionIds: z.array(catalogoIdSchema).max(40).optional(),
});
