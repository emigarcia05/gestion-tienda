-- Puente al esquema forma de pago + parámetros. No borra filas ni regenera cobros_cx_fin.

ALTER TABLE "cobros_forma_pago"
  ADD COLUMN IF NOT EXISTS "acepta_cuotas" BOOLEAN NOT NULL DEFAULT false;

UPDATE "cobros_forma_pago" AS pago
SET "acepta_cuotas" = true
WHERE EXISTS (
  SELECT 1 FROM "cobros_cuota_vinculos" AS vinculo
  WHERE vinculo."pago_id" = pago."id"
);

ALTER TABLE "cobros_cuotas"
  ADD COLUMN IF NOT EXISTS "numero" INTEGER;

ALTER TABLE "cobros_cuotas"
  ADD COLUMN IF NOT EXISTS "habilitada" BOOLEAN NOT NULL DEFAULT true;

UPDATE "cobros_cuotas"
SET "numero" = substring("cuotas" from '([0-9]+)')::integer
WHERE "numero" IS NULL AND "cuotas" ~ '[0-9]';

UPDATE "cobros_cuotas"
SET "habilitada" = false
WHERE "numero" IS NULL;

CREATE TABLE IF NOT EXISTS "cobros_metodos" (
  "id" TEXT NOT NULL,
  "nombre" TEXT NOT NULL,
  "orden" INTEGER NOT NULL DEFAULT 0,
  "habilitada" BOOLEAN NOT NULL DEFAULT true,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "cobros_metodos_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "cobros_metodos_nombre_key" ON "cobros_metodos" ("nombre");

CREATE TABLE IF NOT EXISTS "cobros_forma_pago_metodos" (
  "pago_id" TEXT NOT NULL,
  "metodo_id" TEXT NOT NULL,
  CONSTRAINT "cobros_forma_pago_metodos_pkey" PRIMARY KEY ("pago_id", "metodo_id")
);

DO $$
BEGIN
  ALTER TABLE "cobros_forma_pago_metodos"
    ADD CONSTRAINT "cobros_forma_pago_metodos_pago_id_fkey"
    FOREIGN KEY ("pago_id") REFERENCES "cobros_forma_pago" ("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  ALTER TABLE "cobros_forma_pago_metodos"
    ADD CONSTRAINT "cobros_forma_pago_metodos_metodo_id_fkey"
    FOREIGN KEY ("metodo_id") REFERENCES "cobros_metodos" ("id") ON DELETE RESTRICT ON UPDATE CASCADE;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

CREATE INDEX IF NOT EXISTS "cobros_forma_pago_metodos_metodo_id_idx"
  ON "cobros_forma_pago_metodos" ("metodo_id");
