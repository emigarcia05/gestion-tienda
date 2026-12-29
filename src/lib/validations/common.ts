import { z } from "zod";
import { montoArCentsEsPesoEntero } from "@/lib/montoArMask";

/** Un solo UUID (Prisma/crypto id). */
export const uuidSchema = z.string().uuid("ID inválido.");

/** ID `cuid()` típico de modelos como `Proveedor`. */
export const prismaCuidSchema = z.string().cuid("ID inválido.");

/**
 * FK string aceptada como **UUID** (filas legacy, p. ej. `sucursales.id`) o **CUID** (default Prisma).
 */
export const prismaCuidOrUuidSchema = z.union([
  z.string().uuid("ID inválido."),
  z.string().cuid("ID inválido."),
]);

function emptyFkToNull(value: unknown): unknown {
  return value === "" || value === undefined ? null : value;
}

/** FK Prisma requerida: CUID (altas nuevas) o UUID (filas legacy). */
export const prismaIdSchema = prismaCuidOrUuidSchema;

/**
 * FK Prisma opcional (`null` = comodín en reglas, etc.).
 * Acepta CUID o UUID; normaliza `""` → `null`.
 */
export const prismaIdOptionalNullableSchema = z.preprocess(
  emptyFkToNull,
  prismaCuidOrUuidSchema.nullable().optional()
);

/**
 * `sucursales.id`: CUID, UUID, o id fijo de seed **CORPORATIVO** (`suc_corporativo`, migración `20260418150000_seed_sucursal_corporativo`).
 */
export const globalSucursalIdSchema = z.union([
  z.string().uuid("ID inválido."),
  z.string().cuid("ID inválido."),
  z.literal("suc_corporativo"),
]);

/** Clave natural `proveedores_prod_lista.cod_ext`. */
export const listaPreciosCodExtSchema = z
  .string()
  .min(1, "Cód. externo inválido.")
  .max(200, "Cód. externo demasiado largo.");

/** Lista no vacía de `cod_ext` (p. ej. edición masiva lista proveedor). */
export const listaPreciosCodExtListSchema = z
  .array(listaPreciosCodExtSchema)
  .min(1, "Al menos un código es requerido.");

/** Monto de un cobro / pago en centavos: positivo y en pesos enteros (múltiplo de 100). */
export function montoPesoEnteroCentsSchema(mensajeRequerido: string) {
  return z
    .number()
    .int()
    .positive(mensajeRequerido)
    .refine(montoArCentsEsPesoEntero, "El monto debe ser en pesos enteros, sin centavos.");
}

/** Clave natural `prod_lista.cod_tienda`. */
export const listaPreciosCodTiendaSchema = z
  .string()
  .min(1, "Cód. tienda inválido.")
  .max(200, "Cód. tienda demasiado largo.");

/** Fecha `YYYY-MM-DD` sin validar el día gregoriano. */
export const fechaIsoYmdSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Fecha inválida (use YYYY-MM-DD).");

/** Nombre recortado, obligatorio, hasta 200 caracteres. */
export const nombreIngresaMax200Schema = z
  .string()
  .trim()
  .min(1, "Ingresá un nombre.")
  .max(200, "El nombre es demasiado largo.");

/** Nombre recortado, obligatorio, hasta 120 caracteres. */
export const nombreIngresaMax120Schema = z
  .string()
  .trim()
  .min(1, "Ingresá un nombre.")
  .max(120, "El nombre es demasiado largo.");

/** Nombre recortado, obligatorio, hasta 200 caracteres. Mensaje «Ingresá el nombre.» */
export const nombreIngresaElNombreMax200Schema = z
  .string()
  .trim()
  .min(1, "Ingresá el nombre.")
  .max(200, "El nombre es demasiado largo.");

/** Vacío = sin URL; si hay texto, debe ser http(s). */
export const urlHttpOpcionalSchema = z
  .string()
  .trim()
  .max(2048, "La URL es demasiado larga.")
  .refine(
    (s) => s === "" || /^https?:\/\//i.test(s),
    "Ingresá una URL válida (http/https)."
  );

