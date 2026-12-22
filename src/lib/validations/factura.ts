import { z } from "zod";
import {
  FACTURA_CLIENTE_CONSUMIDOR_FINAL,
  FACTURA_TIPOS,
  FORMATOS_PRESUPUESTO,
  MENSAJE_PRESUPUESTO_OPCIONES_MAX_ITEMS,
  PRESUPUESTO_OPCIONES_MAX_ITEMS,
  esCobroNotaCreditoNombre,
  mensajeClienteFacturaNoSeleccionado,
} from "@/lib/factura";
import { cantidadUnDecimalPositivaSchema } from "@/lib/cantidadUnDecimal";
import { codColorSchema } from "@/lib/codColorTintometrico";
import {
  listaPreciosCodTiendaSchema,
  montoPesoEnteroCentsSchema,
  prismaCuidOrUuidSchema,
  prismaCuidSchema,
  prismaIdOptionalNullableSchema,
} from "@/lib/validations/common";
import {
  idPersonalSchema,
  sucursalPorDefectoSchema,
} from "@/lib/validations/globalPersonal";

export const listarCatalogoCobroFacturaSchema = z.object({
  sucursalCodigo: sucursalPorDefectoSchema,
});

export type ListarCatalogoCobroFacturaInput = z.infer<
  typeof listarCatalogoCobroFacturaSchema
>;

const isoYmdSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Fecha inválida.")
  .refine((s) => {
    const [y, m, d] = s.split("-").map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d));
    return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
  }, "Fecha de calendario inválida.");

/** Cabecera de Crear factura (UI). */
export const facturaCrearCabeceraSchema = z.object({
  fechaIso: isoYmdSchema,
  tipo: z.enum(FACTURA_TIPOS, "Elegí el tipo de factura."),
    cliente: z
      .string()
      .trim()
      .max(200, "El cliente es demasiado largo.")
      .transform((s) => s || FACTURA_CLIENTE_CONSUMIDOR_FINAL),
  /** Solo lectura en UI; vacío hasta numeración automática. */
  nroComprobante: z.string().trim().max(50).optional(),
});

export type FacturaCrearCabeceraInput = z.infer<typeof facturaCrearCabeceraSchema>;

/**
 * Búsqueda typeahead de productos para Factura · Crear.
 * Tokens separados por espacio: AND de `contains` case-insensitive sobre descripción.
 */
export const buscarProductosFacturaSchema = z.object({
  q: z
    .string()
    .trim()
    .min(3, "Escribí al menos 3 letras.")
    .max(200),
  take: z.coerce.number().int().min(1).max(10).optional().default(10),
  /** Sucursal del usuario (columna Stock del typeahead). */
  sucursalCodigo: sucursalPorDefectoSchema.optional(),
});

export type BuscarProductosFacturaInput = z.infer<typeof buscarProductosFacturaSchema>;

/** Ítem de tienda por código exacto (el remito de Px Sugeridos usa el 1503). */
export const obtenerProductoFacturaPorCodSchema = z.object({
  codTienda: listaPreciosCodTiendaSchema,
});

export type ObtenerProductoFacturaPorCodInput = z.infer<
  typeof obtenerProductoFacturaPorCodSchema
>;

/** Stock por sucursal de los ítems del remito (Factura · Crear). */
export const listarStockSucursalesFacturaSchema = z.object({
  codTiendas: z
    .array(listaPreciosCodTiendaSchema)
    .min(1, "Falta el código de tienda.")
    .max(200, "Demasiados ítems."),
});

export type ListarStockSucursalesFacturaInput = z.infer<typeof listarStockSucursalesFacturaSchema>;

/** Aviso a una sucursal para que corrobore el saldo de un ítem (STOCK POR SUCURSALES). */
export const pedirConfirmacionStockSucursalSchema = z.object({
  codTienda: listaPreciosCodTiendaSchema,
  sucursalCodigo: z.string().trim().min(1).max(40),
  personalId: idPersonalSchema,
});

export type PedirConfirmacionStockSucursalInput = z.infer<
  typeof pedirConfirmacionStockSucursalSchema
>;

const filtroCatalogoFacturaSchema = z.string().trim().max(200);

/**
 * Búsqueda avanzada de productos (modal lupa en Factura · Crear).
 * Hace falta rubro, subrubro, marca o una descripción de al menos 3 letras.
 */
export const buscarProductosFacturaAvanzadaSchema = z
  .object({
    q: filtroCatalogoFacturaSchema.optional().default(""),
    rubro: filtroCatalogoFacturaSchema.optional().default(""),
    subRubro: filtroCatalogoFacturaSchema.optional().default(""),
    marca: filtroCatalogoFacturaSchema.optional().default(""),
    take: z.coerce.number().int().min(1).max(100).optional().default(100),
    sucursalCodigo: sucursalPorDefectoSchema.optional(),
  })
  .superRefine((val, ctx) => {
    const descripcion = val.q.trim();
    const hayCatalogo = Boolean(val.rubro || val.subRubro || val.marca);
    if (descripcion.length >= 3 || hayCatalogo) return;
    ctx.addIssue({
      code: "custom",
      message: "Elegí rubro, subrubro, marca o una descripción de al menos 3 letras.",
      path: ["q"],
    });
  });

export type BuscarProductosFacturaAvanzadaInput = z.infer<
  typeof buscarProductosFacturaAvanzadaSchema
>;

/**
 * Búsqueda typeahead de clientes para Factura · Crear.
 * Tokens separados por espacio: AND sobre nombre / CEL / CUIT / pintor asociado / `SIN NOMBRE`.
 * El servicio prioriza coincidencia en el nombre del cliente (columna CLIENTE).
 */
export const obtenerClienteFacturaSchema = z.object({
  id: prismaCuidSchema,
});

export const buscarClientesFacturaSchema = z.object({
  q: z
    .string()
    .trim()
    .min(3, "Escribí al menos 3 caracteres.")
    .max(200),
  take: z.coerce.number().int().min(1).max(10).optional().default(10),
});

export type BuscarClientesFacturaInput = z.infer<typeof buscarClientesFacturaSchema>;

export const obtenerCuentaCorrienteClienteSchema = z.object({
  clienteId: prismaCuidSchema,
});

export type ObtenerCuentaCorrienteClienteInput = z.infer<
  typeof obtenerCuentaCorrienteClienteSchema
>;

export const tokenCuentaCorrientePublicaSchema = z
  .string()
  .min(20, "Link inválido.")
  .max(64, "Link inválido.")
  .regex(/^[A-Za-z0-9_-]+$/, "Link inválido.");

export const compartirLinkCuentaCorrienteSchema = z.object({
  clienteId: prismaCuidSchema,
});

export const obtenerCuentaCorrientePublicaSchema = z.object({
  token: tokenCuentaCorrientePublicaSchema,
  clienteId: prismaCuidSchema,
});

export const cuentaCorrientePublicaComprobanteSchema = z.object({
  token: tokenCuentaCorrientePublicaSchema,
  id: prismaCuidSchema,
});

const facturaLineaEmitirSchema = z.object({
  codTienda: z.string().trim().min(1, "Falta el código de tienda.").max(200),
  descripcion: z.string().trim().min(1, "Falta la descripción.").max(500),
  cantidad: cantidadUnDecimalPositivaSchema,
  pxLista: z.number().nonnegative("El precio no puede ser negativo.").max(1_000_000_000),
  descuentoPct: z.number().min(0).max(100),
  comentario: z.string().trim().max(2000).optional().default(""),
  codColor: codColorSchema,
  codColorIdMarca: z.string().trim().max(64).nullable().optional(),
  alicuotaIva: z.number().min(0).max(27).optional(),
});

const descuentoEmitirSchema = z
  .object({
    fuente: z.enum(["porcentaje", "total_fac"]),
    porcentaje: z.number().min(0).max(100),
    totalFacObjetivo: z.number().nonnegative().nullable(),
    promoPagoIds: z.array(z.string().trim().min(1)).optional(),
    promoPagoNombres: z.array(z.string().trim().min(1).max(200)).optional(),
    promoVinculos: z
      .array(
        z.object({
          pagoId: z.string().trim().min(1),
          nombre: z.string().trim().min(1).max(200),
          cuotaId: z.preprocess(
            (value) => (value === "" || value === undefined ? null : value),
            prismaCuidOrUuidSchema.nullable()
          ),
          cuotaEtiqueta: z.preprocess(
            (value) => (value === "" || value === undefined ? null : value),
            z.string().trim().max(100).nullable()
          ),
        })
      )
      .optional(),
  })
  .nullable();

const cobroFacturaEmitirSchema = z
  .object({
    pagoNombre: z.string().trim().min(1).max(200),
    entidadNombre: z.string().trim().max(200).optional().default(""),
    /** Alias del vínculo cuando la forma tiene varios para la misma entidad. */
    alias: z.string().trim().max(100).optional(),
    cuotaEtiqueta: z.string().trim().max(100).nullable(),
    /** Nombre del método (`cobros_metodos`). Vacío si no hace falta elegirlo. */
    metodoNombre: z.string().trim().max(100).optional().default(""),
    /** Día de acreditación elegido a mano (`fechaAcreditacionVariable`). */
    fechaAcreditacionIso: isoYmdSchema.optional(),
    montoCents: montoPesoEnteroCentsSchema("Ingresá un monto a cobrar."),
  })
  .superRefine((data, ctx) => {
    if (esCobroNotaCreditoNombre(data.pagoNombre)) {
      ctx.addIssue({
        code: "custom",
        path: ["pagoNombre"],
        message: "La nota de crédito se imputa desde el comprobante NC.",
      });
    }
  });

export type CobroFacturaEmitirInput = z.infer<typeof cobroFacturaEmitirSchema>;

export const emitirFacturaComprobanteSchema = z
  .object({
    fechaIso: isoYmdSchema,
    tipo: z.enum(FACTURA_TIPOS, "Elegí el tipo de factura."),
    cliente: z
      .string()
      .trim()
      .max(200, "El cliente es demasiado largo.")
      .transform((s) => s || FACTURA_CLIENTE_CONSUMIDOR_FINAL),
    /** FK opcional a `clientes`. Null = Consumidor Final. */
    clienteId: prismaIdOptionalNullableSchema,
    /** FK opcional a `clientes_proyectos`. Null si no hay proyecto. */
    proyectoId: prismaIdOptionalNullableSchema,
    comentarios: z.string().trim().max(5000).optional().default(""),
    ptoVtaId: prismaCuidSchema,
    personalId: idPersonalSchema,
    /** Solo fallback interno (NC desde original sin cliente). La UI no los envía. */
    receptorDocTipo: z.number().int().positive().optional(),
    receptorDocNro: z.string().trim().max(20).optional(),
    receptorCondicionIva: z.number().int().positive().optional(),
    cbteAsocId: prismaCuidSchema.optional(),
    lineas: z.array(facturaLineaEmitirSchema).min(1, "Agregá al menos un ítem.").max(200),
    descuento: descuentoEmitirSchema.optional().default(null),
    /** Presupuesto: imprimir formas de pago bajo la tabla. Default activo. */
    mostrarFormasPago: z.boolean().optional().default(true),
    /** Presupuesto: `clasico` u `opciones`. En otro tipo se ignora. */
    formatoPresupuesto: z.enum(FORMATOS_PRESUPUESTO).optional().default("clasico"),
    cobros: z.array(cobroFacturaEmitirSchema).max(50).optional().default([]),
  })
  .superRefine((data, ctx) => {
    const clienteMsg = mensajeClienteFacturaNoSeleccionado(
      data.cliente,
      data.clienteId
    );
    if (clienteMsg) {
      ctx.addIssue({
        code: "custom",
        path: ["clienteId"],
        message: clienteMsg,
      });
    }
    if (data.proyectoId && !data.clienteId) {
      ctx.addIssue({
        code: "custom",
        path: ["proyectoId"],
        message: "El proyecto requiere un cliente de catálogo.",
      });
    }
    if (
      data.tipo === "presupuesto" &&
      data.formatoPresupuesto === "opciones" &&
      data.lineas.length > PRESUPUESTO_OPCIONES_MAX_ITEMS
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["lineas"],
        message: MENSAJE_PRESUPUESTO_OPCIONES_MAX_ITEMS,
      });
    }
  });

export type EmitirFacturaComprobanteInput = z.infer<typeof emitirFacturaComprobanteSchema>;

export const facturaComprobanteIdSchema = z.object({
  id: prismaCuidSchema,
});

export type FacturaComprobanteIdInput = z.infer<typeof facturaComprobanteIdSchema>;

export const emitirNotaCreditoFacturaSchema = z.object({
  id: prismaCuidSchema,
  personalId: idPersonalSchema,
});

export type EmitirNotaCreditoFacturaInput = z.infer<
  typeof emitirNotaCreditoFacturaSchema
>;

export const convertirComprobanteNoFiscalEnFiscalSchema =
  emitirNotaCreditoFacturaSchema;

export type ConvertirComprobanteNoFiscalEnFiscalInput =
  EmitirNotaCreditoFacturaInput;

const cobroFacturaPersistirSchema = cobroFacturaEmitirSchema.extend({
  esCuentaCorriente: z.boolean(),
  plazoDias: z.union([
    z.null(),
    z.coerce.number().int().min(1).max(365),
  ]),
});

export const guardarDiasVencimientoFacturaSchema = z.object({
  id: prismaCuidSchema,
  diasVencimiento: z.union([
    z.null(),
    z.coerce
      .number()
      .int()
      .min(1, "Ingresá los días de vencimiento.")
      .max(365, "Máximo 365 días."),
  ]),
  cobros: z.array(cobroFacturaPersistirSchema).max(50).optional().default([]),
});

export type GuardarDiasVencimientoFacturaInput = z.infer<
  typeof guardarDiasVencimientoFacturaSchema
>;

export const registrarCobroComprobanteFacturaSchema = cobroFacturaEmitirSchema.extend({
  id: prismaCuidSchema,
});

export const asignarNotaCreditoComoCobroSchema = z.object({
  notaCreditoId: prismaCuidSchema,
  ventaId: prismaCuidSchema,
});

export type AsignarNotaCreditoComoCobroInput = z.infer<
  typeof asignarNotaCreditoComoCobroSchema
>;

export const asignarClienteCobroComoCobroSchema = z.object({
  cobroId: prismaCuidSchema,
  ventaId: prismaCuidSchema,
});

export type AsignarClienteCobroComoCobroInput = z.infer<
  typeof asignarClienteCobroComoCobroSchema
>;

export const registrarPagoCuentaCorrienteSchema = cobroFacturaEmitirSchema.extend({
  clienteId: prismaCuidSchema,
  personalId: idPersonalSchema,
  sucursalCodigo: sucursalPorDefectoSchema,
  /** Vacío = imputación FIFO del monto. Con ids, el monto cubre el saldo de esos comprobantes. */
  ventaIds: z.array(prismaCuidSchema).max(200).optional().default([]),
});

export type RegistrarPagoCuentaCorrienteInput = z.infer<
  typeof registrarPagoCuentaCorrienteSchema
>;

export type RegistrarCobroComprobanteFacturaInput = z.infer<
  typeof registrarCobroComprobanteFacturaSchema
>;
