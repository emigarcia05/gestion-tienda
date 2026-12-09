-- Ítems sueltos de proveedores_prod_lista asignados a una comparación de Comp. Para Compra.

CREATE TABLE "prod_analisis_cat_item_compra" (
    "id" TEXT NOT NULL,
    "combinacion_id" TEXT NOT NULL,
    "cod_ext" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "prod_analisis_cat_item_compra_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "prod_analisis_cat_item_compra_ux" ON "prod_analisis_cat_item_compra"("combinacion_id", "cod_ext");

CREATE INDEX "prod_analisis_cat_item_compra_cod_ext_idx" ON "prod_analisis_cat_item_compra"("cod_ext");

ALTER TABLE "prod_analisis_cat_item_compra" ADD CONSTRAINT "prod_analisis_cat_item_compra_combinacion_id_fkey" FOREIGN KEY ("combinacion_id") REFERENCES "prod_analisis_cat_combinacion"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "prod_analisis_cat_item_compra" ADD CONSTRAINT "prod_analisis_cat_item_compra_cod_ext_fkey" FOREIGN KEY ("cod_ext") REFERENCES "proveedores_prod_lista"("cod_ext") ON DELETE CASCADE ON UPDATE CASCADE;
