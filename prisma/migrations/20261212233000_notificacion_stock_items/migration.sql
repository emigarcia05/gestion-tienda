-- Varios ítems de un mismo pedido de confirmar stock, en una sola notificación.
CREATE TABLE "notificacion_stock_items" (
    "id" TEXT NOT NULL,
    "notificacion_id" TEXT NOT NULL,
    "cod_tienda" TEXT NOT NULL,
    "orden" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "notificacion_stock_items_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "notificacion_stock_items_notif_cod_ux"
  ON "notificacion_stock_items"("notificacion_id", "cod_tienda");

CREATE INDEX "notificacion_stock_items_cod_tienda_idx"
  ON "notificacion_stock_items"("cod_tienda");

ALTER TABLE "notificacion_stock_items"
  ADD CONSTRAINT "notificacion_stock_items_notificacion_id_fkey"
  FOREIGN KEY ("notificacion_id") REFERENCES "notificaciones"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "notificacion_stock_items"
  ADD CONSTRAINT "notificacion_stock_items_cod_tienda_fkey"
  FOREIGN KEY ("cod_tienda") REFERENCES "prod_lista"("cod_tienda")
  ON DELETE RESTRICT ON UPDATE CASCADE;
