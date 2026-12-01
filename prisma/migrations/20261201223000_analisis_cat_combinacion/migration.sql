-- Combinaciones de Análisis Cat.: rubro + subrubro + calidad ya existentes.

CREATE TABLE "prod_analisis_cat_combinacion" (
    "id" TEXT NOT NULL,
    "id_rubro" TEXT NOT NULL,
    "id_sub_rubro" TEXT NOT NULL,
    "id_calidad" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "prod_analisis_cat_combinacion_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "prod_analisis_cat_combinacion_ux" ON "prod_analisis_cat_combinacion"("id_rubro", "id_sub_rubro", "id_calidad");

CREATE INDEX "prod_analisis_cat_combinacion_rubro_idx" ON "prod_analisis_cat_combinacion"("id_rubro");

CREATE INDEX "prod_analisis_cat_combinacion_subrubro_idx" ON "prod_analisis_cat_combinacion"("id_sub_rubro");

ALTER TABLE "prod_analisis_cat_combinacion" ADD CONSTRAINT "prod_analisis_cat_combinacion_id_rubro_fkey" FOREIGN KEY ("id_rubro") REFERENCES "prod_rubros"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "prod_analisis_cat_combinacion" ADD CONSTRAINT "prod_analisis_cat_combinacion_id_sub_rubro_fkey" FOREIGN KEY ("id_sub_rubro") REFERENCES "prod_sub_rubros"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "prod_analisis_cat_combinacion" ADD CONSTRAINT "prod_analisis_cat_combinacion_id_calidad_fkey" FOREIGN KEY ("id_calidad") REFERENCES "prod_calidad"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
