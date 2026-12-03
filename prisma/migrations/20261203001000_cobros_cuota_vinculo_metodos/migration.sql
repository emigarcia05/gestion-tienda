-- Métodos de la entidad aceptados en cada cuota de una forma de pago.

CREATE TABLE IF NOT EXISTS "cobros_cuota_vinculo_metodos" (
  "cuota_id" TEXT NOT NULL,
  "pago_id" TEXT NOT NULL,
  "entidad_id" TEXT NOT NULL,
  "metodo_id" TEXT NOT NULL,
  CONSTRAINT "cobros_cuota_vinculo_metodos_pkey" PRIMARY KEY ("cuota_id", "pago_id", "entidad_id", "metodo_id")
);

CREATE INDEX IF NOT EXISTS "cobros_cuota_vinculo_metodos_metodo_id_idx"
  ON "cobros_cuota_vinculo_metodos" ("metodo_id");

DO $$
BEGIN
  ALTER TABLE "cobros_cuota_vinculo_metodos"
    ADD CONSTRAINT "cobros_cuota_vinculo_metodos_vinculo_fkey"
    FOREIGN KEY ("cuota_id", "pago_id", "entidad_id")
    REFERENCES "cobros_cuota_vinculos" ("cuota_id", "pago_id", "entidad_id")
    ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  ALTER TABLE "cobros_cuota_vinculo_metodos"
    ADD CONSTRAINT "cobros_cuota_vinculo_metodos_metodo_id_fkey"
    FOREIGN KEY ("metodo_id") REFERENCES "cobros_metodos" ("id")
    ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;
