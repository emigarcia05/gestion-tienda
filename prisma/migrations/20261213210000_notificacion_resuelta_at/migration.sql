ALTER TABLE "notificaciones" ADD COLUMN "resuelta_at" TIMESTAMP(3);

-- Lo ya leído queda resuelto: no vuelve a flotar al separar lectura de resolución.
UPDATE "notificaciones"
SET "resuelta_at" = "leida_at"
WHERE "leida_at" IS NOT NULL
  AND "resuelta_at" IS NULL;

CREATE INDEX "notificaciones_sucursal_resuelta_fecha_idx"
  ON "notificaciones" ("sucursal", "resuelta_at", "created_at");
