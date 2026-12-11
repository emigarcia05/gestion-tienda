-- Prefijo propio del competidor: opcional, 3 letras A-Z, único. Varios null están permitidos.
ALTER TABLE "prod_competencia" ADD COLUMN "prefijo" TEXT;

ALTER TABLE "prod_competencia"
  ADD CONSTRAINT "prod_competencia_chk_prefijo_3_letras"
  CHECK ("prefijo" IS NULL OR "prefijo" ~ '^[A-Z]{3}$');

CREATE UNIQUE INDEX "prod_competencia_prefijo_ux" ON "prod_competencia"("prefijo");
