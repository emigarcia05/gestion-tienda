-- El alcance pasa a ser INCLUYE o EXCLUYE, y después el criterio ya guardado.
-- Las filas actuales quedan INCLUYE: siguen tomando los ítems de su criterio.
-- TODOS se conserva para filas viejas que alcanzan a todos los ítems.
-- POR STOCK solo admite INCLUYE + ITEMS.

DO $$
BEGIN
  CREATE TYPE "desc_promo_modo_alcance" AS ENUM ('INCLUYE', 'EXCLUYE');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

ALTER TABLE "cobro_desc_promo"
  ADD COLUMN IF NOT EXISTS "modo_alcance" "desc_promo_modo_alcance" NOT NULL DEFAULT 'INCLUYE';

ALTER TABLE "cobro_desc_promo" DROP CONSTRAINT IF EXISTS "cobro_desc_promo_stock_alcance_chk";
ALTER TABLE "cobro_desc_promo" DROP CONSTRAINT IF EXISTS "desc_promo_stock_alcance_chk";
ALTER TABLE "cobro_desc_promo"
  ADD CONSTRAINT "cobro_desc_promo_stock_alcance_chk" CHECK (
    "duracion" <> 'STOCK' OR ("alcance" = 'ITEMS' AND "modo_alcance" = 'INCLUYE')
  );
