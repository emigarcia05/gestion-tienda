-- Renombra el catálogo de categorías de monto.

ALTER TABLE "est_vtas_monto_cat" RENAME TO "est_vtas_cat_montos";

ALTER TABLE "est_vtas_cat_montos" RENAME CONSTRAINT "est_vtas_monto_cat_pkey" TO "est_vtas_cat_montos_pkey";

ALTER TABLE "est_vtas_cat_montos" RENAME CONSTRAINT "est_vtas_monto_cat_rango_check" TO "est_vtas_cat_montos_rango_check";

ALTER INDEX "est_vtas_monto_cat_nombre_key" RENAME TO "est_vtas_cat_montos_nombre_key";

ALTER INDEX "est_vtas_monto_cat_desde_idx" RENAME TO "est_vtas_cat_montos_desde_idx";
