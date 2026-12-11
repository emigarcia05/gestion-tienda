-- Pago de IIBB: débito negativo atado al egreso de tesorería.
ALTER TABLE "bal_iibb" ADD COLUMN "tesoreria_movimiento_id" TEXT;

CREATE UNIQUE INDEX "bal_iibb_tesoreria_movimiento_key" ON "bal_iibb"("tesoreria_movimiento_id");

ALTER TABLE "bal_iibb"
  ADD CONSTRAINT "bal_iibb_tesoreria_movimiento_id_fkey"
  FOREIGN KEY ("tesoreria_movimiento_id") REFERENCES "tesoreria_movimientos"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "bal_iibb" DROP CONSTRAINT IF EXISTS "bal_iibb_origen_chk";

ALTER TABLE "bal_iibb"
  ADD CONSTRAINT "bal_iibb_origen_chk" CHECK (
    ("origen" = 'VENTA' AND "comprobante_vta_id" IS NOT NULL AND "tesoreria_movimiento_id" IS NULL)
    OR ("origen" = 'AJUSTE' AND "comprobante_vta_id" IS NULL AND "tesoreria_movimiento_id" IS NULL)
    OR ("origen" = 'PAGO_ARCA' AND "comprobante_vta_id" IS NULL AND "tesoreria_movimiento_id" IS NOT NULL)
  );

ALTER TABLE "tesoreria_movimientos" DROP CONSTRAINT IF EXISTS "tesoreria_movimientos_sentido_chk";

ALTER TABLE "tesoreria_movimientos"
  ADD CONSTRAINT "tesoreria_movimientos_sentido_chk" CHECK (
    ("cat_movimiento" = 'COBRO' AND "tipo_movimiento" = 'INGRESO')
    OR ("cat_movimiento" = 'NOTA_CREDITO' AND "tipo_movimiento" = 'EGRESO')
    OR ("cat_movimiento" = 'PAGO_PROVEEDOR' AND "tipo_movimiento" = 'EGRESO')
    OR ("cat_movimiento" = 'PAGO_GASTOS' AND "tipo_movimiento" = 'EGRESO')
    OR ("cat_movimiento" = 'PAGO_ARCA' AND "tipo_movimiento" = 'EGRESO')
    OR ("cat_movimiento" = 'PAGO_IIBB' AND "tipo_movimiento" = 'EGRESO')
    OR ("cat_movimiento" IN ('AJUSTE_CAJA', 'TRANSFERENCIA_ENTRE_CAJAS'))
  );
