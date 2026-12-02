-- El método pertenece a una entidad. El catálogo estaba vacío: se descarta el N:M con la forma de pago.

DROP TABLE IF EXISTS "cobros_forma_pago_metodos";

DROP INDEX IF EXISTS "cobros_metodos_nombre_key";

ALTER TABLE "cobros_metodos" ADD COLUMN IF NOT EXISTS "entidad_id" TEXT;

DELETE FROM "cobros_metodos" WHERE "entidad_id" IS NULL;

ALTER TABLE "cobros_metodos" ALTER COLUMN "entidad_id" SET NOT NULL;

DO $$
BEGIN
  ALTER TABLE "cobros_metodos"
    ADD CONSTRAINT "cobros_metodos_entidad_id_fkey"
    FOREIGN KEY ("entidad_id") REFERENCES "cobros_entidades" ("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

CREATE UNIQUE INDEX IF NOT EXISTS "cobros_metodos_entidad_nombre_key"
  ON "cobros_metodos" ("entidad_id", "nombre");

CREATE INDEX IF NOT EXISTS "cobros_metodos_entidad_id_idx"
  ON "cobros_metodos" ("entidad_id");
