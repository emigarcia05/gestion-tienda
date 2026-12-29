import { z } from "zod";
import { sucursalPorDefectoSchema } from "@/lib/validations/globalPersonal";

export const sucursalPedidoCodigoSchema = sucursalPorDefectoSchema;

export const tipoPedidoMercaderiaSchema = z.enum([
  "URGENTE",
  "TINTOMETRICO",
  "REPOSICION",
  "A FÁBRICA",
]);

export const tiposPedidoMercaderiaSchema = z
  .array(tipoPedidoMercaderiaSchema)
  .min(1, "Al menos un tipo de pedido.");

export const getPedidoUrgenteDataParamsSchema = z.object({
  sucursal: z.string().max(50).optional(),
  q: z.string().max(500).optional(),
  pagina: z.string().max(20).optional(),
  proveedor: z.string().max(128).optional(),
  /** `todos` | `tintometrico` | `urgente` | `reposicion` | `reposicion_conf`; otro valor = sin filtro PEDIDO. */
  pedido: z.string().max(32).optional(),
});
