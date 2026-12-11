-- PAGO_ARCA usa solo tesoreria_movimiento_id. AJUSTE sigue sin FK.
-- El egreso de tesorería entra al CHECK de sentido (el valor del enum ya existe).
ALTER TABLE "bal_iva" DROP CONSTRAINT IF EXISTS "bal_iva_origen_chk";

ALTER TABLE "bal_iva"
  ADD CONSTRAINT "bal_iva_origen_chk" CHECK (
    ("origen" = 'AJUSTE'
      AND num_nonnulls("comprobante_vta_id", "comprobante_compra_id", "gasto_mensual_id", "tesoreria_movimiento_id") = 0)
    OR (
      num_nonnulls("comprobante_vta_id", "comprobante_compra_id", "gasto_mensual_id", "tesoreria_movimiento_id") = 1
      AND (
        ("origen" = 'VENTA' AND "comprobante_vta_id" IS NOT NULL)
        OR ("origen" = 'COMPRA_MERCADERIA' AND "comprobante_compra_id" IS NOT NULL)
        OR ("origen" = 'GASTO' AND "gasto_mensual_id" IS NOT NULL)
        OR ("origen" = 'CX_FINANCIERO' AND "tesoreria_movimiento_id" IS NOT NULL)
        OR ("origen" = 'PAGO_ARCA' AND "tesoreria_movimiento_id" IS NOT NULL)
      )
    )
  );

ALTER TABLE "tesoreria_movimientos" DROP CONSTRAINT IF EXISTS "tesoreria_movimientos_sentido_chk";

ALTER TABLE "tesoreria_movimientos"
  ADD CONSTRAINT "tesoreria_movimientos_sentido_chk" CHECK (
    ("cat_movimiento" = 'COBRO' AND "tipo_movimiento" = 'INGRESO')
    OR ("cat_movimiento" = 'NOTA_CREDITO' AND "tipo_movimiento" = 'EGRESO')
    OR ("cat_movimiento" = 'PAGO_PROVEEDOR' AND "tipo_movimiento" = 'EGRESO')
    OR ("cat_movimiento" = 'PAGO_GASTOS' AND "tipo_movimiento" = 'EGRESO')
    OR ("cat_movimiento" = 'PAGO_ARCA' AND "tipo_movimiento" = 'EGRESO')
    OR ("cat_movimiento" IN ('AJUSTE_CAJA', 'TRANSFERENCIA_ENTRE_CAJAS'))
  );
