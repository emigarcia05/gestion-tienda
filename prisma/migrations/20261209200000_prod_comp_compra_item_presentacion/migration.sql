-- Comp. Para Compra: el precio se compara dentro de una presentación de prod_presentaciones.
-- La combinación (rubro + subrubro + calidad) no cambia. Null = ítem anterior sin presentación.
ALTER TABLE "prod_comp_compra_item" ADD COLUMN "presentacion_id" TEXT;

-- Completa la presentación desde el producto de tienda vinculado, si la tiene.
UPDATE "prod_comp_compra_item" AS item
SET "presentacion_id" = lista."id_presentacion"
FROM "proveedores_prod_lista" AS prov
JOIN "prod_lista" AS lista ON lista."cod_tienda" = prov."cod_tienda"
WHERE prov."cod_ext" = item."cod_ext"
  AND lista."id_presentacion" IS NOT NULL
  AND item."presentacion_id" IS NULL;

CREATE INDEX "prod_comp_compra_item_presentacion_idx" ON "prod_comp_compra_item"("presentacion_id");

ALTER TABLE "prod_comp_compra_item"
  ADD CONSTRAINT "prod_comp_compra_item_presentacion_id_fkey"
  FOREIGN KEY ("presentacion_id") REFERENCES "prod_presentaciones"("id")
  ON DELETE RESTRICT ON UPDATE CASCADE;
