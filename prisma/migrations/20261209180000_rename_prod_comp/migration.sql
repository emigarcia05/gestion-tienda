-- Renombre de las tablas de comparación. Los índices y las FK conservan el nombre anterior.

ALTER TABLE "prod_analisis_cat_combinacion" RENAME TO "prod_comp";

ALTER TABLE "prod_analisis_cat_item_compra" RENAME TO "prod_comp_compra_item";
