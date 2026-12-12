-- Respuesta de stock (confirma / corrige) y quién emitió el aviso.
ALTER TYPE "notificacion_tipo" ADD VALUE IF NOT EXISTS 'stock_confirmado';
ALTER TYPE "notificacion_tipo" ADD VALUE IF NOT EXISTS 'stock_corregido';

ALTER TABLE "notificaciones" ADD COLUMN "sucursal_emite" TEXT;
ALTER TABLE "notificaciones" ADD COLUMN "personal_emite" INTEGER;
ALTER TABLE "notificaciones" ADD COLUMN "cantidad" DECIMAL(12,1);

ALTER TABLE "notificaciones"
  ADD CONSTRAINT "notificaciones_sucursal_emite_fkey"
  FOREIGN KEY ("sucursal_emite") REFERENCES "sucursales"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "notificaciones"
  ADD CONSTRAINT "notificaciones_personal_emite_fkey"
  FOREIGN KEY ("personal_emite") REFERENCES "usuarios"("id_personal")
  ON DELETE SET NULL ON UPDATE CASCADE;

CREATE INDEX "notificaciones_sucursal_emite_idx" ON "notificaciones"("sucursal_emite");
CREATE INDEX "notificaciones_personal_emite_idx" ON "notificaciones"("personal_emite");
