import type { IvaProveedor } from "@prisma/client";

export interface ProductoPedidoUrgente {
  id: string;
  /** Código externo lista-precios proveedor. */
  codExt: string;
  /** Prefijo proveedor en fila 1:1; vacío en fila agrupada por tienda (payload); con varios miembros Dux la columna PROVEEDOR muestra solo el número de miembros. */
  prefijo: string;
  descripcion: string;
  /** `px_compra_final_sin_iva` desde proveedores_prod_lista (null si no está disponible). */
  pxCompraFinalSinIva: number | null;
  /** Política IVA del proveedor; solo en filas 1:1 o en cada miembro del grupo. */
  ivaProveedor?: IvaProveedor;
  /** Cantidad pedida (URGENTE) desde `prod_ped_merc.urgente_cant_pedir`. */
  cantPedidaUrgente: number;
  /** true si hay regla REPOSICIÓN en `prod_ped_merc` para el `cod_tienda` del ítem. */
  confReposicion: boolean;
  /** Misma cantidad que **CANT. A PEDIR** en Pedido Reposición (regla forma/punto/stock/stockeable). */
  cantReposicion: number;
  /**
   * `true` si hay `prod_lista` de Dux (FK `cod_tienda`, CX PROD o match de descripción).
   * La tabla muestra primero **Productos Registrados en Dux** y luego **Sin Registrar**.
   */
  estaVinculadoTienda: boolean;
  /** Mismo vínculo tienda (`cod_tienda`): varios proveedores en una fila; cantidades por `codExt` de cada miembro. */
  miembrosAgrupacion?: Array<{
    codExt: string;
    prefijo: string;
    pxCompraFinalSinIva: number | null;
    ivaProveedor: IvaProveedor;
    cantPedidaUrgente: number;
    estaVinculadoTienda: boolean;
  }>;
}
