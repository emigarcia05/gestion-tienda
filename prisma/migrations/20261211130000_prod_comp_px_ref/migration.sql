-- Vínculo del ítem de Px Competencia que fija el precio de DIF. PX en Comp. Para Compra.
-- El precio no se copia: se vuelve a leer de la lista. Borrar el producto o el competidor deja el vínculo vacío.
ALTER TABLE "prod_comp" ADD COLUMN "cod_tienda_px_ref" TEXT;
ALTER TABLE "prod_comp" ADD COLUMN "competencia_id_px_ref" TEXT;

ALTER TABLE "prod_comp"
  ADD CONSTRAINT "prod_comp_cod_tienda_px_ref_fkey"
  FOREIGN KEY ("cod_tienda_px_ref") REFERENCES "prod_lista"("cod_tienda")
  ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "prod_comp"
  ADD CONSTRAINT "prod_comp_competencia_id_px_ref_fkey"
  FOREIGN KEY ("competencia_id_px_ref") REFERENCES "prod_competencia"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;

CREATE INDEX "prod_comp_cod_tienda_px_ref_idx" ON "prod_comp"("cod_tienda_px_ref");
CREATE INDEX "prod_comp_competencia_id_px_ref_idx" ON "prod_comp"("competencia_id_px_ref");
