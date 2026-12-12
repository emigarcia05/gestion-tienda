-- Pedido de corroborar el stock de un ítem, avisando a la sucursal de la fila.
ALTER TYPE "notificacion_tipo" ADD VALUE IF NOT EXISTS 'stock_confirmar';

ALTER TABLE "notificaciones" ADD COLUMN "cod_tienda" TEXT;

ALTER TABLE "notificaciones"
  ADD CONSTRAINT "notificaciones_cod_tienda_fkey"
  FOREIGN KEY ("cod_tienda") REFERENCES "prod_lista"("cod_tienda")
  ON DELETE SET NULL ON UPDATE CASCADE;

CREATE INDEX "notificaciones_cod_tienda_idx" ON "notificaciones"("cod_tienda");
