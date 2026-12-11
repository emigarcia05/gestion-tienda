-- Comparación: rubro obligatorio. Subrubro, color, terminación y calidad opcionales.
-- Dos filas no pueden repetir el mismo conjunto, aunque algún atributo esté vacío.

DROP INDEX IF EXISTS "prod_analisis_cat_combinacion_ux";

ALTER TABLE "prod_comp" ALTER COLUMN "id_sub_rubro" DROP NOT NULL;
ALTER TABLE "prod_comp" ALTER COLUMN "id_calidad" DROP NOT NULL;

ALTER TABLE "prod_comp" ADD COLUMN "id_color" TEXT;
ALTER TABLE "prod_comp" ADD COLUMN "terminacion" "TerminacionProdLista";

ALTER TABLE "prod_comp" ADD CONSTRAINT "prod_comp_id_color_fkey"
  FOREIGN KEY ("id_color") REFERENCES "prod_colores"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE UNIQUE INDEX "prod_analisis_cat_combinacion_ux"
  ON "prod_comp" ("id_rubro", "id_sub_rubro", "id_color", "terminacion", "id_calidad")
  NULLS NOT DISTINCT;

CREATE INDEX "prod_comp_id_color_idx" ON "prod_comp"("id_color");
