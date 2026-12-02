-- categoria pasa a duracion. La lógica BASE / FECHA / STOCK no cambia.
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'cobro_desc_promo' AND column_name = 'categoria'
  ) THEN
    ALTER TABLE "cobro_desc_promo" RENAME COLUMN "categoria" TO "duracion";
  END IF;
END $$;

ALTER INDEX IF EXISTS "cobro_desc_promo_categoria_idx" RENAME TO "cobro_desc_promo_duracion_idx";

DO $$
BEGIN
  CREATE TYPE "desc_promo_tipo" AS ENUM ('DESCUENTO', 'CUOTAS_SIN_INTERES', 'DEVOLUCION');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

ALTER TABLE "cobro_desc_promo"
  ADD COLUMN IF NOT EXISTS "tipo_desc" "desc_promo_tipo" NOT NULL DEFAULT 'DESCUENTO';

ALTER TABLE "cobro_desc_promo"
  ADD COLUMN IF NOT EXISTS "monto_maximo" INTEGER;

-- Un % en 0 no puede ser DESCUENTO. Queda como cuotas sin interés.
UPDATE "cobro_desc_promo"
SET "tipo_desc" = 'CUOTAS_SIN_INTERES'
WHERE "desc" = 0 AND "tipo_desc" = 'DESCUENTO';

ALTER TABLE "cobro_desc_promo" DROP CONSTRAINT IF EXISTS "cobro_desc_promo_tipo_desc_chk";
ALTER TABLE "cobro_desc_promo"
  ADD CONSTRAINT "cobro_desc_promo_tipo_desc_chk" CHECK (
    ("tipo_desc" = 'DESCUENTO' AND "desc" > 0 AND "monto_maximo" IS NULL)
    OR ("tipo_desc" = 'CUOTAS_SIN_INTERES' AND "monto_maximo" IS NULL)
    OR ("tipo_desc" = 'DEVOLUCION' AND "desc" > 0 AND "monto_maximo" IS NOT NULL AND "monto_maximo" > 0)
  );

CREATE INDEX IF NOT EXISTS "cobro_desc_promo_tipo_desc_idx" ON "cobro_desc_promo" ("tipo_desc");
