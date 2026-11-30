import { z } from "zod";
import {
  PLAZOS_PAGO_DIAS_PERMITIDOS,
  PLAZOS_PAGO_DIAS_PERMITIDOS_LABEL,
} from "@/lib/comprobanteCuotasPlazoPago";

const whatsappSchema = z
  .string()
  .optional()
  .default("")
  .transform((s) => (s ?? "").trim().replace(/\D/g, ""))
  .refine((v) => v.length === 0 || (v.length >= 10 && v.length <= 15), "WhatsApp: 10 a 15 dígitos (internacional sin +).")
  .transform((v) => (v === "" ? null : v));

/** Vacío → null. Si hay texto, número > 0 con hasta 6 decimales. El default 1 se aplica al guardar si no es mercadería. */
const coeficienteTintometricoSchema = z
  .string()
  .optional()
  .default("")
  .transform((s) => (s ?? "").trim().replace(/\s+/g, "").replace(",", "."))
  .superRefine((s, ctx) => {
    if (s === "") return;
    if (!/^(\d+)(\.\d{1,6})?$/.test(s)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Coef. Tintométrico inválido (hasta 6 decimales).",
      });
      return;
    }
    const n = Number(s);
    if (!Number.isFinite(n) || n <= 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Coef. Tintométrico debe ser mayor a 0.",
      });
      return;
    }
    if (n > 1_000_000) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Coef. Tintométrico fuera de rango.",
      });
    }
  })
  .transform((s) => (s === "" ? null : Number(s)));

const PLAZOS_PAGO_PERMITIDOS = new Set<number>(PLAZOS_PAGO_DIAS_PERMITIDOS);
const PLAZOS_PAGO_MENSAJE = `Solo se permiten ${PLAZOS_PAGO_DIAS_PERMITIDOS_LABEL}.`;

const plazoPagoSlotSchema = z
  .string()
  .optional()
  .default("")
  .transform((s) => (s ?? "").trim())
  .transform((s) => (s === "" ? null : s))
  .superRefine((s, ctx) => {
    if (s === null) return;
    const n = Number.parseInt(s, 10);
    if (!Number.isFinite(n) || !PLAZOS_PAGO_PERMITIDOS.has(n) || String(n) !== s) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: PLAZOS_PAGO_MENSAJE,
      });
    }
  })
  .transform((s) => (s === null ? null : Number.parseInt(s, 10)));

/** Plan de pago proveedor: los cuatro slots aceptan vacío; el 1.º es obligatorio solo si es proveedor de mercadería. */
export const planPlazosProveedorFormSchema = z
  .object({
    plazoPago1Dias: plazoPagoSlotSchema,
    plazoPago2Dias: plazoPagoSlotSchema,
    plazoPago3Dias: plazoPagoSlotSchema,
    plazoPago4Dias: plazoPagoSlotSchema,
  })
  .superRefine((data, ctx) => {
    const seq = [
      data.plazoPago1Dias,
      data.plazoPago2Dias,
      data.plazoPago3Dias,
      data.plazoPago4Dias,
    ];
    let last: number | null = null;
    for (let i = 0; i < seq.length; i++) {
      const cur = seq[i] ?? null;
      if (cur == null) {
        for (let j = i + 1; j < seq.length; j++) {
          if (seq[j] != null) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              message: "No puede haber un plazo posterior si falta uno intermedio.",
              path: [`plazoPago${j + 1}Dias`],
            });
            return;
          }
        }
        return;
      }
      if (last != null && cur <= last) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Los plazos deben ir en orden creciente.",
          path: [`plazoPago${i + 1}Dias`],
        });
        return;
      }
      last = cur;
    }
  });

/** @deprecated Usar planPlazosProveedorFormSchema. Compat lectura CSV legacy en migraciones. */
export const plazosPagosSchema = z
  .string()
  .optional()
  .default("")
  .transform((s) => (s ?? "").trim())
  .transform((s) => (s === "" ? null : s));

/**
 * Flag "Proveedor Mercadería" desde el form (hidden `si` / `no`).
 * Alta y edición envían SI o NO. El modal arranca en NO.
 */
export const proveedorMercaderiaFormSchema = z
  .string()
  .transform((s) => (s ?? "").trim().toLowerCase())
  .refine((s) => s === "si" || s === "no", "Seleccioná SI o NO en Proveedor Mercadería.")
  .transform((s) => s === "si");

/**
 * Flag "Es Fábrica" desde el form (hidden `si` / `no`).
 * Obligatorio en alta y edición.
 */
export const esFabricaFormSchema = z
  .string()
  .transform((s) => (s ?? "").trim().toLowerCase())
  .refine((s) => s === "si" || s === "no", "Seleccioná SI o NO en Es Fábrica.")
  .transform((s) => s === "si");

/**
 * Flag "Pedido Urgente" desde el form (hidden `si` / `no`).
 * TRUE: el proveedor sale en Pedir Mercadería y admite reposición y urgente.
 */
export const pedidoUrgenteFormSchema = z
  .string()
  .transform((s) => (s ?? "").trim().toLowerCase())
  .refine((s) => s === "si" || s === "no", "Seleccioná SI o NO en Pedido Urgente.")
  .transform((s) => s === "si");

/**
 * Política de IVA del proveedor desde el form. Reutiliza el módulo
 * compartido `@/lib/validations/iva` (la fuente de verdad para los 3
 * valores del enum Postgres `IvaProveedor`); acá se mantienen los aliases
 * históricos para compatibilidad con call sites (`ProveedorForm`,
 * `crearProveedor`, `editarProveedor`, etc.).
 */
import {
  ivaPoliticaFormSchema,
  type IvaValue as IvaValueShared,
} from "@/lib/validations/iva";

export type IvaProveedorValue = IvaValueShared;
export const ivaProveedorFormSchema = ivaPoliticaFormSchema;

/** Prefijo opcional: vacío → null; si hay texto, exactamente 3 letras A-Z. */
export const prefijoProveedorOpcionalSchema = z
  .string()
  .optional()
  .default("")
  .transform((s) => (s ?? "").trim().toUpperCase())
  .transform((s) => (s === "" ? null : s))
  .refine((s) => s === null || /^[A-Z]{3}$/.test(s), "Si completás prefijo, deben ser exactamente 3 letras (A-Z).");

/**
 * Tiempo de entrega en días desde el form.
 * Vacío → `null`; si hay valor, entero ≥ 0 y ≤ 999.
 */
export const tiempoEntregaEnDiasSchema = z
  .string()
  .optional()
  .default("")
  .transform((s) => (s ?? "").trim())
  .transform((s) => (s === "" ? null : s))
  .superRefine((s, ctx) => {
    if (s === null) return;
    if (!/^\d+$/.test(s)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Tiempo de entrega: solo números enteros (días).",
      });
      return;
    }
    const n = Number.parseInt(s, 10);
    if (!Number.isFinite(n) || n < 0 || n > 999) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Tiempo de entrega: entre 0 y 999 días.",
      });
    }
  })
  .transform((s) => (s === null ? null : Number.parseInt(s, 10)));

export const createProveedorSchema = z
  .object({
    nombre: z
      .string()
      .min(1, "El nombre es obligatorio.")
      .transform((s) => s.trim())
      .refine((s) => s.length >= 2, "El nombre debe tener al menos 2 caracteres."),
    prefijo: prefijoProveedorOpcionalSchema,
    whatsapp: whatsappSchema,
    coeficienteTintometrico: coeficienteTintometricoSchema,
    tiempoEntregaEnDias: tiempoEntregaEnDiasSchema,
    proveedorMercaderia: proveedorMercaderiaFormSchema,
    esFabrica: esFabricaFormSchema,
    pedidoUrgente: pedidoUrgenteFormSchema,
    iva: ivaProveedorFormSchema,
  })
  .and(planPlazosProveedorFormSchema)
  .superRefine((data, ctx) => {
    if (!data.proveedorMercaderia) return;
    if (data.plazoPago1Dias == null) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "El 1.er plazo de pago es obligatorio.",
        path: ["plazoPago1Dias"],
      });
    }
    if (data.tiempoEntregaEnDias == null) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "El tiempo de entrega es obligatorio.",
        path: ["tiempoEntregaEnDias"],
      });
    }
    if (data.whatsapp == null) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "El WhatsApp es obligatorio.",
        path: ["whatsapp"],
      });
    }
    if (data.coeficienteTintometrico == null) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "El coeficiente tintométrico es obligatorio.",
        path: ["coeficienteTintometrico"],
      });
    }
  })
  .transform((data) => ({
    ...data,
    pedidoUrgente: data.esFabrica ? false : data.pedidoUrgente,
    coeficienteTintometrico: data.coeficienteTintometrico ?? 1,
  }));
export type CreateProveedorFormData = z.infer<typeof createProveedorSchema>;

/** Misma validación que crear. Reutilizable en editar. */
export const updateProveedorSchema = createProveedorSchema;
export type UpdateProveedorFormData = z.infer<typeof updateProveedorSchema>;
