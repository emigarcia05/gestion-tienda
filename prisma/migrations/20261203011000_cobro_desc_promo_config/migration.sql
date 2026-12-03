-- Un descuento puede incluir o excluir varias configuraciones.
-- El par único de la cabecera pasa a cobro_desc_promo_config.

CREATE TABLE IF NOT EXISTS "cobro_desc_promo_config" (
  "id" TEXT NOT NULL,
  "promo_id" TEXT NOT NULL,
  "orden" INTEGER NOT NULL,
  "id_marca" TEXT,
  "id_rubro" TEXT,
  CONSTRAINT "cobro_desc_promo_config_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "cobro_desc_promo_config_promo_orden_key"
  ON "cobro_desc_promo_config" ("promo_id", "orden");
CREATE INDEX IF NOT EXISTS "cobro_desc_promo_config_id_marca_idx"
  ON "cobro_desc_promo_config" ("id_marca");
CREATE INDEX IF NOT EXISTS "cobro_desc_promo_config_id_rubro_idx"
  ON "cobro_desc_promo_config" ("id_rubro");
CREATE UNIQUE INDEX IF NOT EXISTS "cobro_desc_promo_config_eje_key"
  ON "cobro_desc_promo_config" ("promo_id", COALESCE("id_marca", ''), COALESCE("id_rubro", ''));

DO $$
BEGIN
  ALTER TABLE "cobro_desc_promo_config"
    ADD CONSTRAINT "cobro_desc_promo_config_promo_id_fkey"
    FOREIGN KEY ("promo_id") REFERENCES "cobro_desc_promo"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  ALTER TABLE "cobro_desc_promo_config"
    ADD CONSTRAINT "cobro_desc_promo_config_id_marca_fkey"
    FOREIGN KEY ("id_marca") REFERENCES "prod_marcas"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  ALTER TABLE "cobro_desc_promo_config"
    ADD CONSTRAINT "cobro_desc_promo_config_id_rubro_fkey"
    FOREIGN KEY ("id_rubro") REFERENCES "prod_rubros"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

ALTER TABLE "cobro_desc_promo_config" DROP CONSTRAINT IF EXISTS "cobro_desc_promo_config_eje_chk";
ALTER TABLE "cobro_desc_promo_config"
  ADD CONSTRAINT "cobro_desc_promo_config_eje_chk" CHECK (
    "id_marca" IS NOT NULL OR "id_rubro" IS NOT NULL
  );

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'cobro_desc_promo'
      AND column_name = 'id_marca'
  ) THEN
    INSERT INTO "cobro_desc_promo_config" ("id", "promo_id", "orden", "id_marca", "id_rubro")
    SELECT gen_random_uuid()::text, p."id", 0, p."id_marca", p."id_rubro"
    FROM "cobro_desc_promo" p
    WHERE p."alcance" IN ('MARCA', 'RUBRO', 'MARCA_RUBRO')
      AND (p."id_marca" IS NOT NULL OR p."id_rubro" IS NOT NULL)
      AND NOT EXISTS (
        SELECT 1 FROM "cobro_desc_promo_config" c WHERE c."promo_id" = p."id"
      );

    ALTER TABLE "cobro_desc_promo" DROP CONSTRAINT IF EXISTS "cobro_desc_promo_alcance_ejes_chk";
    ALTER TABLE "cobro_desc_promo" DROP CONSTRAINT IF EXISTS "desc_promo_alcance_ejes_chk";
    ALTER TABLE "cobro_desc_promo" DROP CONSTRAINT IF EXISTS "cobro_desc_promo_id_marca_fkey";
    ALTER TABLE "cobro_desc_promo" DROP CONSTRAINT IF EXISTS "desc_promo_id_marca_fkey";
    ALTER TABLE "cobro_desc_promo" DROP CONSTRAINT IF EXISTS "cobro_desc_promo_id_rubro_fkey";
    ALTER TABLE "cobro_desc_promo" DROP CONSTRAINT IF EXISTS "desc_promo_id_rubro_fkey";
    DROP INDEX IF EXISTS "cobro_desc_promo_id_marca_idx";
    DROP INDEX IF EXISTS "desc_promo_id_marca_idx";
    DROP INDEX IF EXISTS "cobro_desc_promo_id_rubro_idx";
    DROP INDEX IF EXISTS "desc_promo_id_rubro_idx";
    ALTER TABLE "cobro_desc_promo" DROP COLUMN "id_marca";
    ALTER TABLE "cobro_desc_promo" DROP COLUMN "id_rubro";
  END IF;
END $$;
