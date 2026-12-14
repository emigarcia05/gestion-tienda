-- Cantidad confirmada de cada ítem cuando un aviso de stock trae varios.
ALTER TABLE "notificacion_stock_items"
  ADD COLUMN "cantidad" DECIMAL(12, 1);
